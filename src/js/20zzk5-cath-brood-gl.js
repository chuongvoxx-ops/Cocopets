/* ---------- (v484 XM) CATH_BROOD: Rift 12's brood in three dimensions, its attacks, tells, tethers, shields and deaths on the GPU ----------
   The Cathedral of Uncreation's five species (20zzk's MON and rules; the sections' authored packs; the bosses' adds), each a light model
   in the Cathedral's own matter: kintsugi-cracked ivory porcelain with raised gold filigree, glossy black lacquer, brass joints, a faceted
   dark ring, cold mint light.
   The paradox mite: a glossy black teardrop hanging on a gold thread between two disconnected halves of a porcelain shell (a jagged-rimmed
   dome above, a jagged-rimmed bowl below), on four thin jointed gold legs. It trots on diagonal pairs, the dome bobbing over the gap.
   'aim' (its lane marked) the bowl sinks between splayed legs, the dome tips back and lifts like a jaw aimed down the lane, the drop
   stretching and kindling mint; 'leap' the halves snapped shut round the drop, pitched forward, legs trailing; 'land' slammed low, the
   dome bounced high and askew; 'hit' the dome knocked back; 'die' the dome falls off, the bowl tips, the legs curl.
   The choirless mouth: a broad ivory bowl (a thick clean rim, a gold line under it) on three jointed black legs with brass knees, a gold
   slit beneath the rim turned to you. It waddles. 'gulp' the slit wide, that side lifted, gold light in it; 'full' (a projectile held)
   the bowl dipped, gold light inside it, the slit half shut; 'spit' the bowl kicked back as its paired opening fires; 'hit'; 'die'.
   The world leech: a pale porcelain capsule, a metre long, threaded through a small faceted dark ring and wound once over it; the ring
   turns. It inches along. 'tether' reared up off the floor, the ring lit mint and turning fast; 'hit'; 'die' limp, the ring fallen flat.
   The unborn pilgrim: a floating pear-shaped shell of three broad bone petals hinged at a gold crown, a black eight-pointed star and mint
   light inside. 'c1'..'c4' (its shield cast: the rules' 'cast', shown in four steps from m.castT / m.castMax) the petals closing, the
   light gathering; 'shut' closed, mint in the seams; 'pulse' (as its ring leaves) snapped wide open, the star flaring; 'hit'; 'die' the
   petals fall open on the floor. The pictures are tipped back a little (DEF.tilt) so each is seen from its side, as the art shows them.
   The coffin runner: a low six-legged beast under a long rectangular porcelain shell (a lid with brass clasps, brass-trimmed leg arches),
   black lacquered jointed legs with brass joints and gold claws, a hinged front plate over a lower jaw and a single mint-white eye in the
   dark between them. 'aim' crouched back, the plate half lowered, the eye glaring; 'charge' the plate clamped shut (a ram), galloping;
   'open' (after its strike) the plate flung up, the dark interior and the eye exposed, mint light spilling; 'hit'; 'die' collapsed, the
   lid ajar, the eye dark.
   GLM models (rigid parts built once, all opaque; materials 1550..1552 in the XM-CATH-MAT block of 20k5uz; occluder spheres for soft
   occlusion and key shadows between parts), never drawn live: every frame the game needs is rendered ONCE into the monster sprite cache
   the 2D art already uses (DunArt.monSprite: type x size x frame x colour x mode), as Rifts 06..11's broods are. Its painter (MP[type])
   is wrapped: where the GPU can be used it renders the model posed for that frame and mode into the sprite (its contact shadow and soft
   lights laid in 2D once, inside the picture), else it paints the 2D art exactly as before. A crowd costs what the 2D crowd cost: one
   drawImage a monster a frame, no GL per monster per frame. Baked once and mirrored. Still poses share pictures across a mode's frames.
   Frames are rendered on the loading screen (Rf.preload); anything first seen in play within a budget (two pictures or 4 ms in any
   14 ms), the rest painted in 2D for a moment and rendered again later. A cap on the pictures held. Pictures and meshes' GPU buffers are
   let go when a stage closes.
   HIT AND DEATH: a struck monster shows its hit pose for 0.22 s (picked at draw time from its health falling; an attack pose wins); a
   slain one leaves its death frames on the floor for 0.6 s over a GPU burst of its own matter. The simulation never sees either.
   THEIR MARKS ON THE GPU (FGFX kinds 1035..1041, XM-FX in 20k6h, laid over, feathered, glow only; every quad queued into the
   environment's one ground / over pass a frame (20zzk3 CATH_PROPS.onGround / onOver); a pass of this layer's own only where that pass is
   not running and something of this layer shows). What is drawn here is stamped for the frame (thing.gpu = C.fr) so the rules' own 2D
   leaves it out; whatever is not stamped is drawn in 2D by 20zzk, so nothing is ever missing: the mite's lane (its true lane; then held,
   dark-hearted with mint rails, until its late shadow has repeated it: order badges 1 and 2 from the start), its LATE SHADOW (a flat dark
   copy of its own picture on the floor where it stood one second ago, in a plum pool whose rim kindles as its strike comes: never a
   second enemy), the mouth's output lane from its paired opening (teeth along its rails) and a gold halo round the tooth symbol the two
   share, the leech's tether (two mint strands out of the socket into its ring), the pilgrim's ring (its tell and the narrow pulse), its
   shield round each shielded creature and the thread to it, the runner's lane with its end marked, the strike there, the mint light
   out of its opened shell, the bursts of the slain. Numbers, timings and areas are the rules' own (20zzk): nothing here is simulated.
   Without WebGL, on a software rasteriser (unless window.__CATH_GL = 1 or window.__NG_GL = 1, tests), with window.__CATH_GL = 0 or after
   three failures in 20 s, the 2D art is drawn exactly as before. window.__CATH_GLHQ = 1: full resolution on a software rasteriser
   (tests); window.__CATH_FX = 0: the marks' GPU layer off; window.__CATH_NOBUDGET = 1: no baking budget in play (tests).
   (v485 YM) THE THREE DUNGEONS' COLOURWAYS: the same five, re-coloured for Rift 12's elemental dungeons (Light, Dark, Thunder): same
   meshes, poses and rules, the colourway in the shader (the per-part uSpill: 1 Light, 2 Dark, 3 Thunder; 0 the originals, unchanged)
   and in their marks (each mark in its creature's colourway; XM-FX reads the colourway from the quad's seed, + 2000 x it). Told apart by
   20zzk's per-element colour (CATH.VARIANT_COL; m.cathEl), a variant type, or the dungeon's biome: see "THE ELEMENT COLOURWAYS" below.
   A picture is keyed by its colour, so only the current stage's colourway is ever warmed, and all of it is let go with the stage. */
const CATH_BROOD = (() => {
  const TAU = Math.PI * 2, PI = Math.PI, GY = 0.72, ZK = 0.695, CW = [0, 0.6945, 0.7195], nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], vmul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], vlen = a => Math.sqrt(vdot(a, a)), vnrm = a => { const l = vlen(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], vlerp = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  const M3 = (x, y, z) => ({ x, y, z }), mv = (M, v) => [M.x[0] * v[0] + M.y[0] * v[1] + M.z[0] * v[2], M.x[1] * v[0] + M.y[1] * v[1] + M.z[1] * v[2], M.x[2] * v[0] + M.y[2] * v[1] + M.z[2] * v[2]], mm = (A, B) => M3(mv(A, B.x), mv(A, B.y), mv(A, B.z));
  const rotX = a => { const c = Math.cos(a), s = Math.sin(a); return M3([1, 0, 0], [0, c, s], [0, -s, c]); }, rotY = a => { const c = Math.cos(a), s = Math.sin(a); return M3([c, 0, -s], [0, 1, 0], [s, 0, c]); }, rotZ = a => { const c = Math.cos(a), s = Math.sin(a); return M3([c, s, 0], [-s, c, 0], [0, 0, 1]); };
  function frameXZ(xd, zh) { const x = vnrm(xd); let y = vcross(zh, x); if (vlen(y) < 1e-6) y = vcross([0, 0, 1], x); if (vlen(y) < 1e-6) y = [0, 1, 0]; y = vnrm(y); return M3(x, y, vcross(x, y)); }
  const win = k => { try { return typeof window !== 'undefined' ? window[k] : undefined; } catch (e) { return undefined; } };
  const lowFx = () => typeof st !== 'undefined' && st && !!st.lowFx;
  /* calm: Fewer effects or the system's reduced motion: the marks hold still (a tell still fills to its time), no decorative bursts */
  const calm = () => lowFx() || (typeof reduceMotion !== 'undefined' && !!reduceMotion), CALM = () => (calm() ? 1000 : 0);
  const I3 = () => ({ x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] });
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const LANDS = { coffincity: 1, orrery: 1, funeral: 1 };
  const BONE = '#E5DFC9', BONE_HI = '#FBF7EA', GOLD = '#B89A60', GOLD_HI = '#E6CD92', MINT = '#9CF0DE', MINT_HI = '#DDFFF6', CORAL = '#E58A87', CORAL_HI = '#F7BDB6';
  /* the lights (world: x east, y south toward the viewer, z up): each land's key colour (uAmb) and rim (uRim): the coffin city's warm
     candle key with a mint rim off the black floor's stars, the orrery's paler, cooler key off its ivory ring with a gold rim, the
     funeral court's dim plum-warm key with a strong mint-white rim (so black lacquer and a black star part from the plum floor) */
  const LIGHT = {
    coffincity: { lk: vnrm([-0.5, 0.42, 0.78]), ls: vnrm([0.3, 0.25, 0.92]), lr: vnrm([0.55, -0.75, 0.38]), key: [1.42, 1.34, 1.2], rim: [0.72, 1.2, 1.08] },
    orrery: { lk: vnrm([-0.45, 0.4, 0.82]), ls: vnrm([0.25, 0.3, 0.92]), lr: vnrm([-0.5, -0.78, 0.38]), key: [1.36, 1.34, 1.3], rim: [1.3, 1.05, 0.62] },
    funeral: { lk: vnrm([-0.42, 0.45, 0.8]), ls: vnrm([0.3, 0.25, 0.9]), lr: vnrm([0.5, -0.75, 0.42]), key: [1.28, 1.16, 1.14], rim: [0.85, 1.4, 1.26] } };
  /* ---- (v485 YM) THE ELEMENT COLOURWAYS of Rift 12's three dungeons (standard mob clearance before each puzzle): the same five
     species, the same meshes and poses, their matter re-coloured in the shader (uSpill = the colourway: 1 Light, 2 Dark, 3 Thunder;
     0 the originals, unchanged, for the puzzle sections and the bosses' adds) and their marks in the element's colours.
     LIGHT: white porcelain, rose-gold seams and filigree, rose-mauve lacquer limbs, pink-white inner light, rose marks.
     DARK: a black-plum lacquered shell, violet kintsugi, violet-silver metal, cold violet light, violet marks.
     THUNDER: a storm-grey shell, electric gold seams and filigree, copper fittings, gunmetal limbs, yellow-white crackling light,
     electric gold marks. A monster is a colourway by (in this order): its type (YC's variant keys: '<species>_l' / '_d' / '_t' or
     '_light' / '_dark' / '_thunder' / '_storm', or MON[type].base + .el), its colour (CATH.VARIANT_COL { colour: 'light' | 'dark' |
     'thunder' }: the sprite cache keys a picture by type, size, frame, COLOUR and mode, so a variant sharing its species' type is told
     apart by colour), else the dungeon's biome (cathlight / cathdark / cathstorm, or a biome carrying .cathEl / .el). The pictures
     are keyed apart by type or colour, and only the current stage's are warmed (everything is let go when a stage closes). */
  const ELK = { light: 1, l: 1, radiant: 1, dark: 2, d: 2, shadow: 2, thunder: 3, t: 3, storm: 3, s: 3, lightning: 3, electric: 3 }, EL_NAME = ['', 'light', 'dark', 'thunder'];
  const SPECIES = ['paradoxmite', 'choirlessmouth', 'worldleech', 'unbornpilgrim', 'coffinrunner'];
  const BIO_EL = { cathlight: 1, cathdark: 2, cathstorm: 3, caththunder: 3 };
  const elKey = v => (typeof v === 'number' ? (v >= 1 && v <= 3 ? v | 0 : 0) : typeof v === 'string' ? ELK[v.toLowerCase()] || 0 : 0);
  const BEL_C = new Map();
  /* a biome's element (0: none) */
  function elOfBio(b) { if (!b) return 0; if (BIO_EL[b]) return BIO_EL[b]; let e = BEL_C.get(b); if (e != null) return e; e = 0;
    try { const B = typeof BIOMES !== 'undefined' && BIOMES[b]; if (B) e = elKey(B.cathEl) || elKey(B.el) || elKey(B.element) || 0; } catch (x) { e = 0; }
    if (!e && /^cath/.test(b)) e = /light|radian|bright|sun/.test(b) ? 1 : /dark|eclip|shadow|night/.test(b) ? 2 : /storm|thunder|lightning|bolt/.test(b) ? 3 : 0;
    BEL_C.set(b, e); return e; }
  /* a monster type's species (one of the five, or null: not ours) and its own element from its type alone */
  const SP_C = new Map();
  function spOf(type) { if (!type) return null; let v = SP_C.get(type); if (v !== undefined) return v ? v[0] : null; let sp = null, el = 0;
    if (SPECIES.includes(type)) sp = type;
    else { let M = null; try { M = typeof MON !== 'undefined' ? MON[type] : null; } catch (x) { M = null; }
      if (M) for (const f of ['base', 'species', 'of', 'variantOf', 'like']) if (typeof M[f] === 'string' && SPECIES.includes(M[f])) { sp = M[f]; break; }
      if (!sp) for (const s of SPECIES) if (type.length > s.length && type.indexOf(s) === 0) { const k = ELK[type.slice(s.length).replace(/^[_\-.:]/, '').toLowerCase()]; if (k) { sp = s; el = k; } break; }
      if (sp && !el && M) el = elKey(M.el) || elKey(M.element) || elKey(M.elem) || elKey(M.variant) || elKey(M.cathEl) || 0; }
    SP_C.set(type, sp ? [sp, el] : 0); return sp; }
  const isMine = t => !!spOf(t);
  /* the colourway of a picture or a monster: its type, its colour, else the stage's biome */
  const varCol = () => { try { const A = typeof CATH !== 'undefined' ? CATH : null; return A && (A.VARIANT_COL || A.VARIANT_COLOR) || null; } catch (x) { return null; } };
  /* (its own colourway, by type or colour; 0: none of its own) */
  function ownEl(type, color) { const sp = spOf(type); if (!sp) return 0; const v = SP_C.get(type); if (v && v[1]) return v[1];
    const VC2 = varCol(); if (VC2 && color) { const k = elKey(VC2[color]) || elKey(VC2[String(color).toUpperCase()]) || elKey(VC2[String(color).toLowerCase()]); if (k) return k; }
    return 0; }
  function elOf(type, color) { return spOf(type) ? ownEl(type, color) || elOfBio(bio()) : 0; }
  const elM = m => (m ? (m.cathEl != null ? elKey(m.cathEl) : elOf(m.type, m.color)) : 0);
  /* every variant type the monster table holds (MON keys of the five species other than their own) */
  function variantTypes() { const o = []; try { if (typeof MON !== 'undefined') for (const k in MON) { const sp = spOf(k); if (sp && sp !== k) o.push(k); } } catch (x) { /* */ } return o; }
  /* (the picture a species shows in a colourway: [type, colour]: its variant type or colour if the tables have one, else the species' own) */
  function variantFor(sp, el) { try { if (typeof MON !== 'undefined') { for (const k of variantTypes()) if (spOf(k) === sp && ownEl(k, MON[k].color) === el) return [k, MON[k].color];
        const VC2 = varCol(); if (VC2) for (const c in VC2) if (elKey(VC2[c]) === el) return [sp, c]; } } catch (x) { /* */ }
    return [sp, typeof MON !== 'undefined' && MON[sp] ? MON[sp].color : null]; }
  /* each colourway's light for its pictures (the dungeon's own: Light a bright warm rose key, Dark a cool dim key with a strong violet rim
     so black lacquer parts from the obsidian, Thunder a cold storm key with an electric gold rim) */
  const LIGHT_EL = { 1: { lk: vnrm([-0.45, 0.42, 0.8]), ls: vnrm([0.28, 0.28, 0.92]), lr: vnrm([0.5, -0.78, 0.4]), key: [1.48, 1.46, 1.47], rim: [1.28, 1.04, 1.2] },
    2: { lk: vnrm([-0.42, 0.45, 0.8]), ls: vnrm([0.3, 0.25, 0.9]), lr: vnrm([0.5, -0.75, 0.42]), key: [1.16, 1.1, 1.32], rim: [1.0, 0.8, 1.65] },
    3: { lk: vnrm([-0.5, 0.4, 0.78]), ls: vnrm([0.3, 0.25, 0.92]), lr: vnrm([-0.5, -0.78, 0.38]), key: [1.26, 1.3, 1.42], rim: [1.55, 1.3, 0.55] } };
  const lightOf = el => LIGHT_EL[el] || LIGHT[bio()] || LIGHT_EL[elOfBio(bio())] || LIGHT.coffincity;
  /* each colourway's halos (the 2D glows laid in its pictures): the originals' mint / gold read as its own light */
  const HALO_EL = { 1: { '#DDFFF6': '#FFE3F2', '#9CF0DE': '#FFB3E0', '#E6CD92': '#FFCDBE', '#FFE2A0': '#FFD2C8' },
    2: { '#DDFFF6': '#DCD2FF', '#9CF0DE': '#9C88D6', '#E6CD92': '#C9AEFF', '#FFE2A0': '#BFA4FF' },
    3: { '#DDFFF6': '#FFF8D2', '#9CF0DE': '#FFE680', '#E6CD92': '#FFE37A', '#FFE2A0': '#FFF0A8' } };
  const isLand = b => !!(LANDS[b] || elOfBio(b) || riftBio(b));
  const RB_C = new Map();
  function riftBio(b) { if (!b) return false; let v = RB_C.get(b); if (v != null) return v; v = false; try { const Rf = typeof RIFT_BY_ID !== 'undefined' ? RIFT_BY_ID.threshold : null; if (Rf && Array.isArray(Rf.stages)) v = Rf.stages.some(s => s && s.biome === b); else return false; } catch (x) { return false; } RB_C.set(b, v); return v; }
  const OUTC = [0.045, 0.03, 0.07], UPW = [0, 0, 1], GLCAP = 1400, GLI = [], GLJ = [], OCC = new Float32Array(48);
  /* the materials (XM-CATH-MAT, 20k5uz) */
  const PORC = 1550, PORCIN = 1550.1, FILI = 1550.2, GOLDP = 1550.3, BRASS = 1550.4, DROP = 1551, LACQ = 1551.1, RINGM = 1551.2, STAR = 1551.3, DARK = 1551.4, MINTL = 1552, EYE = 1552.1, SLIT = 1552.2, CRACKL = 1552.3;
  /* ---- a model's GL state: meshes built once on first use (lowFx: fewer segments), failures counted ---- */
  let FAILS = 0, FAILT = 0, NOGL = false;
  function failed() { const t = nowMs(); if (t - FAILT > 20000) FAILS = 0; FAILT = t; if (++FAILS >= 3) NOGL = true; }
  const forced = () => win('__CATH_GL') === 1 || win('__NG_GL') === 1;
  /* the GPU usable in principle but not this moment (its context lost and being restored, or its program still compiling) */
  function glWait() { if (NOGL || win('__CATH_GL') === 0 || typeof GLM === 'undefined') return false; try { if (GLM.soft && !forced()) return false; const S = GLM.stats; return !(S && S.failed) && !GLM.ok(); } catch (e) { return false; } }
  function glBase() { if (NOGL || win('__CATH_GL') === 0 || typeof GLM === 'undefined') return false; try { if (!GLM.ok()) return false; if (GLM.soft && !forced()) return false; } catch (e) { return false; } return true; }
  const MODELS = [];
  function model(name, build) {
    const G = { name, MESH: null, PB: {}, ms: 0, n: 0, meshMs: 0,
      on() { if (!glBase()) return false; if (!G.MESH) { try { const t0 = nowMs(); G.MESH = build(lowFx() ? 0.65 : 1); G.meshMs = nowMs() - t0; } catch (e) { NOGL = true; if (typeof console !== 'undefined') console.warn('CATH_BROOD ' + name + ': meshes', e); return false; } } return true; },
      bounds(part) { let b = G.PB[part]; if (b) return b; const M = G.MESH && G.MESH[part]; if (!M) return [[-1, -1, -1], [1, 1, 1]]; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; const p = M.pos;
        for (let i = 0; i < p.length; i += 3) { if (p[i] < x0) x0 = p[i]; if (p[i] > x1) x1 = p[i]; if (p[i + 1] < y0) y0 = p[i + 1]; if (p[i + 1] > y1) y1 = p[i + 1]; if (p[i + 2] < z0) z0 = p[i + 2]; if (p[i + 2] > z1) z1 = p[i + 2]; }
        return (G.PB[part] = [[x0, y0, z0], [x1, y1, z1]]); },
      get tris() { return G.MESH ? Object.values(G.MESH).reduce((a, m) => a + (m ? m.ntri : 0), 0) : 0; } };
    MODELS.push(G); return G; }
  /* ---- one GPU pass (20zy5's): parts ({ part, R, o, s, sc, glow, glow2, kind, fx, wear, outline }) in model units, the view V { k (px a
     unit), Rh (the heading), X0, Y0 (where the model's origin falls) } on c; o: { light, t, outline, res, occ: [[x, y, z, r]...] occluder
     spheres in model units (soft occlusion and key shadows between parts) }. Every item opaque (one pipeline state) ---- */
  function glPass(c, V, list, o, G) {
    const k = V.k, PX = [1, 0, 0], PY = [0, GY, -ZK], PD = CW, LT = (o.light && typeof o.light === 'object' ? o.light : LIGHT[o.light]) || LIGHT.coffincity, EL = o.el || 0;   /* (v485 YM: o.light a light itself; o.el the colourway, into uSpill) */
    let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
    for (const it of list) { if (!G.MESH[it.part]) continue; const [lo, hi] = G.bounds(it.part), sc = it.sc || [1, 1, 1], s = it.s || 1;
      for (let q = 0; q < 8; q++) { const lc = [(q & 1 ? hi[0] : lo[0]) * sc[0] * s, (q & 2 ? hi[1] : lo[1]) * sc[1] * s, (q & 4 ? hi[2] : lo[2]) * sc[2] * s], w = mv(V.Rh, vadd(it.o, mv(it.R, lc))), sx = V.X0 + w[0] * k, sy = V.Y0 + (w[1] * GY - w[2] * ZK) * k;
        if (sx < bx0) bx0 = sx; if (sx > bx1) bx1 = sx; if (sy < by0) by0 = sy; if (sy > by1) by1 = sy; } }
    { const pad = 2 + k * 0.03; bx0 -= pad; by0 -= pad; bx1 += pad; by1 += pad; }
    if (!(bx1 > bx0)) return false;
    const m = c.getTransform ? c.getTransform() : null, soft = GLM.soft && !win('__CATH_GLHQ'), dev = (m ? Math.max(0.25, Math.hypot(m.a, m.b)) : 1) * DRAWK.on(c) * (soft ? 0.5 : 1) * (o.res || 1);
    let W = Math.ceil((bx1 - bx0) * dev), H = Math.ceil((by1 - by0) * dev); const scl = Math.min(1, GLCAP / Math.max(W, H)); W = Math.max(2, Math.ceil(W * scl)); H = Math.max(2, Math.ceil(H * scl));
    const bw = bx1 - bx0, bh = by1 - by0;
    const S = { px: PX, py: PY, pd: PD, cl: [2 * k / bw, 2 * (V.X0 - bx0) / bw - 1, -2 * k / bh, 1 - 2 * (V.Y0 - by0) / bh], v: PD, lk: LT.lk, ls: LT.ls, lr: LT.lr, up: UPW, low: lowFx(), rim: LT.rim, amb: LT.key, t: (o.t || 0) % 600,
      outline: o.outline === 0 ? 0 : Math.max(1, (o.outline || 1.1) * (W / bw)), outlineCol: OUTC, keep: 1 };
    if (o.occ && o.occ.length && !lowFx()) { let j = 0; for (const q of o.occ) { if (j >= 12) break; const w = mv(V.Rh, [q[0], q[1], q[2]]); OCC[j * 4] = w[0]; OCC[j * 4 + 1] = w[1]; OCC[j * 4 + 2] = w[2]; OCC[j * 4 + 3] = q[3]; j++; } S.occ = OCC; S.nocc = j; }
    let n = 0; const items = GLJ; items.length = 0;
    for (const it of list) { const mesh = G.MESH[it.part]; if (!mesh) continue; const Rw = mm(V.Rh, it.R), s2 = it.s || 1, sc = it.sc || [1, 1, 1], Tt = mv(V.Rh, it.o);
      const g = GLI[n] || (GLI[n] = { R0: new Float32Array(3), R1: new Float32Array(3), R2: new Float32Array(3), T: new Float32Array(3) }); n++;
      g.mesh = mesh; for (let i = 0; i < 3; i++) { g.R0[i] = Rw.x[i] * s2 * sc[0]; g.R1[i] = Rw.y[i] * s2 * sc[1]; g.R2[i] = Rw.z[i] * s2 * sc[2]; g.T[i] = Tt[i]; }
      g.alpha = 1; g.glow = it.glow || 0; g.glow2 = it.glow2 || 0; g.spill = EL; g.kind = it.kind || 0; g.wear = it.wear == null ? 0.37 : it.wear; g.fx = it.fx || 0; g.outline = it.outline; g.first = 0; g.cnt = 0; g.d = vdot(Tt, PD); items.push(g); }
    const t0 = nowMs(), cvs = GLM.render(W, H, S, items); if (!cvs) return false;
    c.drawImage(cvs, 0, 0, W, H, bx0, by0, bw, bh); G.box = [bx0, by0, bx1, by1];
    G.ms = G.ms * 0.9 + (nowMs() - t0) * 0.1; G.n++; return true;
  }
  /* ---- pose helpers (model units: the monster's radius is 1; z up, the model's front +x) ---- */
  const P = (part, o, R, ex) => Object.assign({ part, o, R: R || I3() }, ex || {});
  const bone = (part, a, b, ex, up) => P(part, a, frameXZ(vsub(b, a), up || [0, 0, 1]), ex);
  const stretch = (part, a, b, ex, up) => bone(part, a, b, Object.assign({ sc: [Math.max(1e-3, vlen(vsub(b, a))), 1, 1] }, ex || {}), up);   /* (a unit-long part from a to b) */
  const rz = rotZ, ry = rotY, rx = rotX;
  /* a model's heading for its picture: turned by its yaw, and tipped back by its tilt (the camera looks down at 46 degrees: tipped back, a creature is seen more from its side, as the 2D art draws it; its feet stay on the floor's line) */
  const RH = D => mm(rx((D && D.tilt) || 0), rz((D && D.yaw) || 0));
  const proj = (V, p) => { const w = mv(V.Rh, p); return [V.X0 + w[0] * V.k, V.Y0 + (w[1] * GY - w[2] * ZK) * V.k]; };
  function halos(c, V, list, el) { if (!list || !list.length || typeof glowSprite !== 'function') return; c.save(); c.globalCompositeOperation = 'lighter'; const HM = HALO_EL[el];   /* (v485 YM: a colourway's own light) */
    for (const [p, r, col, a] of list) { if (!(a > 0.01)) continue; const [x, y] = proj(V, p), R = r * V.k; c.globalAlpha = Math.min(1, a * (el === 1 ? 0.8 : 1)); c.drawImage(glowSprite((HM && HM[col]) || col), x - R, y - R, R * 2, R * 2); } c.restore(); }
  let BLOB = null;
  function blob(c, x, y, rx2, ry2, a) { if (!BLOB) { BLOB = document.createElement('canvas'); BLOB.width = BLOB.height = 64; const g = BLOB.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(6,4,12,1)'); gr.addColorStop(0.5, 'rgba(6,4,12,.6)'); gr.addColorStop(1, 'rgba(6,4,12,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
    c.save(); c.globalAlpha = a; c.drawImage(BLOB, x - rx2, y - ry2, rx2 * 2, ry2 * 2); c.restore(); }
  /* a two-bone leg: hip to foot with the knee pushed toward `out` (a unit vector), lengths l1, l2 */
  function knee(h, f, l1, l2, out) { const d = vsub(f, h), L = Math.min(l1 + l2 - 1e-3, Math.max(1e-3, vlen(d))), u = vnrm(d), a = (l1 * l1 - l2 * l2 + L * L) / (2 * L), hh = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    let w = vsub(out, vmul(u, vdot(out, u))); w = vlen(w) < 1e-5 ? [0, 0, 1] : vnrm(w); return vadd(vadd(h, vmul(u, a)), vmul(w, hh)); }
  const NS = (n, q) => Math.max(4, Math.round(n * q));
  function arcTube(B, pts, r, m, seg) { for (let i = 1; i < pts.length; i++) B.tube(pts[i - 1], pts[i], r, r, m, { seg: seg || 5, cap0: i === 1 ? 'round' : false, cap1: i === pts.length - 1 ? 'round' : false }); return B; }
  /* Catmull-Rom through points (2D or 3D), t 0..1 over the whole polyline */
  function crPt(pts, t) { const n = pts.length - 1, f = clamp(t, 0, 1) * n, i = Math.min(n - 1, Math.floor(f)), u = f - i, p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n, i + 2)], u2 = u * u, u3 = u2 * u;
    return p1.map((_, k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u3)); }
  const ZUP = B => B.push([0, 0, 1], [0, 1, 0], [-1, 0, 0]);   /* (a lathe round z: its axis x turned up) */
  /* a thick shell from a surface f(u, v): its outer face (mOut), an inner face th inside it along the surface's own normal (mIn), strips
     closing the borders asked for (o.v0, o.v1, o.u0, o.u1; their edge value o.rimE: 1 a broken edge's raw bisque, 0 a glazed rim).
     o.sg: the sign that turns d/du x d/dv outward */
  function shell(B, f, nu, nv, mOut, mIn, th, o) { o = o || {}; const sg = o.sg || 1, e = 1e-3, rimE = o.rimE == null ? 1 : o.rimE;
    const nrm = (u, v) => { const u0 = Math.max(0, u - e), u1 = Math.min(1, u + e), v0 = Math.max(0, v - e), v1 = Math.min(1, v + e), n = vcross(vsub(f(u1, v), f(u0, v)), vsub(f(u, v1), f(u, v0))), l = vlen(n); return l < 1e-12 ? [0, 0, 0] : vmul(n, sg / l); };
    const fin = (u, v) => vsub(f(u, v), vmul(nrm(u, v), th));
    B.surf(f, nu, nv, () => mOut, { flip: sg < 0, e: o.e });
    B.surf(fin, nu, nv, () => mIn, { flip: sg > 0, e: o.e });
    const rim = (g, n) => B.surf(g, n, 1, () => mOut, { e: () => rimE });
    if (o.v1) rim((u, w) => vlerp(f(u, 1), fin(u, 1), w), nu); if (o.v0) rim((u, w) => vlerp(f(u, 0), fin(u, 0), w), nu);
    if (o.u0) rim((v, w) => vlerp(f(0, v), fin(0, v), w), nv); if (o.u1) rim((v, w) => vlerp(f(1, v), fin(1, v), w), nv);
    return B; }
  /* gold filigree: a fleur (a stem, a bud, two curls out and two smaller under them) as thin raised tubes, laid on a surface by
     map(x, y) (x across -0.5..0.5, y up -0.55..0.72) */
  const FL_STROKES = [[[0, -0.55], [0, -0.2], [0, 0.3]], [[0, 0.3], [-0.1, 0.46], [0, 0.72], [0.1, 0.46], [0, 0.3]]];
  for (const s of [1, -1]) FL_STROKES.push([[0, -0.02], [s * 0.14, 0.14], [s * 0.32, 0.22], [s * 0.47, 0.12], [s * 0.5, -0.05], [s * 0.4, -0.15], [s * 0.29, -0.09], [s * 0.31, 0.02]], [[0, -0.3], [s * 0.13, -0.4], [s * 0.27, -0.38], [s * 0.33, -0.26], [s * 0.24, -0.2]]);
  function strokes(B, S, map, r, m, q) { for (const st of S) { const n = Math.max(2, Math.round((st.length - 1) * 2.5 * q)), pts = []; for (let i = 0; i <= n; i++) { const p = crPt(st, i / n); pts.push(map(p[0], p[1])); } arcTube(B, pts, r, m, 4); } return B; }
  const fleur = (B, map, r, m, q) => strokes(B, FL_STROKES, map, r, m, q);
  /* a running scroll (a rinceau): a waving stem along x -0.5..0.5, a curl off it every 1/n, alternating sides (one: all to +y); y in
     the same units as x (the caller squashes it) */
  const VINES = {};
  function vineStrokes(n, one) { const key = n + (one ? 'o' : ''); if (VINES[key]) return VINES[key]; const S = [], st = [], w = 0.8 / n;
    for (let i = 0; i <= n * 3; i++) { const x = -0.5 + i / (n * 3); st.push([x, 0.18 * w * Math.sin((x + 0.5) * n * PI)]); } S.push(st);
    for (let k = 0; k < n; k++) { const x0 = -0.5 + (k + 0.25) / n, sg = one ? 1 : (k % 2 ? 1 : -1); S.push([[x0, sg * w * 0.1], [x0 + w * 0.3, sg * w * 0.95], [x0 + w * 0.75, sg * w * 1.25], [x0 + w * 1.05, sg * w * 0.85], [x0 + w * 0.85, sg * w * 0.45], [x0 + w * 0.55, sg * w * 0.62], [x0 + w * 0.62, sg * w * 0.85]]); }
    return (VINES[key] = S); }
  const vine = (B, n, map, r, m, q, one) => strokes(B, vineStrokes(Math.max(3, Math.round(n * (q < 1 ? 0.75 : 1))), one), map, r, m, q);
  /* a rosette: six looped petals round a small ring (radius 0.5) */
  const ROSE = (() => { const S = [], ring = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * TAU; ring.push([0.12 * Math.cos(a), 0.12 * Math.sin(a)]); } S.push(ring);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, P2 = (d, r) => [r * Math.cos(a + d), r * Math.sin(a + d)]; S.push([P2(-0.32, 0.15), P2(-0.26, 0.36), P2(0, 0.5), P2(0.26, 0.36), P2(0.32, 0.15)]); } return S; })();
  const rosette = (B, map, r, m, q) => strokes(B, ROSE, map, r, m, q);
  /* a plated limb (x 0..1 its length, stretched by its part; radii r0 at the root, r1 at the end): a black lacquer core under np
     overlapping six-sided lacquer plates, each flared at its front, its flat facets' rims gold (XM-CATH-MAT 1551.1 lights vA.y near 1) */
  function platedLimb(B, r0, r1, np) { B.tube([0, 0, 0], [1, 0, 0], r0 * 0.72, r1 * 0.72, LACQ, { seg: 6, cap0: false, cap1: false });
    const hex = (x, r, rot) => { const o = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + rot; o.push([x, r * Math.cos(a), r * Math.sin(a) * 0.86]); } return o; };
    for (let i = 0; i < np; i++) { const a = i / np, b = Math.min(1, (i + 1) / np + 0.06), ra = (r0 + (r1 - r0) * a) * 1.12, rb = (r0 + (r1 - r0) * b) * 0.9, A = hex(a, ra, PI / 6), Bq = hex(b, rb, PI / 6);
      for (let k = 0; k < 6; k++) { const j = (k + 1) % 6; B.facet([A[k], Bq[k], Bq[j], A[j]], LACQ); }
      const rim = hex(a, ra * 1.02, PI / 6); for (let k = 0; k < 6; k++) { const j = (k + 1) % 6; B.facet([A[k], A[j], vadd(rim[j], [-0.04, 0, 0]), vadd(rim[k], [-0.04, 0, 0])], LACQ); } }
    return B; }
  /* a faceted ring round z (radius R, tube rt): nseg flat-faced segments of ncs sides */
  function facetRing(B, R, rt, nseg, ncs, m) { const pt = (j, i) => { const p = j / nseg * TAU, t = i / ncs * TAU + TAU / (2 * ncs), rr = R + rt * Math.cos(t); return [rr * Math.cos(p), rr * Math.sin(p), rt * Math.sin(t)]; };
    for (let j = 0; j < nseg; j++) for (let i = 0; i < ncs; i++) B.facet([pt(j, i), pt(j + 1, i), pt(j + 1, i + 1), pt(j, i + 1)], m); return B; }
  const zig = t => Math.abs((((t % 1) + 1) % 1) - 0.5) * 4 - 1;

  /* ======================= the models ======================= */
  const DEF = {};
  /* ---- the paradox mite ---- */
  const MT_RB = [0.6, 0.6, 0.52], MT_RD = [0.64, 0.64, 0.6], MT_LEGS = [0.75, -0.75, PI - 0.75, PI + 0.75];
  const mtJagB = ph => 1.3 + 0.1 * zig(ph * 9 / TAU + 0.13) + 0.06 * Math.sin(ph * 3 + 1) + 0.04 * Math.sin(ph * 5 + 2.3);
  const mtJagD = ph => PI - (1.34 + 0.1 * zig(ph * 8 / TAU + 0.4) + 0.06 * Math.sin(ph * 2 + 0.5) + 0.04 * Math.sin(ph * 5 + 1));
  const mtBowlAt = (ph, th, k) => [MT_RB[0] * k * Math.sin(th) * Math.cos(ph), MT_RB[1] * k * Math.sin(th) * Math.sin(ph), MT_RB[2] * k * Math.cos(th)];
  const mtDomeAt = (ph, th, k) => [MT_RD[0] * k * Math.sin(th) * Math.cos(ph), MT_RD[1] * k * Math.sin(th) * Math.sin(ph), MT_RD[2] * k * Math.cos(th)];
  DEF.paradoxmite = { ext: 2.05, nf: 6, yaw: 0.2, tilt: 0.5, k: 0.88, modes: ['', 'aim', 'leap', 'land', 'hit', 'die'], few: { aim: 2, leap: 1, land: 1, hit: 1 }, foot: 0.7, ink: 1.5, burst: 0,
    G: model('paradoxmite', q => { const out = {}, Bd = () => GLM.builder(q);
      out.bowl = (() => { const B = Bd(); shell(B, (u, v) => { const ph = u * TAU, t0 = mtJagB(ph); return mtBowlAt(ph, t0 + (PI - t0) * v, 1); }, NS(36, q), NS(8, q), PORC, PORCIN, 0.05, { sg: -1, v0: true, e: (u, v) => Math.max(0, 1 - v * 9) });
        for (const a of [PI / 2, 0, PI, -PI / 2]) fleur(B, (x, y) => mtBowlAt(a + x * 0.62, 2.12 - y * 0.5, 1.028), 0.015, FILI, q);
        vine(B, 14, (x, y) => mtBowlAt(x * TAU, 1.66 - y * 0.9, 1.026), 0.013, FILI, q);
        B.tor([0, 0, -MT_RB[2] * 0.96], 0.15, 0.03, GOLDP, { seg: 14, rseg: 5 });
        return B.done(); })();
      out.dome = (() => { const B = Bd(); shell(B, (u, v) => { const ph = u * TAU; return mtDomeAt(ph, mtJagD(ph) * v, 1); }, NS(32, q), NS(9, q), PORC, PORCIN, 0.05, { sg: -1, v1: true, e: (u, v) => Math.max(0, v * 9 - 8) });
        for (const a of [PI / 2, 0, PI]) fleur(B, (x, y) => mtDomeAt(a + x * 0.62, 0.98 - y * 0.52, 1.026), 0.015, FILI, q);
        rosette(B, (x, y) => mtDomeAt(Math.atan2(y, x), Math.hypot(x, y) * 0.7 + 1e-3, 1.03), 0.014, FILI, q);
        return B.done(); })();
      out.drop = (() => { const B = Bd(); ZUP(B); B.lathe([[-0.3, 0.0], [-0.29, 0.08], [-0.25, 0.16], [-0.17, 0.235], [-0.06, 0.275], [0.06, 0.265], [0.17, 0.22], [0.29, 0.155], [0.42, 0.09], [0.55, 0.04], [0.66, 0.012], [0.72, 0.0]], DROP, { seg: 22 }); B.pop(); return B.done(); })();
      out.thread = Bd().tube([0, 0, 0], [1, 0, 0], 0.012, 0.012, FILI, { seg: 5 }).done();
      out.leg = Bd().tube([0, 0, 0], [1, 0, 0], 0.034, 0.028, GOLDP, { seg: 7 }).done();
      out.toe = Bd().tube([0, 0, 0], [1, 0, 0], 0.028, 0.005, GOLDP, { seg: 7, cap1: false }).done();
      out.bead = Bd().sph([0, 0, 0], 1, GOLDP, 10).done();
      return out; }),
    pose(ph, md) { const aim = md === 'aim' ? 1 : 0, leap = md === 'leap' ? 1 : 0, land = md === 'land' ? 1 : 0, hit = md === 'hit' ? 1 : 0, die = md === 'die', kd = die ? clamp(ph * 1.25, 0, 1) : 0, run = ph * TAU, L = [], hz = [], fx = kd * 0.8;
      const walk = aim || leap || land || hit || die ? 0 : 1, pul = ph < 0.5 ? 0 : 1, df = sstep(0, 0.7, kd);
      const bz = 0.86 + walk * 0.035 * Math.sin(run * 2) - aim * 0.26 - land * 0.34 + leap * 0.1 - df * 0.4;
      const gap = 0.6 + walk * 0.05 * Math.sin(run + 1) + aim * (0.3 + 0.07 * pul) + land * 0.42 - leap * 0.52 + hit * 0.2;
      const BR = die ? rx(-0.5 * df) : leap ? ry(0.55) : aim ? ry(0.16) : hit ? ry(-0.2) : ry(walk * 0.03 * Math.sin(run)), bc = [leap * 0.1 - hit * 0.08, 0, bz], up = mv(BR, [0, 0, 1]);
      let dc = vadd(bc, vmul(up, 0.275 + gap)), DR = mm(BR, aim ? ry(-0.36) : land ? mm(ry(0.3), rx(0.2)) : hit ? ry(-0.5) : mm(rx(walk * 0.05 * Math.sin(run)), ry(walk * 0.04 * Math.cos(run))));
      if (die) { dc = vadd(vlerp(dc, [-0.8, 0.5, 0.36], df), [0, 0, Math.sin(df * PI) * 0.3]); DR = mm(rz(0.4 * df), rx(2.0 * df)); }
      const dsz = 1 + aim * (0.25 + 0.1 * pul), dp = die ? vlerp(vadd(bc, vmul(up, 0.34)), vadd(bc, [0.05, 0.1, -0.2]), df) : vadd(bc, vmul(up, 0.139 + gap * 0.5 - 0.12 * (1 - leap))), ds = 0.62;
      const gl = 0.25 + aim * (1.1 + 0.5 * pul) + land * 0.5;
      L.push(P('bowl', bc, BR, { glow: gl * (1 - kd), glow2: hit * 0.4, wear: 0.3, fx }), P('dome', dc, DR, { glow: gl * (1 - kd), glow2: hit * 0.4, wear: 0.62, fx }),
        P('drop', dp, die ? mm(BR, rx(1.2 * df)) : BR, { s: ds, sc: [1, 1, dsz], glow: (0.3 + aim * (1.2 + 0.6 * pul)) * (1 - kd), glow2: hit * 0.3, wear: 0.2, fx: fx * 0.5 }));
      if (!leap && !die) { const tip = vadd(dp, vmul(up, 0.7 * ds * dsz)), top = vadd(dc, mv(DR, [0, 0, 0.54])); L.push(stretch('thread', tip, top, { wear: 0.3 })); }
      MT_LEGS.forEach((a, i) => { const ca = Math.cos(a), sa = Math.sin(a), u = run + (i === 0 || i === 3 ? 0 : PI), hip = vadd(bc, mv(BR, [ca * 0.4, sa * 0.4, -0.36]));
        const lift = walk * Math.max(0, Math.sin(u)) * 0.16, step = walk * Math.cos(u) * 0.14, rr = 1.1 + aim * 0.2 + land * 0.32 - hit * 0.08;
        let foot = [ca * rr + step + aim * (ca > 0 ? 0.14 : -0.08), sa * rr, lift], ank = vadd(foot, [-ca * 0.1, -sa * 0.1, 0.36 - land * 0.14 - aim * 0.06]), out = vnrm([ca, sa, 1.3]);
        if (leap) { foot = vadd(hip, [-0.66 - (ca < 0 ? 0.12 : 0), sa * 0.3, -0.36]); ank = vadd(foot, [0.3, 0, 0.14]); out = vnrm([-0.3, sa, 0.8]); }
        if (die) { foot = vlerp(foot, vadd(hip, [ca * 0.3, sa * 0.3, 0.28]), df); ank = vlerp(ank, vadd(hip, [ca * 0.42, sa * 0.42, 0.05]), df); }
        const kn = knee(hip, ank, 0.6, 0.5, out), w = 0.4 + i * 0.12;
        L.push(stretch('leg', hip, kn, { wear: w, fx }), stretch('leg', kn, ank, { wear: w + 0.05, fx }), stretch('toe', ank, foot, { wear: w + 0.1, fx }), P('bead', kn, I3(), { s: 0.05, wear: w, fx }), P('bead', ank, I3(), { s: 0.042, wear: w, fx }), P('bead', hip, I3(), { s: 0.055, wear: w, fx })); });
      if (!die) hz.push([dp, 0.55 + aim * 0.35, MINT_HI, 0.1 + aim * (0.3 + 0.2 * pul) + land * 0.2]);
      return { parts: L, halos: hz, occ: die ? [] : [[dc[0], dc[1], dc[2], 0.58], [dp[0], dp[1], dp[2], 0.17]], shadow: die ? [1.0, 0.36, 0.24] : [1.05 + aim * 0.15 + land * 0.2, 0.36, 0.3] }; } };

  /* ---- the choirless mouth ---- */
  const CM_R = [1.2, 1.2, 1.0], CM_A0 = PI / 2 - 0.3 /* (the slit's place round the bowl: turned to you, a little toward its heading) */, CM_LEGS = [0.4, PI - 0.4, -PI / 2];
  const cmAt = (ph, th, k) => [CM_R[0] * k * Math.sin(th) * Math.cos(ph), CM_R[1] * k * Math.sin(th) * Math.sin(ph), CM_R[2] * k * Math.cos(th)];
  function cmSlit(B, H) { const tTop = x => 1.98 - 0.12 * x * x, tBot = x => tTop(x) + H * Math.pow(Math.max(0, 1 - x * x), 0.8), W = 1.08, n = 20;
    B.surf((u, v) => { const x = u * 2 - 1; return cmAt(CM_A0 + x * W, tTop(x) + (tBot(x) - tTop(x)) * v, 1.012); }, n, 3, () => SLIT, { flip: true, e: (u, v) => v, a: (u, v) => u });
    for (const f of [tTop, tBot]) { const pts = []; for (let i = 0; i <= n; i++) { const x = i / n * 2 - 1; pts.push(cmAt(CM_A0 + x * W, f(x), 1.018)); } arcTube(B, pts, 0.024, FILI, 4); }
    return B; }
  DEF.choirlessmouth = { ext: 2.05, nf: 6, yaw: 0, tilt: 0.42, k: 0.86, modes: ['', 'gulp', 'full', 'spit', 'hit', 'die'], few: { gulp: 2, full: 2, spit: 1, hit: 1 }, foot: 0.72, ink: 1.7, burst: 1, anch: { top: [0, 0, 2.4] },
    G: model('choirlessmouth', q => { const out = {}, Bd = () => GLM.builder(q);
      out.bowl = (() => { const B = Bd(); shell(B, (u, v) => cmAt(u * TAU, PI / 2 + v * PI / 2, 1), NS(40, q), NS(9, q), PORC, PORCIN, 0.085, { sg: -1, v0: true, rimE: 0 });
        for (const a of [CM_A0 - 1.5, CM_A0 + 1.5, CM_A0 + PI]) fleur(B, (x, y) => cmAt(a + x * 0.36, 2.26 - y * 0.46, 1.012), 0.02, FILI, q);
        vine(B, 18, (x, y) => cmAt(x * TAU, 1.665 - y * 0.75, 1.014), 0.016, FILI, q);
        { const th = 1.79; B.tor([0, 0, CM_R[2] * Math.cos(th)], CM_R[0] * Math.sin(th) * 1.006, 0.022, FILI, { seg: NS(44, q), rseg: 4 }); }
        B.ell([0, 0, -CM_R[2] - 0.03], [0.22, 0.22, 0.05], BRASS, { seg: 14, rings: 5 });
        return B.done(); })();
      for (const [nm, H] of [['slit0', 0.2], ['slit1', 0.3], ['slit2', 0.46]]) out[nm] = cmSlit(Bd(), H).done();
      out.thigh = (() => { const B = Bd(); B.tube([0, 0, 0], [1, 0, 0], 0.15, 0.125, LACQ, { seg: 8, edge: 0.12, cap0: false }); B.torX([0.1, 0, 0], 0.15, 0.05, BRASS, { seg: 12, rseg: 5 }); return B.done(); })();
      out.kneeM = (() => { const B = Bd(); B.sph([0, 0, 0], 0.15, BRASS, 12); B.torX([0.1, 0, 0], 0.115, 0.035, BRASS, { seg: 12, rseg: 5 }); B.torX([-0.1, 0, 0], 0.125, 0.035, BRASS, { seg: 12, rseg: 5 }); return B.done(); })();
      out.shinA = Bd().tube([0, 0, 0], [1, 0, 0], 0.118, 0.078, LACQ, { seg: 8, edge: 0.12, cap1: false }).done();
      out.shinB = Bd().tube([0, 0, 0], [1, 0, 0], 0.078, 0.012, LACQ, { seg: 8, edge: 0.12, cap0: 'round', cap1: false }).done();
      return out; }),
    pose(ph, md) { const gape = md === 'gulp' ? 1 : 0, gulp = md === 'full' ? 1 : 0, spit = md === 'spit' ? 1 : 0, hit = md === 'hit' ? 1 : 0, die = md === 'die', kd = die ? clamp(ph * 1.25, 0, 1) : 0, run = ph * TAU, L = [], hz = [], fx = kd * 0.8;
      const walk = gape || gulp || spit || hit || die ? 0 : 1, pul = ph < 0.5 ? 0 : 1, df = sstep(0, 0.75, kd);
      const bz = 2.08 + walk * 0.04 * Math.sin(run * 2) - gape * 0.03 - gulp * 0.2 - spit * (0.02 + 0.06 * pul) - df * 1.1;
      const tilt = gape ? 0.2 + 0.03 * pul : gulp ? -0.1 : spit ? -0.2 + 0.08 * pul : hit ? -0.16 : walk * 0.04 * Math.sin(run);
      let TR = mm(rz(CM_A0), mm(ry(-tilt), rz(-CM_A0))); if (die) TR = mm(rx(0.42 * df), TR);
      const back = spit ? 0.1 + 0.06 * pul : hit ? 0.1 : 0, bc = [-Math.cos(CM_A0) * back, -Math.sin(CM_A0) * back + df * 0.1, bz];
      const inner = (gape * 0.5 + gulp * 1.6 + spit * (2.2 - 0.7 * pul)) * (1 - kd), sg = (1.35 + gape * (1.1 + 0.4 * pul) + gulp * 2.2 + spit * (1.2 + 0.5 * pul)) * (1 - kd);
      L.push(P('bowl', bc, TR, { glow: inner, kind: 1, glow2: hit * 0.4, wear: 0.3, fx }), P(gape ? 'slit2' : gulp || spit || hit ? 'slit1' : 'slit0', bc, TR, { glow: sg, wear: 0.3, fx, outline: false }));
      CM_LEGS.forEach((a, i) => { const ca = Math.cos(a), sa = Math.sin(a), u = run + i * TAU / 3, hip = vadd(bc, mv(TR, cmAt(a, 2.5, 1.06)));
        const lift = walk * Math.max(0, Math.sin(u)) * 0.15, step = walk * Math.cos(u) * 0.1, rr = 1.52 + (gape + spit) * 0.1 + df * 0.5;
        const foot = [ca * rr + step, sa * rr, lift], kn = knee(hip, foot, 0.6, 1.2 + df * 0.05, vnrm([ca, sa, 0.25 + df * 0.6])), mid = vadd(vlerp(kn, foot, 0.5), [ca * 0.08, sa * 0.08, 0]), w = 0.3 + i * 0.2;
        L.push(stretch('thigh', hip, kn, { wear: w, fx }), P('kneeM', kn, frameXZ(vsub(foot, hip), [0, 0, 1]), { wear: w, fx }), stretch('shinA', kn, mid, { wear: w + 0.1, fx }), stretch('shinB', mid, foot, { wear: w + 0.15, fx })); });
      const sp = vadd(bc, mv(TR, cmAt(CM_A0, 2.12, 1.03)));
      if (!die) { hz.push([sp, 0.75 + gape * 0.25, GOLD_HI, 0.16 + gape * 0.24 + gulp * 0.4 + spit * 0.3]); if (gulp || spit) hz.push([vadd(bc, [0, 0, 0.1]), 1.15, '#FFE2A0', gulp ? 0.4 : 0.34 - 0.14 * pul]); }
      return { parts: L, halos: hz, occ: die ? [] : [[bc[0], bc[1], bc[2] - 0.3, 0.9]], shadow: [1.45, 0.44, die ? 0.26 : 0.32] }; } };

  /* ---- the world leech ---- */
  const WL_N = 16, WL_RC = [-0.5, 0, 0.66], WL_AX = vnrm([0.5, 0.85, 0.1]), WL_RR = 0.58;
  const WL_PTS = [[1.62, 0.16, 0.22], [1.12, 0.26, 0.24], [0.6, 0.34, 0.26], [0.05, 0.3, 0.34], [-0.5, 0, 0.66], [-0.84, -0.47, 0.88], [-0.9, -0.46, 1.38], [-0.63, -0.07, 1.64], [-0.3, 0.39, 1.38], [-0.07, 0.55, 0.92]];
  const wlRad = u => 0.285 * (0.62 + 0.38 * sstep(0, 0.12, u)) * (1 - 0.6 * sstep(0.44, 1, u));
  /* (its mint thread: a wisp curling up off the ring's rim, in the ring's frame: x across, y up, radius 1) */
  const WL_THREAD = [[0.4, 0.92, 0], [0.62, 1.2, 0.04], [0.98, 1.38, 0.08], [1.08, 1.72, 0.04], [0.8, 1.92, -0.04], [0.98, 2.2, 0.0], [1.3, 2.3, 0.04]];
  DEF.worldleech = { ext: 2.15, nf: 6, yaw: 0.12, tilt: 0.3, k: 0.92, modes: ['', 'tether', 'hit', 'die'], few: { tether: 3, hit: 1 }, foot: 0.62, ink: 1.5, burst: 0, anch: { ring: WL_RC },
    G: model('worldleech', q => { const out = {}, Bd = () => GLM.builder(q);
      out.seg = (() => { const B = Bd(); B.surf((u, v) => [u, Math.cos(v * TAU), Math.sin(v * TAU)], NS(3, q), NS(14, q), () => PORC, { flip: true }); return B.done(); })();
      out.joint = Bd().sph([0, 0, 0], 1, PORC, 14).done();
      out.head = Bd().ell([0, 0, 0], [1.7, 1, 1], PORC, { seg: 14, rings: 8 }).done();
      /* (a gold fleur laid round the capsule's back) */
      out.mark = fleur(Bd(), (x, y) => [y * 1.15, Math.sin(x * 1.15) * 1.04, Math.cos(x * 1.15) * 1.04], 0.045, FILI, q).done();
      out.band = vine(Bd(), 6, (x, y) => [y * 1.6, Math.sin(x * TAU) * 1.04, Math.cos(x * TAU) * 1.04], 0.04, FILI, q).done();
      out.rose = rosette(Bd(), (x, y) => { const a = x * 1.6; return [y * 1.6, Math.sin(a) * 1.04, Math.cos(a) * 1.04]; }, 0.045, FILI, q).done();
      out.ring = (() => { const B = Bd(); facetRing(B, 1, 0.2, 14, 6, RINGM); return B.done(); })();
      out.thread = (() => { const B = Bd(), pts = []; for (let i = 0; i <= 18; i++) pts.push(crPt(WL_THREAD, i / 18)); for (let i = 1; i < pts.length; i++) B.tube(pts[i - 1], pts[i], 0.05 * (1 - i / 24), 0.05 * (1 - (i + 1) / 24), MINTL, { seg: 5, cap0: i === 1 ? 'round' : false, cap1: i === pts.length - 1 ? 'round' : false }); return B.done(); })();
      return out; }),
    pose(ph, md) { const teth = md === 'tether' ? 1 : 0, hit = md === 'hit' ? 1 : 0, die = md === 'die', kd = die ? clamp(ph * 1.25, 0, 1) : 0, run = ph * TAU, L = [], hz = [], fx = kd * 0.8;
      const walk = teth || hit || die ? 0 : 1, hump = walk * Math.max(0, Math.sin(run)), df = sstep(0, 0.8, kd), ctl = WL_PTS.map(p => p.slice());
      ctl[0][0] += hump * 0.1 - walk * 0.05; ctl[1][2] += hump * 0.24; ctl[1][0] -= hump * 0.08; ctl[2][2] += hump * 0.06; ctl[9][2] += walk * 0.04 * Math.sin(run + 1);
      if (teth) { const sw = 0.04 * Math.sin(run); ctl[0] = [1.2 + sw, 0.22, 1.22]; ctl[1] = [1.12, 0.28, 0.7]; ctl[2] = [0.72, 0.34, 0.32]; ctl[9][2] += 0.08; }
      if (hit) { ctl[0] = [1.32, 0.2, 0.6]; ctl[1] = [0.95, 0.28, 0.5]; }
      if (die) for (let i = 0; i < ctl.length; i++) { const p = ctl[i], u = i / (ctl.length - 1); ctl[i] = vlerp(p, [1.5 - u * 2.7, 0.25 + 0.26 * Math.sin(u * 7), wlRad(u) * 0.95], df); }
      const pts = []; for (let i = 0; i <= WL_N; i++) pts.push(crPt(ctl, i / WL_N));
      for (let i = 0; i < WL_N; i++) { const a = pts[i], b = pts[i + 1], r0 = wlRad((i + 0.5) / WL_N);
        L.push(bone('seg', a, b, { s: r0, sc: [vlen(vsub(b, a)) / r0, 1, 1], kind: 2, wear: 0.12 + i * 0.061, fx, glow2: hit * 0.35 })); if (i > 0) L.push(P('joint', a, frameXZ(vsub(b, pts[i - 1]), [0, 0, 1]), { s: wlRad(i / WL_N) * 0.995, kind: 2, wear: 0.15 + i * 0.057, fx, glow2: hit * 0.35 })); }
      L.push(P('head', pts[0], frameXZ(vsub(pts[0], pts[1]), [0, 0, 1]), { s: wlRad(0) * 0.99, kind: 2, wear: 0.5, fx, glow2: hit * 0.35 }), P('joint', pts[WL_N], I3(), { s: wlRad(1) * 0.99, kind: 2, wear: 0.9, fx }));
      for (const [i, nm] of [[1, 'band'], [3, 'mark'], [5, 'rose'], [9, 'band'], [12, 'mark']]) { const a = pts[i], b = pts[i + 1], r0 = wlRad((i + 0.5) / WL_N); L.push(P(nm, vlerp(a, b, 0.5), frameXZ(vsub(b, a), vnrm([0, 0.55, 0.85])), { s: r0, wear: 0.3 + i * 0.05, fx })); }
      /* the ring: upright, the capsule threaded through it; turning (two facets a cycle, so the walk loops), lit and fast as it tethers */
      const ax = die ? vnrm(vlerp(WL_AX, [0.05, 0.1, 1], df)) : WL_AX, rc = die ? vlerp(WL_RC, [-0.5, 0.42, 0.1], df) : WL_RC, xd = vnrm(vcross([0, 0, 1], ax)), RA = frameXZ(vlen(xd) < 0.5 ? [1, 0, 0] : xd, ax);
      const ang = ph * (TAU / 12) * (teth ? 4 : 2), rg = (0.3 + teth * (1.4 + 0.4 * Math.sin(run))) * (1 - kd);
      L.push(P('ring', rc, mm(RA, rz(ang)), { s: WL_RR, glow: rg, glow2: hit * 0.3, wear: 0.4, fx }));
      if (!die) { const TRm = mm(RA, mm(rz(0.06 * Math.sin(run)), rx(0.12 * Math.sin(run + 1)))); L.push(P('thread', rc, TRm, { s: WL_RR, glow: 0.7 + teth * 1.2 + 0.15 * Math.sin(run * 2), fx, outline: false })); hz.push([vadd(rc, mv(TRm, vmul([1.0, 1.7, 0], WL_RR))), 0.55, MINT_HI, 0.18 + teth * 0.15]); }
      if (teth) hz.push([rc, 0.95, MINT_HI, 0.3 + 0.08 * Math.sin(run)], [rc, 0.45, '#FFFFFF', 0.2]);
      const occ = []; for (let i = 1; i < WL_N; i += 2) occ.push([pts[i][0], pts[i][1], pts[i][2], wlRad(i / WL_N) * 1.05]);
      return { parts: L, halos: hz, occ: die ? [] : occ, shadow: [1.25, 0.4, die ? 0.24 : 0.3] }; } };

  /* ---- the unborn pilgrim ---- */
  const UP_H = 1.72, UP_AZ = [-PI / 2, 0.44, PI - 0.44];
  const upR = v => 0.06 + 0.84 * Math.pow(Math.sin(PI * Math.pow(clamp(v, 0, 1), 1.3)), 0.72), upHA = v => 0.99 * (1 - 0.9 * Math.pow(sstep(0.5, 1, v), 1.4));
  const upPetal = (u, v) => { const ph = (u * 2 - 1) * upHA(v), R = upR(v); return [R * Math.cos(ph), R * Math.sin(ph), -UP_H * v]; };
  DEF.unbornpilgrim = { ext: 2.35, nf: 6, yaw: 0, tilt: 0.42, k: 0.88, alias: { cast: 'c2' }, modes: ['', 'c1', 'c2', 'c3', 'c4', 'shut', 'pulse', 'hit', 'die'], few: { c1: 1, c2: 1, c3: 1, c4: 1, shut: 2, pulse: 1, hit: 1 }, foot: 0.9, ink: 1.6, burst: 2, anch: { heart: [0, 0, 1.3] },
    G: model('unbornpilgrim', q => { const out = {}, Bd = () => GLM.builder(q);
      out.petal = (() => { const B = Bd(); shell(B, upPetal, NS(12, q), NS(18, q), PORC, PORCIN, 0.045, { sg: -1, u0: true, u1: true, v1: true, e: (u, v) => Math.max(0, Math.abs(u * 2 - 1) * 10 - 9) * 0.6 });
        const onP = (u, v) => { const p = upPetal(clamp(u, 0, 1), clamp(v, 0, 1)), l = Math.hypot(p[0], p[1]) || 1, k = 1 + 0.02 / l; return [p[0] * k, p[1] * k, p[2]]; };
        fleur(B, (x, y) => onP(0.5 + x * 0.42, 0.5 - y * 0.3), 0.017, FILI, q);
        for (const sd of [1, -1]) vine(B, 6, (x, y) => { const v = 0.45 + x * 0.66, hw = 0.5 - 0.07 / Math.max(0.25, upHA(v)); return onP(0.5 + sd * (hw - y * 0.6), v); }, 0.012, FILI, q, true);
        return B.done(); })();
      out.star = (() => { const B = Bd(), pts = []; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + PI / 2, r = i % 4 === 0 ? (i % 8 === 0 ? 0.74 : 0.6) : i % 2 === 0 ? 0.36 : 0.135; pts.push([r * Math.cos(a), r * Math.sin(a)]); }
        B.push([1, 0, 0], [0, 0, 1], [0, -1, 0]); B.prism(pts, -0.04, 0.04, STAR, { b: 0.022 }); B.pop(); return B.done(); })();
      out.core = Bd().sph([0, 0, 0], 1, MINTL, 12).done();
      out.crown = (() => { const B = Bd(); ZUP(B); B.lathe([[-0.06, 0.15], [0.0, 0.17], [0.05, 0.16], [0.09, 0.1], [0.14, 0.065], [0.2, 0.085], [0.25, 0.05], [0.3, 0.0]], GOLDP, { seg: 14 }); B.pop(); B.tor([0, 0, 0.0], 0.165, 0.03, FILI, { seg: 16, rseg: 5 }); return B.done(); })();
      return out; }),
    pose(ph, md) { const cs = md.length === 2 && md[0] === 'c' ? clamp(+md[1], 1, 4) : 0, shut = md === 'shut' ? 1 : 0, pulse = md === 'pulse' ? 1 : 0, hit = md === 'hit' ? 1 : 0, die = md === 'die', kd = die ? clamp(ph * 1.25, 0, 1) : 0, run = ph * TAU, L = [], hz = [], fx = kd * 0.8;
      const idle = cs || shut || pulse || hit || die ? 0 : 1, pul = ph < 0.5 ? 0 : 1, df = sstep(0, 0.75, kd), bob = (idle ? 0.07 : 0.02) * Math.sin(run);
      const op = shut ? 0 : pulse ? 0.7 : cs ? [0.36, 0.25, 0.14, 0.05][cs - 1] : hit ? 0.56 : 0.48 + 0.03 * Math.sin(run);
      const zc = die ? 2.34 - df * 2.1 : 2.34 + bob - cs * 0.05 - shut * 0.24 + pulse * 0.1, gi = (shut ? 2.2 + 0.5 * pul : cs ? 1.3 + 0.25 * cs : pulse ? 2.9 : 1.3 + 0.15 * Math.sin(run)) * (1 - kd), hc = [0, 0, zc];
      UP_AZ.forEach((a, i) => { let o2 = i === 0 ? op * 0.6 : op, o = hc; if (die) { o2 = 0.36 + 1.1 * df; o = [Math.cos(a) * 0.3 * df, Math.sin(a) * 0.3 * df, zc]; }
        L.push(P('petal', o, mm(rz(a), ry(-o2 + (hit ? 0.08 * (i - 1) : 0))), { glow: gi, glow2: hit * 0.4, wear: 0.2 + i * 0.27, fx })); });
      const sc = die ? [0.1, 0.12, Math.max(0.1, 1.36 - df * 1.3)] : [0, 0.02, zc - 0.98], ss = pulse ? 1.4 : shut ? 0.8 : cs ? 1.1 - cs * 0.07 : 1.15;
      L.push(P('star', sc, die ? mm(rx(1.45 * df), ry(0.5)) : ry(ph * TAU / 4), { s: ss, glow: (pulse ? 2.6 : shut ? 1.8 : 0.5 + cs * 0.3) * (1 - kd), wear: 0.3, fx }), P('core', vadd(sc, [0, -0.14, 0]), I3(), { s: 0.2 + pulse * 0.1, glow: (pulse ? 2.4 : 0.8 + cs * 0.3 + shut * 0.8) * (1 - kd), fx, outline: false }));
      if (!die) L.push(P('crown', hc, I3(), { wear: 0.5, fx }));
      if (!die) { hz.push([sc, 1.05 + pulse * 0.5, MINT_HI, shut ? 0.26 + 0.1 * pul : pulse ? 0.5 : 0.1 + cs * 0.04 + 0.02 * Math.sin(run)]); if (pulse) hz.push([sc, 0.5, '#FFFFFF', 0.3]); }
      else hz.push([sc, 0.8, MINT_HI, 0.25 * (1 - kd)]);
      return { parts: L, halos: hz, occ: [], shadow: [0.85 + pulse * 0.2, 0.26, die ? 0.3 : 0.22] }; } };

  /* ---- the coffin runner ---- */
  const RN_HX = [0.85, 0, -0.85], RN_PL = [[0, 0.47], [0.2, 0.5], [0.9, 0.24], [0.9, -0.24], [0.2, -0.5], [0, -0.47]], RN_JW = [[0, 0.44], [0.24, 0.46], [0.76, 0.24], [0.76, -0.24], [0.24, -0.46], [0, -0.44]];
  DEF.coffinrunner = { ext: 2.2, nf: 6, yaw: 0.34, tilt: 0.36, k: 0.8, modes: ['', 'aim', 'charge', 'open', 'hit', 'die'], few: { aim: 2, charge: 3, open: 2, hit: 1 }, foot: 0.5, ink: 1.8, burst: 1, anch: { head: [1.75, 0.05, 0.9], back: [0, 0, 1.4] },
    G: model('coffinrunner', q => { const out = {}, Bd = () => GLM.builder(q);
      out.body = (() => { const B = Bd();
        B.box([0, 0, 0.235], [1.3, 0.42, 0.035], 0.02, PORC); B.box([0, 0, -0.235], [1.3, 0.42, 0.035], 0.02, PORC); B.box([0, 0.385, 0], [1.3, 0.035, 0.27], 0.02, PORC); B.box([0, -0.385, 0], [1.3, 0.035, 0.27], 0.02, PORC); B.box([-1.265, 0, 0], [0.035, 0.42, 0.27], 0.02, PORC);
        B.box([-0.06, 0, 0], [1.16, 0.34, 0.19], 0, DARK);   /* (its dark interior, seen through the open front) */
        B.box([0, 0, -0.285], [1.33, 0.45, 0.03], 0.015, PORC); B.box([0, 0, 0.268], [1.31, 0.428, 0.008], 0, FILI);
        for (const sy of [1, -1]) { for (const hx of RN_HX) { B.push([0, 0, 1], [1, 0, 0], [0, 1, 0], [hx, sy * 0.425, -0.27]); B.tor([0, 0, 0], 0.25, 0.035, BRASS, { seg: 14, rseg: 5, ph0: -PI / 2, ph1: PI / 2 }); B.pop(); B.ell([hx, sy * 0.415, -0.27], [0.225, 0.02, 0.225], LACQ, { seg: 12, rings: 6 }); }
          for (const cx of [0.5, -0.2, -0.9]) { B.box([cx, sy * 0.436, 0.25], [0.075, 0.022, 0.085], 0.012, BRASS); B.tube([cx - 0.09, sy * 0.462, 0.262], [cx + 0.09, sy * 0.462, 0.262], 0.03, 0.03, BRASS, { seg: 8, cap0: 'flat', cap1: 'flat' }); }
          for (const cx of [0.425, -0.425]) fleur(B, (x, y) => [cx + x * 0.3 * sy, sy * 0.428, -0.0 + y * 0.2], 0.014, FILI, q); }
        return B.done(); })();
      out.lid = (() => { const B = Bd(); B.box([0, 0, 0], [1.35, 0.47, 0.055], 0.03, PORC); for (const cx of [0.82, -0.82]) fleur(B, (x, y) => [cx + y * 0.3, -x * 0.34, 0.06], 0.014, FILI, q);
        rosette(B, (x, y) => [x * 0.36, y * 0.36, 0.06], 0.013, FILI, q);
        for (const sy of [1, -1]) vine(B, 16, (x, y) => [x * 2.5, sy * (0.37 - y * 1.0), 0.059], 0.011, FILI, q, true);
        return B.done(); })();
      out.plate = (() => { const B = Bd(); B.prism(RN_PL, -0.035, 0.035, PORC, { b: 0.018 }); fleur(B, (x, y) => [0.44 + y * 0.42, -x * 0.42, 0.04], 0.014, FILI, q);
        B.tube([0.9, -0.24, 0], [0.9, 0.24, 0], 0.024, 0.024, FILI, { seg: 6 }); for (const sy of [1, -1]) B.tube([0.2, sy * 0.5, 0.036], [0.9, sy * 0.24, 0.036], 0.018, 0.018, FILI, { seg: 5 }); B.tube([0, -0.36, 0], [0, 0.36, 0], 0.058, 0.058, BRASS, { seg: 10, cap0: 'flat', cap1: 'flat' }); for (const y of [0.22, -0.22]) B.tube([0, y - 0.05, 0], [0, y + 0.05, 0], 0.076, 0.076, BRASS, { seg: 10, cap0: 'flat', cap1: 'flat' });
        return B.done(); })();
      out.jaw = (() => { const B = Bd(); B.prism(RN_JW, -0.03, 0.03, PORC, { b: 0.015 }); B.tube([0.76, -0.24, 0], [0.76, 0.24, 0], 0.022, 0.022, FILI, { seg: 6 }); return B.done(); })();
      out.socket = Bd().ell([0, 0, 0], [0.3, 0.34, 0.2], DARK, { seg: 14, rings: 8 }).done();
      out.eye = Bd().sph([0, 0, 0], 1, EYE, 18).done();
      out.thigh = platedLimb(Bd(), 0.135, 0.105, 3).done();
      out.shin = platedLimb(Bd(), 0.105, 0.07, 3).done();
      /* (the foot: a plated pad, a brass cuff, three curved gold claws) */
      out.foot = (() => { const B = Bd(); B.push([0.7, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0]); platedLimb(B, 0.27, 0.21, 2); B.pop(); B.torX([0.02, 0, 0], 0.29, 0.045, BRASS, { seg: 10, rseg: 4 });
        for (const y of [0.22, 0, -0.22]) { const p0 = [0.62, y, 0.02], p1 = [0.98, y * 1.35, 0.0], p2 = [1.28, y * 1.6, -0.16]; B.tube(p0, p1, 0.1, 0.07, GOLDP, { seg: 6, cap0: 'round', cap1: false }); B.spike(p1, p2, 0.07, GOLDP, { seg: 6 }); }
        return B.done(); })();
      /* (a brass knuckle: a drum with raised rims and a gold pin) */
      out.joint = (() => { const B = Bd(); B.sph([0, 0, 0], 0.8, BRASS, 12); B.tube([0, -0.62, 0], [0, 0.62, 0], 0.62, 0.62, BRASS, { seg: 12, cap0: 'flat', cap1: 'flat' }); for (const y of [0.5, -0.5]) B.torY([0, y, 0], 0.66, 0.1, BRASS, { seg: 12, rseg: 4 }); B.tube([0, -0.78, 0], [0, 0.78, 0], 0.26, 0.26, GOLDP, { seg: 8, cap0: 'flat', cap1: 'flat' }); return B.done(); })();
      return out; }),
    pose(ph, md) { const aim = md === 'aim' ? 1 : 0, charge = md === 'charge' ? 1 : 0, open = md === 'open' ? 1 : 0, hit = md === 'hit' ? 1 : 0, die = md === 'die', kd = die ? clamp(ph * 1.25, 0, 1) : 0, run = ph * TAU, L = [], hz = [], fx = kd * 0.8;
      const walk = aim || charge || open || hit || die ? 0 : 1, pul = ph < 0.5 ? 0 : 1, df = sstep(0, 0.7, kd), gal = charge ? Math.sin(run * 3) : 0;
      const bz = 0.98 + walk * 0.025 * Math.sin(run * 2) - aim * (0.14 + 0.02 * pul) - charge * (0.1 - 0.04 * gal) - open * 0.1 - df * 0.5;
      const pitch = aim ? 0.1 : charge ? 0.07 + 0.03 * gal : open ? 0.13 : hit ? -0.1 : 0, bx = aim ? -0.16 - 0.03 * pul : open ? 0.08 : hit ? -0.1 : 0;
      const GR = die ? mm(rx(0.22 * df), ry(0.05 * df)) : ry(pitch), bc = [bx, 0, bz], at = p => vadd(bc, mv(GR, p));
      const ig = (0.35 + aim * 0.6 + open * (1.5 + 0.3 * pul)) * (1 - kd), va = die ? -0.35 - 0.5 * df : charge ? 0.585 : aim ? 0.2 + 0.06 * pul : open ? -1.05 + 0.05 * pul : hit ? -0.6 : -0.35 + 0.03 * Math.sin(run);
      L.push(P('body', bc, GR, { glow: ig, glow2: hit * 0.4, wear: 0.3, fx }));
      { const LR = die ? mm(GR, mm(rz(0.13 * df), rx(-0.16 * df))) : open ? mm(GR, ry(-0.11 - 0.02 * pul)) : GR;   /* (open: the lid sprung up at its front, hinged at its back) */
        L.push(P('lid', die ? at([-0.1 * df, 0.16 * df, 0.325 + 0.06 * df]) : open ? vadd(at([-1.35, 0, 0.33]), mv(LR, [1.35, 0, 0])) : at([0, 0, 0.325]), LR, { glow2: hit * 0.4, wear: 0.6, fx })); }
      L.push(P('plate', at([1.3, 0, 0.3]), mm(GR, ry(va)), { glow2: hit * 0.4, wear: 0.8, fx }), P('jaw', at([1.3, 0, -0.27]), mm(GR, ry(-0.1)), { glow2: hit * 0.4, wear: 0.45, fx }));
      L.push(P('socket', at([1.4, 0, -0.04]), GR, { glow: ig, wear: 0.2, fx, outline: false }));
      const ep = at([1.6, 0.06, 0.0]);
      if (!charge) L.push(P('eye', ep, mm(GR, frameXZ(vnrm([0.45, 0.75, 0.48]), [0, 0, 1])), { s: 0.19 + open * 0.02, glow: (aim ? 2.0 + 0.5 * pul : open ? 1.5 : 0.9) * (1 - kd), kind: open ? 1 : aim ? 0 : 0.35, wear: 0.3, fx, outline: false }));
      for (const sy of [1, -1]) RN_HX.forEach((hx, i) => { const u = run * (charge ? 3 : 1) + ((i + (sy > 0 ? 0 : 1)) % 2) * PI, hip = at([hx, sy * 0.4, -0.2]);
        const amp = charge ? 0.32 : 0.15 * walk, lift = (charge ? 0.2 : 0.13 * walk) * Math.max(0, Math.sin(u)), step = amp * Math.cos(u);
        const fx0 = hx + bx + step + aim * (i === 0 ? 0.3 : -0.04) + open * (i === 0 ? 0.22 : i === 2 ? -0.16 : 0) + df * (i - 1) * -0.12, foot = [fx0, sy * (0.74 + open * 0.12 + df * 0.36), lift];
        const ank = vadd(foot, [-0.14, 0, 0.3 - df * 0.2]), kn = knee(hip, ank, 0.5, 0.5, vnrm([-0.35, sy, 0.45 + df * 0.5])), toe = vadd(foot, [0.17, sy * 0.03, 0.03]), w = 0.3 + i * 0.15 + (sy > 0 ? 0 : 0.07);
        L.push(P('joint', hip, GR, { s: 0.15, wear: w, fx }), stretch('thigh', hip, kn, { wear: w, fx }), P('joint', kn, I3(), { s: 0.12, wear: w + 0.1, fx }), stretch('shin', kn, ank, { wear: w + 0.05, fx }), P('joint', ank, I3(), { s: 0.085, wear: w + 0.2, fx }), bone('foot', ank, toe, { s: vlen(vsub(toe, ank)) / 1.0 * 0.82, wear: w + 0.1, fx })); });
      if (!die && !charge) { hz.push([ep, 0.5 + aim * 0.3 + open * 0.4, MINT_HI, 0.22 + aim * (0.3 + 0.15 * pul) + open * 0.3]); if (aim || open) hz.push([ep, 0.22, '#FFFFFF', 0.3]); }
      if (open) hz.push([at([1.0, 0.3, 0.1]), 1.0, MINT, 0.2]);
      return { parts: L, halos: hz, occ: die ? [] : [[bc[0] + 0.85, 0, bz, 0.42], [bc[0], 0, bz, 0.42], [bc[0] - 0.85, 0, bz, 0.42]], shadow: [1.95, 0.52, die ? 0.3 : 0.36] }; } };
  const TYPES = Object.keys(DEF);

  /* ======================= baking a sprite frame ======================= */
  let CUR_BIO = null, ACT = null, ACTT = -1e9;
  const gameDbg = () => { try { const D = typeof arc !== 'undefined' && arc && arc.game && arc.game._dbg; return D || null; } catch (e) { return null; } };
  const gameBio = () => { const D = gameDbg(); try { return D && D.F ? D.F.biome : null; } catch (e) { return null; } };
  const bio = () => CUR_BIO || gameBio() || 'coffincity';
  function active() { const t = nowMs(); if (t - ACTT < 250 && ACT != null) return ACT; ACTT = t; const b = CUR_BIO || gameBio(); ACT = (!b || isLand(b)) && glBase(); return ACT; }
  const ST = { baked: 0, ms: 0, prov: 0, waitGL: 0, over: {}, lazy: 0, lazyK: [], hits: 0, deaths: 0, fx: { passes: 0, overPasses: 0, folded: 0, foldedOver: 0, quads: 0, lanes: 0, strikes: 0, rings: 0, tethers: 0, shields: 0, shadows: 0, halos: 0, bursts: 0, corpses: 0, badges: 0, stamped: 0, ms: 0 } };
  const BW = { t: -1e9, n: 0, ms: 0 }, PROV = [];
  const playing = () => typeof arc !== 'undefined' && arc && arc.state === 'play';
  function budget() { const t = nowMs(); if (t - BW.t > 14) { BW.t = t; BW.n = 0; BW.ms = 0; flushProv(); } return !playing() || win('__CATH_NOBUDGET') === 1 || (BW.n < 2 && BW.ms < 4); }
  let PRAF = 0;
  function provTick() { if (PRAF || typeof requestAnimationFrame !== 'function') return; const f = () => { PRAF = 0; if (!PROV.length) return; if (nowMs() - BW.t > 14) { BW.t = nowMs(); BW.n = 0; BW.ms = 0; flushProv(); } if (PROV.length) PRAF = requestAnimationFrame(f); }; PRAF = requestAnimationFrame(f); }
  function flushProv() { if (glWait()) return; const MC = DunArt.monCache; for (let i = 0; i < 2 && PROV.length; i++) { const k = PROV.shift(); if (MC) { MC.delete(k); MC.delete(k + '|f'); } } }
  const fewOf = (D, md) => !D.few ? 0 : D.few[md] || 0;
  const provKey = (type, r, ph, o, md0) => type + '|' + Math.max(4, Math.round(r)) + '|' + Math.floor(((ph % 1) + 1) % 1 * ((DunArt.NF && DunArt.NF[type]) || 4)) + '|' + (o && o.color) + '|' + md0;
  function bake(c, type, r, ph, o) {
    const sp = spOf(type), D = sp ? DEF[sp] : null, EL = D ? elOf(type, o && o.color) : 0, md0 = (o && o.mode) || '', left = md0.charCodeAt(md0.length - 1) === 60, md2 = left ? md0.slice(0, -1) : md0, md1 = (D && D.alias && D.alias[md2]) || md2, md = D && D.modes.includes(md1) ? md1 : '';
    if (D && glWait() && isLand(bio())) { ST.waitGL++; provTick(); if (PROV.length < 64) PROV.push(provKey(type, r, ph, o, md0)); return false; }   /* (the GPU's context lost or still compiling: painted in 2D for now, rendered again once it is back) */
    if (!D || !active() || !D.G.on()) return false;
    if (!budget()) { ST.prov++; provTick(); PROV.push(provKey(type, r, ph, o, md0)); return false; }
    const t0 = nowMs(); let ok = false;
    try { const Ps = D.pose(((ph % 1) + 1) % 1, md), V = { k: r * (D.k || 1), Rh: RH(D), X0: 0, Y0: D.foot * r }, sh = Ps.shadow, shy = 1 - (D.tilt || 0) * 0.55;   /* (none of these is baked facing each way: the engine mirrors the picture) */
      if (sh) blob(c, 0, V.Y0, sh[0] * r * (D.k || 1) * 1.05, sh[1] * shy * r * (D.k || 1) * 1.05, sh[2]);
      ok = glPass(c, V, Ps.parts, { light: EL || !LANDS[bio()] ? lightOf(EL) : bio(), el: EL, t: ph * 10, res: lowFx() ? 0.8 : 1, outline: D.ink || 1.6, occ: Ps.occ }, D.G);   /* (v485 YM: a colourway in its dungeon's light) */
      if (ok) { halos(c, V, Ps.halos, EL); const half = c.canvas ? c.canvas.width / 2 : 0, b = D.G.box; if (half && b) { const ov = Math.max(-b[0], b[2], -b[1], b[3]) / half; if (ov > (ST.over[type] || 0)) ST.over[type] = +ov.toFixed(2); } }
    } catch (e) { failed(); if (typeof console !== 'undefined') console.warn('CATH_BROOD bake ' + type, e); ok = false; }
    const dt = nowMs() - t0; BW.n++; BW.ms += dt; ST.ms += dt; if (ok) { ST.baked++; if (playing()) { ST.lazy++; if (ST.lazyK.length < 24) ST.lazyK.push(type + '|' + Math.round(r) + '|' + md0); } }
    return ok;
  }
  /* the painters wrapped; the sprites' room (EXT) and frame counts (NF) the models' own while the GPU is used (the 2D art's otherwise) */
  const DA = typeof DunArt !== 'undefined' ? DunArt : null, MP = DA ? DA.MP : {}, EXT = DA ? DA.EXT : {}, NF = DA ? DA.NF : {}, ORIG = {};
  /* (v485 YM: a variant type wrapped as its species; with no 2D painter of its own it borrows its species' plain one) */
  function wrapType(t) { if (ORIG[t]) return true; const sp = spOf(t); if (!sp || !DEF[sp]) return false; let p0 = MP[t]; if (typeof p0 !== 'function' && sp !== t) p0 = (ORIG[sp] && ORIG[sp].p0) || MP[sp]; if (typeof p0 !== 'function') return false; const e0 = EXT[t] || (sp !== t && ORIG[sp] ? ORIG[sp].e0 : 0) || 1.6, DT = DEF[sp]; ORIG[t] = { p0, e0 };
    MP[t] = function (c, r, ph, o) { if (bake(c, t, r, ph, o)) return; let md = (o && o.mode) || '', lf = false; if (md.charCodeAt(md.length - 1) === 60) { md = md.slice(0, -1); lf = true; }
      if (md === 'hit' || md === 'die' || md === 'pulse') md = ''; else if (md.length === 2 && md[0] === 'c' && sp === 'unbornpilgrim') md = 'cast';   /* (the 2D art has no such picture: its standing one; its one cast picture) */
      if (lf) { c.save(); c.scale(-1, 1); p0(c, r, ph, Object.assign({}, o, { mode: md })); c.restore(); return; }
      return p0(c, r, ph, md === ((o && o.mode) || '') ? o : Object.assign({}, o, { mode: md })); };
    try { Object.defineProperty(EXT, t, { get: () => (active() ? DT.ext : ORIG[t].e0), set: v => { ORIG[t].e0 = v; }, configurable: true, enumerable: true }); } catch (e) { /* (kept as it was) */ }
    const n0 = NF[t] || (sp !== t && ORIG[sp] ? ORIG[sp].n0 : 0) || 4; ORIG[t].n0 = n0; if (DT.nf && DT.nf !== n0) { try { Object.defineProperty(NF, t, { get: () => (active() ? DT.nf : ORIG[t].n0), set: v => { ORIG[t].n0 = v; }, configurable: true, enumerable: true }); } catch (e) { NF[t] = DT.nf; } }
    return true; }
  function wrapSprite() { if (!DA) return; const MS0 = DunArt.monSprite; if (typeof MS0 !== 'function' || MS0.__cathb) return;
    /* (the sprite cache's door: a still pose's frames asked under one frame's name, so they share its picture) */
    const ms = function (type, rpx, ph, color, mode, flash) { const sp = spOf(type), D = sp ? DEF[sp] : null;
      if (D && D.few && active()) { const m0 = mode || '', md = m0.charCodeAt(m0.length - 1) === 60 ? m0.slice(0, -1) : m0, k = fewOf(D, md); if (k) { const nf = D.nf || 4, fi = Math.floor(((ph % 1) + 1) % 1 * nf), per = Math.max(1, Math.floor(nf / k)); ph = (Math.min(k - 1, Math.floor(fi / per)) * per + 0.5) / nf; } }
      return MS0.call(this, type, rpx, ph, color, mode, flash); }; ms.__cathb = 1; DunArt.monSprite = ms; }
  const wrapAll = () => { for (const t of TYPES) wrapType(t); for (const t of variantTypes()) wrapType(t); };
  if (DA) { wrapAll(); wrapSprite(); }

  /* ======================= in play: the hit poses, the corpses ======================= */
  const SKf = () => Math.min((typeof arc !== 'undefined' && arc && arc.dpr) || 1, 2);
  const ATTACK = { aim: 1, leap: 1, land: 1, gulp: 1, full: 1, spit: 1, tether: 1, cast: 1, c1: 1, c2: 1, c3: 1, c4: 1, shut: 1, pulse: 1, charge: 1, open: 1 };
  /* the picture each of ours shows this frame (set just before the monsters are drawn; the rules write m.mode afresh every step) */
  function showModes(X) { const t = X.g.t;
    for (const m of X.mons) { const sp = spOf(m.type), D = sp && DEF[sp]; if (!D || m.dead || m.boss) continue;
      if (m.xmHp == null) m.xmHp = m.hp; if (m.hp < m.xmHp - 1e-6) { m.xmHitT = t; ST.hits++; } m.xmHp = m.hp;
      const struck = m.xmHitT != null && t - m.xmHitT < 0.22 && t >= m.xmHitT;
      if (sp === 'unbornpilgrim') { if (m.mode === 'cast') m.mode = 'c' + clamp(Math.ceil((m.castT || 0) / Math.max(0.01, m.castMax || 1.6) * 4), 1, 4);
        else if (!m.mode || m.mode === 'pulse') { let pu = false; const C = LAY.C; if (C) for (const w of C.waves) if (w.src === m && !w.done && w.t < 0.42) { pu = true; break; } if (pu) m.mode = 'pulse'; else if (m.mode === 'pulse') m.mode = null; } }
      if (struck && !(typeof m.mode === 'string' && ATTACK[m.mode])) m.mode = 'hit';
      else if (m.mode === 'hit' && !struck) m.mode = null; } }
  /* the slain: their death frames left on the floor for 0.6 s, a burst of their matter under them */
  const CORPSE_T = 0.6;
  function watchDeaths(X, LAY, dt) { const seen = LAY.seen2; seen.clear();
    for (const m of X.mons) { if (!isMine(m.type) || m.boss) continue; seen.add(m); if (!LAY.alive.has(m)) LAY.alive.set(m, 1); }
    for (const m of LAY.alive.keys()) { const gone = !seen.has(m) || m.dead || m.hp <= 0; if (!gone) continue; LAY.alive.delete(m);
      if ((m.dead || m.hp <= 0) && m.falling == null && !m.cathGone && LAY.corpses.length < 40) { const sp = spOf(m.type), el = elM(m); LAY.corpses.push({ type: m.type, x: m.x, y: m.y, r: m.r, color: m.color, face: m.face || 1, t: 0 }); ST.deaths++;
        if (!calm()) burst(m.x, m.y, m.r * (sp === 'coffinrunner' ? 3.0 : 2.7), DEF[sp].burst || 0, 0.6, el); } }
    for (let i = LAY.corpses.length - 1; i >= 0; i--) { const q = LAY.corpses[i]; q.t += dt; if (q.t >= CORPSE_T) LAY.corpses.splice(i, 1); } }
  function drawCorpses(c, X, LAY) { if (!LAY.corpses.length || !active()) return; const T = X.Tz(), zoom = (X.g && X.g.zoom) || 1, TS = T / zoom, SK = SKf(), k2 = zoom / SK, VW = X.W ? X.W() : 1e5, VH = X.H ? X.H() : 1e5;
    for (const q of LAY.corpses) { const D = DEF[spOf(q.type)]; if (!D) continue; const Xs = X.sx(q.x), Ys = X.sy(q.y); if (Xs < -T * 3 || Xs > VW + T * 3 || Ys < -T * 3 || Ys > VH + T * 3) continue;
      const u = q.t / CORPSE_T, fi = Math.min(3, Math.floor(u / 0.62 * 4)), left = q.face < 0, nf = D.nf || 4, s = DunArt.monSprite(q.type, q.r * TS * SK, (Math.floor(fi * nf / 4) + 0.5) / nf, q.color, 'die', false);
      c.save(); c.globalAlpha = u < 0.75 ? 1 : 1 - (u - 0.75) / 0.25; c.translate(Xs, Ys); if (left) c.scale(-1, 1); c.drawImage(s.cv, -s.half * k2, -s.half * k2, s.half * 2 * k2, s.half * 2 * k2); c.restore(); ST.fx.corpses++; } }
  /* ---- the mite's late shadow: a flat dark copy of its own picture on the floor, where it stood one second ago (20zzk's m.sh) ---- */
  const DARKS = new Map();
  const FRINGE = ['rgba(120,205,190,.55)', 'rgba(232,140,192,.6)', 'rgba(168,146,250,.62)', 'rgba(245,214,110,.58)'];   /* (v485 YM: the fringe in the colourway's light) */
  function darkOf(s, el) { let d = DARKS.get(s.cv); if (d) return d; if (DARKS.size > 40) { for (const [k, v] of DARKS) { v.width = v.height = 1; DARKS.delete(k); if (DARKS.size <= 24) break; } }
    /* (dark, with a thin cold fringe: the floors here are polished black, and a shadow must still part from them) */
    d = document.createElement('canvas'); d.width = s.cv.width; d.height = s.cv.height; const g = d.getContext('2d'), e = Math.max(1, Math.round(d.width / 80)), k = document.createElement('canvas'); k.width = d.width; k.height = d.height; const kg = k.getContext('2d');
    kg.drawImage(s.cv, 0, 0); kg.globalCompositeOperation = 'source-in'; kg.fillStyle = '#0A0714'; kg.fillRect(0, 0, k.width, k.height);
    for (const [ox, oy] of [[-e, 0], [e, 0], [0, -e], [0, e]]) g.drawImage(s.cv, ox, oy); g.globalCompositeOperation = 'source-in'; g.fillStyle = FRINGE[el || 0] || FRINGE[0]; g.fillRect(0, 0, d.width, d.height); g.globalCompositeOperation = 'source-over'; g.drawImage(k, 0, 0); k.width = k.height = 1;
    DARKS.set(s.cv, d); return d; }
  const shadowShown = m => spOf(m.type) === 'paradoxmite' && !m.dead && m.sh && (Math.abs(m.sh.x - m.x) + Math.abs(m.sh.y - m.y) > 0.05 || !!m.pn);
  function drawShadows(c, X) { if (!active()) return; const T = X.Tz(), zoom = (X.g && X.g.zoom) || 1, TS = T / zoom, SK = SKf(), k2 = zoom / SK, D = DEF.paradoxmite, VW = X.W ? X.W() : 1e5, VH = X.H ? X.H() : 1e5;
    for (const m of X.mons) { if (!shadowShown(m)) continue; const Xs = X.sx(m.sh.x), Ys = X.sy(m.sh.y); if (Xs < -T * 2 || Xs > VW + T * 2 || Ys < -T * 2 || Ys > VH + T * 2) continue;
      const air = (m.sh.z || 0) > 0.04, s = DunArt.monSprite(m.type, m.r * TS * SK, air ? 0.1 : m.ph || 0, m.color, air ? 'leap' : '', false); if (!s || !s.cv || s.cv.width < 4) continue;
      const rT = m.r * T, hs = s.half * k2, ft = D.foot * rT, d = darkOf(s, elM(m));
      c.save(); c.translate(Xs, Ys + ft * 0.9); c.transform(m.face < 0 ? -1 : 1, 0, -0.32, 0.46, 0, 0); c.globalAlpha = air ? 0.5 : 0.62; c.drawImage(d, -hs, -(hs + ft), hs * 2, hs * 2); c.restore(); ST.fx.shadows++; } }

  /* ======================= their marks on the GPU (FGFX kinds 1035..1041, laid over) ======================= */
  const FGX = () => { try { const F = self.NIDHOGG_MOVES && self.NIDHOGG_MOVES.FGFX; return F && F.usable() ? F : null; } catch (e) { return null; } };
  const fxOn = () => win('__CATH_FX') !== 0 && win('__DUN_GL') !== 0 && !!FGX();
  /* each land's colours for them: bright on the polished black and the plum court; deeper on the orrery's ivory ring (a tell must read
     on a pale floor too). The hostile area in the rift's coral, order and links in its gold, what is the creature's own light in mint */
  const PAL = { coffincity: { tell: '#F29A94', gold: '#F2D596', mint: '#A8F5E4', strike: '#FFE9DC', deep: 0 }, orrery: { tell: '#B23E4A', gold: '#94661A', mint: '#1F8472', strike: '#A8404A', deep: 1 }, funeral: { tell: '#F5A29A', gold: '#F0D08C', mint: '#B0F7E8', strike: '#FFE9DC', deep: 0 } };
  /* (v485 YM) each colourway's: LIGHT deep rose on its white marble (as the orrery's deep set on ivory), DARK violets on its obsidian,
     THUNDER electric gold and yellow-white on its wet slate. The hostile area strongest, order / the late echo paler, its own light last */
  const PAL_EL = { 1: { tell: '#B4285E', gold: '#9C5530', mint: '#C2508F', strike: '#A02058', deep: 1, ev: 1 }, 2: { tell: '#C46BFF', gold: '#E6DAFF', mint: '#9AA0FF', strike: '#F2EAFF', deep: 0, ev: 2 },
    3: { tell: '#FFAE1F', gold: '#FFE98A', mint: '#FFF4BC', strike: '#FFFBEA', deep: 0, ev: 3 } };
  const EVO = p => (p && p.ev ? p.ev * 2000 : 0);   /* (the colourway riding on a quad's seed: XM-FX reads its own light, metal and shards from it) */
  PAL.cathlight = PAL_EL[1]; PAL.cathdark = PAL_EL[2]; PAL.cathstorm = PAL_EL[3];
  const pal = () => PAL[bio()] || PAL_EL[elOfBio(bio())] || PAL.coffincity;
  const palM = m => PAL_EL[elM(m)] || pal();
  const LAY = { g: null, ft: -1e9, live: false, bursts: [], alive: new Map(), seen2: new Set(), corpses: [], sh: new Map(), X: null, C: null };
  const burst = (x, y, R, mode, max, el) => { if (LAY.bursts.length < 48) LAY.bursts.push({ x, y, R, mode, t: 0, max: max || 0.5, sd: Math.random() * 40, el: el || 0 }); };
  const CA = () => { try { return typeof CATH !== 'undefined' ? CATH : null; } catch (e) { return null; } };
  const ctxOf = X => { try { const A = CA(); return A && A.ctx ? A.ctx(X) : null; } catch (e) { return null; } };
  const myTell = p => p && p.by === 'brood' && p.src && isMine(p.src.type) && (p.kind === 'pounce' || p.kind === 'spit' || p.kind === 'charge' || p.kind === 'strike' || p.kind === 'pulse');
  const myWave = w => w && w.src && spOf(w.src.type) === 'unbornpilgrim';
  /* a named point of a monster's model on the screen (its picture mirrored when it faces left) */
  function anchor(X, m, name) { const D = DEF[spOf(m.type)], p = (D && D.anch && D.anch[name]) || [0, 0, 1], w = mv(RH(D), p), T = X.Tz(), rT = m.r * T, K = rT * ((D && D.k) || 1);
    return [X.sx(m.x) + (m.face < 0 ? -1 : 1) * w[0] * K, X.sy(m.y) - ((m.z || 0) + (m.liftZ || 0)) * T + ((D && D.foot) || 0.7) * rT + (w[1] * GY - w[2] * ZK) * K]; }
  /* what this layer draws this frame is stamped (20zzk's 2D then leaves it out): fr the frame the rules' drawGround will carry */
  function stamp(X, fr) { const C = LAY.C; if (!C) return; let n = 0;
    for (const p of C.tells) if (myTell(p)) { p.gpu = fr; n++; }
    for (const w of C.waves) if (myWave(w)) { w.gpu = fr; n++; }
    for (const m of X.mons) { if (m.dead) continue; const sp = spOf(m.type); if (sp === 'paradoxmite' || sp === 'worldleech') { m.gpu = fr; n++; } if (m.pilSh) { m.pilSh.gpu = fr; n++; } }
    ST.fx.stamped += n; }
  /* the environment's passes (20zzk3 CATH_PROPS): my quads are laid by hooks it calls inside them (onGround / onOver); a pass of my own is the fallback */
  const CP = () => { try { return typeof CATH_PROPS !== 'undefined' ? CATH_PROPS : null; } catch (e) { return null; } };
  const ceLive = X => { try { const C = CP(); return !!(C && typeof C.live === 'function' && C.live(X)) && win('__CATH_FOLD') !== 0; } catch (e) { return false; } };
  let HOOKED = false;
  function hookCE() { if (HOOKED) return; const C = CP(); if (!C || !Array.isArray(C.onGround)) return; HOOKED = true;
    const can = () => LAY.L && LAY.live && active() && fxOn() && win('__CATH_FOLD') !== 0;
    C.onGround.push(function xmGround(Q, X) { try { return can() ? LAY.L.fold(Q) : 0; } catch (e) { return 0; } });
    if (Array.isArray(C.onOver)) C.onOver.push(function xmOver(Q, X) { try { return can() ? LAY.L.foldOver(Q) : 0; } catch (e) { return 0; } });
    /* (the corpses' pictures and the late shadows on the floor before that pass, so every mark lies over them) */
    if (Array.isArray(C.beforeGround)) C.beforeGround.push(function xmFloor(c, X) { try { if (!LAY.L || !LAY.live || !LAY.g) return; drawCorpses(c, LAY.X, LAY); drawShadows(c, LAY.X); LAY.floorT = LAY.g.t; } catch (e) { /* (only pictures) */ } }); }
  /* the layer: its quads in the environment's passes (or one of its own, made only when something shows) */
  function fxLayer(X) {
    LAY.g = X.g; LAY.X = X; LAY.C = ctxOf(X); LAY.ft = -1e9; LAY.live = true; LAY.bursts.length = 0; LAY.alive.clear(); LAY.corpses.length = 0; LAY.foldT = null; LAY.overT = null; LAY.floorT = null; LAY.sh = new Map(); LAY.badges = [];
    try { CUR_BIO = (X.F && X.F.biome) || CUR_BIO; ACTT = -1e9; } catch (e) { /* */ } SP_C.clear();
    hookCE(); wrapAll(); wrapSprite();
    const API = {
      update(dt) { try { trim(); } catch (e) { /* */ } hookCE(); if (!LAY.C) LAY.C = ctxOf(X);
        for (let i = LAY.bursts.length - 1; i >= 0; i--) { const b = LAY.bursts[i]; b.t += dt; if (b.t >= b.max) LAY.bursts.splice(i, 1); }
        /* (a shield's rise and fall, each shielded creature's own) */
        for (const m of X.mons) { if (m.pilSh && !m.dead) LAY.sh.set(m, Math.min(1, (LAY.sh.get(m) || 0) + dt * 3.5)); }
        for (const [m, k] of LAY.sh) { if (m.pilSh && !m.dead) continue; const k2 = k - dt * 4; if (k2 <= 0 || m.dead) LAY.sh.delete(m); else LAY.sh.set(m, k2); }
        try { watchDeaths(X, LAY, dt); } catch (e) { /* (only pictures) */ } },
      /* every ground quad of this layer laid through Q (anything with .quad / .glow): the environment's ground pass, or a pass of its own */
      emit(Q) { const T = X.Tz(), p0 = pal(), K = CALM(), C = LAY.C, VW = X.W ? X.W() : 1e5, VH = X.H ? X.H() : 1e5, vis = (x, y, R) => x + R > -40 && x - R < VW + 40 && y + R > -40 && y - R < VH + 40; let n = 0; LAY.badges.length = 0;
        const lane = (wx, wy, a, len, w, col, q0, sd, sty) => { const ax = X.sx(wx), ay = X.sy(wy), dx = Math.cos(a), dy = Math.sin(a), L2 = len * T / 2, W2 = Math.max(0.3, w) * T * 0.625; if (!vis(ax + dx * L2, ay + dy * L2, L2 + W2)) return; Q.quad(1035, ax + dx * L2, ay + dy * L2, dx * L2, dy * L2, -dy * W2, dx * W2, col, 1, q0, sd + 100 * sty + K, len / Math.max(0.3, w)); n++; ST.fx.lanes++; };
        const sdOf = o => (o.xmSd == null ? (o.xmSd = Math.random() * 40) : o.xmSd), prog = t => (t.fired ? 1 + clamp(1 - t.flashT / 0.32, 0, 1) : clamp(1 - t.t / Math.max(0.01, t.lead), 0, 1));
        if (C) {
          for (const t of C.tells) { if (!myTell(t) || t.done) continue; const m = t.src, p = palM(m), sd = sdOf(t) + EVO(p);   /* (v485 YM: each in its creature's colourway) */
            if (t.kind === 'pounce') { const S = m.pn, first = S && S.t1, t1live = first && !first.done && first !== t;
              if (t.echo) { if (t1live && !first.fired) { const a = [t.x + Math.cos(t.a) * Math.min(t.len * 0.5, 1.4), t.y + Math.sin(t.a) * Math.min(t.len * 0.5, 1.4)]; LAY.badges.push([a[0] + Math.cos(t.a) * 0.75, a[1] + Math.sin(t.a) * 0.75, 2, 0.7]); continue; }   /* (the first strike still to come: one lane shown, both badges) */
                lane(t.x, t.y, t.a, t.len, t.w, p.gold, prog(t), sd, 1); if (!t.fired) LAY.badges.push([t.x + Math.cos(t.a) * Math.min(t.len * 0.5, 1.4), t.y + Math.sin(t.a) * Math.min(t.len * 0.5, 1.4), 2, 1]); }
              else { lane(t.x, t.y, t.a, t.len, t.w, p.tell, prog(t), sd, 0); if (!t.fired) LAY.badges.push([t.x + Math.cos(t.a) * Math.min(t.len * 0.5, 1.4), t.y + Math.sin(t.a) * Math.min(t.len * 0.5, 1.4), 1, 1]); } }
            else if (t.kind === 'spit') lane(t.x, t.y, t.a, t.len, t.w, p.gold, prog(t), sd, 2);
            else if (t.kind === 'charge') lane(t.x, t.y, t.a, t.len, t.w, p.tell, prog(t), sd, 3);
            else if (t.kind === 'strike') { const R = t.r1 * T / 0.88, Xs = X.sx(t.x), Ys = X.sy(t.y); if (vis(Xs, Ys, R)) { Q.quad(1036, Xs, Ys, R, 0, 0, R, t.fired ? p.strike : p.tell, 1, prog(t), sd + K, -2); n++; ST.fx.strikes++; } }
            else if (t.kind === 'pulse') { const R = t.r1 * T / 0.88, Xs = X.sx(t.x), Ys = X.sy(t.y); if (!t.fired && vis(Xs, Ys, R)) { Q.quad(1036, Xs, Ys, R, 0, 0, R, p.tell, 0.6, prog(t), sd + K, -1); n++; ST.fx.rings++; } } }
          for (const w of C.waves) { if (!myWave(w) || w.done) continue; const p = palM(w.src), R = (w.r1 + w.w) * T, Xs = X.sx(w.x), Ys = X.sy(w.y), u = clamp(w.t / w.dur, 0, 1); if (!vis(Xs, Ys, R)) continue;
            Q.quad(1036, Xs, Ys, R, 0, 0, R, p.tell, 1 - u * 0.45, w.r * T / R, sdOf(w) + EVO(p) + K, Math.max(0.012, w.w * T * 0.5 / R)); n++; ST.fx.rings++; } }
        for (const m of X.mons) { const sp = !m.dead && spOf(m.type); if (!sp) continue; const p = palM(m);
          if (sp === 'paradoxmite' && shadowShown(m)) { const Xs = X.sx(m.sh.x), Ys = X.sy(m.sh.y) + m.r * T * 0.55, R = m.r * T * 1.5, S = m.pn, hot = S && S.landed && S.t2 && !S.t2.fired ? clamp(1 - S.t2.t / 1.0, 0, 1) : 0;
            if (vis(Xs, Ys, R)) { Q.quad(1040, Xs, Ys, R, 0, 0, R * 0.5, p.mint, 1, 0.9, sdOf(m) + EVO(p) + K, hot); n++; } }
          if (sp === 'worldleech' && m.tether) { const s = m.tether, a = anchor(X, m, 'ring'), ax = X.sx(s.x), ay = X.sy(s.y), hx = (a[0] - ax) / 2, hy = (a[1] - ay) / 2, l = Math.hypot(hx, hy) || 1, w = T * 0.34, k = clamp((m.thT || 0) * 3, 0, 1);
            if (vis(ax + hx, ay + hy, l + w)) { Q.quad(1037, ax + hx, ay + hy, hx, hy, -hy / l * w, hx / l * w, p.mint, 1, k, sdOf(m) + EVO(p) + K, l / w); Q.glow(ax, ay, T * 0.9, p.mint, 0.16 * k); n += 2; ST.fx.tethers++; } }
          if (sp === 'coffinrunner' && m.mode === 'open') { const a = anchor(X, m, 'head'); if (vis(a[0], a[1], T * 2)) { Q.glow(a[0], X.sy(m.y) + T * 0.1, T * 1.5, p.mint, 0.2, 0.5); n++; } } }
        for (const b of LAY.bursts) { const k = Math.min(1, b.t / b.max), Xs = X.sx(b.x), Ys = X.sy(b.y), R = b.R * T; if (!vis(Xs, Ys, R)) continue; ST.fx.bursts++; Q.quad(1039, Xs, Ys - T * (b.mode === 2 ? 0.5 : 0.15), R, 0, 0, R * 0.8, (PAL_EL[b.el] || p0).mint, 1, k, b.sd + (b.el || 0) * 2000 + K, b.mode || 0); n++; }
        ST.fx.quads += n; return n; },
      /* the quads that lie over the creatures: a pilgrim's shield round each shielded one and the thread to it, the halo round a mouth's tooth symbol and round its paired opening's */
      emitOver(Q) { const T = X.Tz(), K = CALM(), VW = X.W ? X.W() : 1e5, VH = X.H ? X.H() : 1e5, vis = (x, y, R) => x + R > -40 && x - R < VW + 40 && y + R > -40 && y - R < VH + 40; let n = 0;
        const sdOf = o => (o.xmSd == null ? (o.xmSd = Math.random() * 40) : o.xmSd);
        for (const [m, k0] of LAY.sh) { if (m.dead) continue; const S = m.pilSh, k = k0 * (S ? clamp(S.t / 0.6, 0, 1) : 1), Xs = X.sx(m.x), Ys = X.sy(m.y) - m.r * T * 0.5 - (m.z || 0) * T, R = m.r * T * 1.45 / 0.8; if (!(k > 0.01) || !vis(Xs, Ys, R)) continue; const p = palM(S && S.by && !S.by.dead ? S.by : m);
          Q.quad(1038, Xs, Ys, R, 0, 0, R, p.mint, 1, k, sdOf(m) + EVO(p) + K, 0); n++; ST.fx.shields++;
          const by = S && S.by; if (by && !by.dead && !calm()) { const a = anchor(X, by, 'heart'), hx = (a[0] - Xs) / 2, hy = (a[1] - Ys) / 2, l = Math.hypot(hx, hy) || 1, w = T * 0.2; Q.quad(1037, Xs + hx, Ys + hy, hx, hy, -hy / l * w, hx / l * w, p.mint, 0.7, k, sdOf(m) + 100 + EVO(p) + K, l / w); n++; } }
        for (const m of X.mons) { if (m.dead || spOf(m.type) !== 'choirlessmouth' || !m.op) continue; const p = palM(m), q = m.op, k = clamp(q.k || 0, 0, 1), Xs = X.sx(m.x), Ys = X.sy(m.y) - m.r * T * 1.7, R = T * 0.52;
          if (vis(Xs, Ys, R)) { Q.quad(1041, Xs, Ys, R, 0, 0, R, p.gold, 1, k, sdOf(m) + EVO(p) + K, m.mode === 'gulp' ? 1 : 0); n++; ST.fx.halos++; }
          if (k > 0.01) { const Xo = X.sx(q.x), Yo = X.sy(q.y) - T * 0.55, Ro = T * 0.95; if (vis(Xo, Yo, Ro)) { Q.quad(1041, Xo, Yo, Ro, 0, 0, Ro, p.gold, 1, k, sdOf(q) + EVO(p) + K, 0); n++; ST.fx.halos++; } } }
        ST.fx.quads += n; return n; },
      /* (from the environment's passes) every quad folded into them: no pass of this layer's own */
      fold(Q) { const g = X.g; LAY.ft = g.t; LAY.foldT = g.t; let n = 0; try { n = this.emit(Q); } catch (e) { /* */ } ST.fx.folded++; return n; },
      foldOver(Q) { LAY.overT = X.g.t; let n = 0; try { n = this.emitOver(Q); } catch (e) { /* */ } ST.fx.foldedOver++; return n; },
      /* before the rules draw their ground: what this layer will draw this frame, stamped */
      pre() { if (!active()) return; try { showModes(X); } catch (e) { /* */ } if (!fxOn()) return; const C = LAY.C; if (C) try { stamp(X, C.fr + 1); } catch (e) { /* */ } },
      own(c, emit) { const F = FGX(); if (!F) return false; let Q = null; try { Q = F.begin(c, null); } catch (e) { Q = null; } if (!Q) return false; const tq = nowMs(); let n = 0;
        try { n = emit(Q); } catch (e) { /* (the pass still closes) */ } try { F.flush(c); } catch (e) { /* */ } ST.fx.ms += nowMs() - tq; return n > 0; },
      has() { const C = LAY.C; if (LAY.bursts.length) return true; if (C) { for (const t of C.tells) if (myTell(t)) return true; for (const w of C.waves) if (myWave(w)) return true; }
        for (const m of X.mons) if (!m.dead && ((m.tether && spOf(m.type) === 'worldleech') || shadowShown(m) || (m.mode === 'open' && spOf(m.type) === 'coffinrunner'))) return true; return false; },
      hasOver() { if (LAY.sh.size) return true; for (const m of X.mons) if (!m.dead && m.op && spOf(m.type) === 'choirlessmouth') return true; return false; },
      badgesDraw(c) { const A = CA(); if (!A || !A.badge || !LAY.badges.length) return; const T = X.Tz(); for (const [wx, wy, n, al] of LAY.badges) { c.save(); c.globalAlpha = al; try { (A.orderGlow || A.badge)(c, X.sx(wx), X.sy(wy), Math.max(16, T * 0.56), n, n > 1 ? A.PAL.ORDER : A.PAL.CORAL_HI); /* v492 JB: the mark's order by glow, no digit */ } catch (e) { /* */ } c.restore(); ST.fx.badges++; } LAY.badges.length = 0; },
      drawGround(c) { const g = X.g; if (!active()) return;
        if (LAY.floorT !== g.t) { try { drawCorpses(c, X, LAY); drawShadows(c, X); } catch (e) { /* */ } }
        if (!fxOn()) return;
        if (LAY.foldT !== g.t) {   /* (not laid in the environment's pass this frame) */
          if (ceLive(X) && HOOKED && LAY.foldT != null && g.t - LAY.foldT < 0.2 && g.t >= LAY.foldT) LAY.ft = g.t;   /* (the environment's pass lays them: it has been) */
          else { LAY.ft = g.t; if (this.has()) { if (this.own(c, Q => this.emit(Q))) ST.fx.passes++; } else LAY.badges.length = 0; } } },
      /* (the order badges last, over the creatures: a lane's first badge lies where its target stands) */
      drawOver(c) { const g = X.g; if (!active() || !fxOn()) return;
        if (LAY.overT !== g.t && !(ceLive(X) && HOOKED && LAY.overT != null && g.t - LAY.overT < 0.2 && g.t >= LAY.overT)) { if (this.hasOver() && this.own(c, Q => this.emitOver(Q))) ST.fx.overPasses++; }
        this.badgesDraw(c); } };
    LAY.L = API; return API;
  }
  const RF = () => { try { return typeof RIFT_BY_ID !== 'undefined' ? RIFT_BY_ID.threshold : null; } catch (e) { return null; } };
  function hookRift() { try { const Rf = RF(); if (!Rf || Rf.__cathbES || !Rf.stages) return !!(Rf && Rf.__cathbES); Rf.__cathbES = 1; const es0 = Rf.everyStage;
    Rf.everyStage = function (X, self2, H) { const a = (typeof es0 === 'function' ? es0.apply(this, arguments) : null) || {}; let L = null; try { L = fxLayer(X); } catch (e) { L = null; } if (!L) return a;
      return Object.assign({}, a, { update(dt) { if (a.update) a.update(dt); L.update(dt); }, drawGround(c) { L.pre(); if (a.drawGround) a.drawGround(c); L.drawGround(c); }, drawOver(c) { if (a.drawOver) a.drawOver(c); L.drawOver(c); } }); };
    const p0 = Rf.preload; Rf.preload = function (Pp) { let a = null; if (typeof p0 === 'function') { try { a = p0.apply(this, arguments); } catch (e) { a = null; } } let b = []; try { b = preload(Pp); } catch (e) { b = []; } return (Array.isArray(a) ? a : []).concat(b); };
    return true; } catch (e) { return false; } }

  /* ======================= warming on the loading screen, and letting go ======================= */
  const KEEP = { has: t => isMine(t) };   /* (v485 YM: the five and every variant type of theirs) */
  /* the adds a boss fight brings */
  const BOSS_BROOD = { irix: ['paradoxmite'], ulthess: [], orryg: ['worldleech', 'paradoxmite'] };
  function preload(Pp) {
    try { CUR_BIO = Pp && Pp.F && Pp.F.biome || null; ACTT = -1e9; } catch (e) { CUR_BIO = null; } SP_C.clear();
    if (!DA) return []; wrapAll(); wrapSprite();
    if (!active()) return [];
    /* (v485 YM: a picture is wanted by type, size AND colour, so a dungeon warms only its own colourway: the variant type or colour the
       tables give for the stage's element, never the originals beside it) */
    const want = new Map(), add = (t, rpx, col) => { const sp = spOf(t); if (!sp || !DEF[sp] || !(rpx > 0) || typeof MON === 'undefined') return; if (col == null) col = MON[t] ? MON[t].color : MON[sp] ? MON[sp].color : null; const key = t + '|' + Math.max(4, Math.round(rpx)) + '|' + col; if (!want.has(key)) want.set(key, [t, rpx, col]); };
    for (const m of (Pp.mons || []).concat(Pp.reserve || [])) if (m && !m.dead && !m.boss && !m.fiend && isMine(m.type)) add(m.type, m.r * Pp.T * Pp.k, m.color);
    const S = Pp.S, mp = t => (typeof Pp.monPx === 'function' ? Pp.monPx(t) || (spOf(t) !== t ? Pp.monPx(spOf(t)) : 0) : 0), elS = elOfBio(CUR_BIO);
    /* (the sections' packs are made as the section runs: every species the land's sections use is warmed; a dungeon's in its colourway) */
    if (S && S.kind !== 'boss') for (const t0 of (S.brood || TYPES)) { const sp = spOf(t0); if (!sp) continue; if (elS && sp === t0) { const [vt, vc] = variantFor(sp, elS); add(vt, mp(vt), vc); } else add(t0, mp(t0)); }
    const fid = Pp.F && Pp.F.fiend && Pp.F.fiend.id; if (fid && BOSS_BROOD[fid]) for (const t of BOSS_BROOD[fid]) add(t, mp(t));
    const jobs = [];
    jobs.push(() => { for (const sp of new Set([...want.values()].map(w => spOf(w[0])))) DEF[sp].G.on(); });
    for (const [t, rpx, col] of want.values()) { const D = DEF[spOf(t)], nf = D.nf || 4; for (const md of D.modes) { const k = fewOf(D, md) || (md === 'die' ? 4 : nf); jobs.push(() => { for (let f = 0; f < k; f++) DunArt.monSprite(t, rpx, md === 'die' ? (Math.floor(f * nf / 4) + 0.5) / nf : (f * Math.floor(nf / k) + 0.5) / nf, col, md, false); }); } }
    /* (the marks' GPU kinds compiled with the rest: one quad of each, drawn off screen) */
    jobs.push(() => { const F = FGX(); if (!F || typeof document === 'undefined') return; const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'); let Q = null; try { Q = F.begin(x, null); } catch (e) { Q = null; } if (!Q) return; for (let k = 1035; k <= 1041; k++) Q.quad(k, 32, 32, 20, 0, 0, 20, MINT, 0.6, 0.5, 1, 2); try { F.flush(x); } catch (e) { /* */ } });
    return jobs;
  }
  if (!hookRift() && typeof setTimeout === 'function') setTimeout(() => { hookRift(); }, 0);
  /* (pictures held: each canvas counted once, though a still pose's frames share it) */
  function mem() { const MC = DA && DunArt.monCache, by = {}, seen = new Set(); let px = 0, n = 0; if (MC) for (const [k, s] of MC) { const t = k.slice(0, k.indexOf('|')); if (!KEEP.has(t) || !s || !s.cv || seen.has(s.cv)) continue; seen.add(s.cv); const p = s.cv.width * s.cv.height; px += p; n++; by[t] = (by[t] || 0) + p; }
    const MB = {}; for (const t in by) MB[t] = +(by[t] * 4 / 1048576).toFixed(2); return { n, px, MB: +(px * 4 / 1048576).toFixed(2), by: MB, darks: DARKS.size }; }
  /* (a cap on the pictures held, as the other broods': past it the least recently used of ours are let go. Checked once a second) */
  const CAP_PX = () => (lowFx() ? 2.6e6 : 5.6e6);
  let TRIM_T = -1e9, TRIMMED = 0;
  function trim() { const t = nowMs(); if (t - TRIM_T < 1000) return; TRIM_T = t; const MC = DA && DunArt.monCache; if (!MC) return; let px = 0; const mine = [], seen = new Set();
    for (const [k, s] of MC) { const ty = k.slice(0, k.indexOf('|')); if (!KEEP.has(ty) || !s || !s.cv) continue; if (!seen.has(s.cv)) { seen.add(s.cv); px += s.cv.width * s.cv.height; } mine.push(k); }
    const cap = CAP_PX(); if (px <= cap) return; for (const k of mine) { if (px <= cap * 0.75) break; const s = MC.get(k); MC.delete(k); let shared = false; for (const s2 of MC.values()) if (s2 && s && s2.cv === s.cv) { shared = true; break; } if (s && s.cv && !shared) { px -= s.cv.width * s.cv.height; const d = DARKS.get(s.cv); if (d) { d.width = d.height = 1; DARKS.delete(s.cv); } s.cv.width = 1; s.cv.height = 1; } TRIMMED++; } }
  function gpuBuffers() { let n = 0; for (const G of MODELS) if (G.MESH) for (const k in G.MESH) if (G.MESH[k] && G.MESH[k].gl) n++; return n; }
  let REL_N = 0;
  function release() { const MC = DA && DunArt.monCache; if (MC) for (const k of [...MC.keys()]) { const t = k.slice(0, k.indexOf('|')); if (!KEEP.has(t)) continue; const s = MC.get(k); MC.delete(k); if (s && s.cv && s.cv.width > 1) { s.cv.width = 1; s.cv.height = 1; } }
    for (const d of DARKS.values()) { d.width = d.height = 1; } DARKS.clear();
    for (const G of MODELS) if (G.MESH && typeof GLM !== 'undefined' && GLM.free) for (const k in G.MESH) if (G.MESH[k]) GLM.free(G.MESH[k]);
    PROV.length = 0; if (PRAF && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(PRAF); PRAF = 0; CUR_BIO = null; ACT = null; ACTT = -1e9; REL_N++;
    LAY.g = null; LAY.X = null; LAY.C = null; LAY.live = false; LAY.L = null; LAY.foldT = null; LAY.overT = null; LAY.bursts.length = 0; LAY.alive.clear(); LAY.corpses.length = 0; LAY.sh = new Map(); }
  try { if (typeof BEL !== 'undefined' && BEL && Array.isArray(BEL.onRelease)) BEL.onRelease.push(release); } catch (e) { /* (no rift hook) */ }
  try { const GD = typeof GAMES !== 'undefined' && GAMES.dungeon; if (GD && GD.create && !GD.__cathbRel) { const c0 = GD.create; GD.__cathbRel = 1; GD.create = function () { const api = c0.apply(this, arguments); if (api && typeof api.destroy === 'function') { const d0 = api.destroy; api.destroy = function () { try { release(); } catch (e) { /* (nothing held) */ } return d0.apply(this, arguments); }; } return api; }; } } catch (e) { /* (no dungeon) */ }
  return { DEF, TYPES, LIGHT, PAL, PAL_EL, LIGHT_EL, EL_NAME, spOf, elOf, elOfBio, variantFor, variantTypes, bake, preload, release, mem, active, fxOn, anchor, hook: hookRift, get why() { let ok = null; try { ok = typeof GLM !== 'undefined' && GLM.ok(); } catch (e) { ok = false; } return { nogl: NOGL, fails: FAILS, glmOk: ok, glm: typeof GLM !== 'undefined' ? GLM.stats : null, bio: bio(), hooked: HOOKED }; }, get gpuBuffers() { return gpuBuffers(); },
    get stats() { return Object.assign({ prov: PROV.length, models: MODELS.map(G => ({ name: G.name, tris: G.tris, meshMs: +G.meshMs.toFixed(1), passMs: +G.ms.toFixed(2), n: G.n })), released: REL_N, trimmed: TRIMMED, bio: bio(), bursts: LAY.bursts.length, corpses: LAY.corpses.length, shields: LAY.sh ? LAY.sh.size : 0, hooked: HOOKED, wrapped: Object.keys(ORIG) }, ST); },
    get bio() { return bio(); }, set bio(v) { CUR_BIO = v; ACTT = -1e9; }, env: () => ({ DunArt: DA, MON: typeof MON !== 'undefined' ? MON : null, BIOMES: typeof BIOMES !== 'undefined' ? BIOMES : null, GLM: typeof GLM !== 'undefined' ? GLM : null, CATH: CA() }) };
})();
if (typeof window !== 'undefined') window.CATH_BROOD = CATH_BROOD;
