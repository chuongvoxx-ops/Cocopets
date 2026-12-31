/* ---------- (v476 HM) MOON_BROOD: Rift 08's brood in three dimensions, its attacks on the GPU, its mini bosses as giant evil Cocopets ----------
   The user (2026-12-03): "Rebuild Rift 8: The Hollow Moon using the SAME GPU rendering methods and architecture you used to recreate
   Rifts 6 and 7 ... NORMAL MONSTERS MUST BE LIGHTWEIGHT: remake every monster visually while preserving its identity and behaviour ...
   Each monster still needs a distinct silhouette, recognizable movement and a readable attack animation."

   THE BROOD (20zi, the castle's guard 20zi2, the challenge stages' foes 20zh; the bosses' fights (20zk/20zl/20zm) bring the same kinds,
   and the Moon Titan's brood, 20zk's 'moonbun'). Each is its 2D drawing made a model: the same creature, silhouette, colours and
   signature parts. The mooncalf: a squat pale lilac-grey toad of moon stone, eyeless, warty and pocked with little craters, a wide dark
   seam of a mouth and a fan of five pink feelers on its snout, heavy haunches; it crouches low before the leap ('block'), and in the air
   ('dash') it stretches, hind legs trailing, feelers streaming. The crater wisp: a lantern jelly of moonlight, a scalloped bell with
   canals running from its crown, a ring of light round it, a bright heart hanging under it and four ribbons waving below; as it pulls
   ('block') the bell swells, the ring and heart blaze white and the ribbons flare. The dust wraith: a hunched hooded wraith of grey moon
   dust, its ragged hem trailing into the ground, two pale pin-light eyes in a dark hood, two thin arms reaching; burrowed ('dash') only a
   heaving mound of dust and grit. The tideling: a teal crab-fish, a banded wet shell, a forked pale fish tail, six scuttling legs, two
   claws, two eyes on stalks; lobbing ('block') its claws rise and a bubble of tide swells at its mouth. The eclipse moth: a moth of the
   black sun flying upright toward you, black-indigo velvet wings each bearing a pale gold ring round a black disc (an eclipse), a furred
   body, gold eyes, feathered antennae; diving ('block', 'dash') its wings fold back like a dart. The gravity geode: a pitted basalt
   geode split open on a dark violet hollow full of violet and lilac crystals, three pebbles caught circling in its pull. The marble
   sentry: a castle guard of polished white marble, a robe hemmed and striped in gold with a gold star on its breast, a marble face with
   two moonstone eyes under an onion-dome helmet with a gold finial, a crescent glaive of moon steel on a gold haft: held upright, raised
   back overhead in the wind-up ('block'), swept low and forward ('dash'). The seal crystal: a tall moonstone crystal rising from a heap of
   bleached regolith, two small ones at its feet, a crescent glyph glowing in its face and a silver ring of runes turning round it. The
   umbral shade: a sphere of black velvet ringed by a thin gold corona (an eclipse), two hollow gold eyes, four wisps of shadow trailing
   under it; drinking ('block') its corona flares and a drop of gold light hangs at its mouth. The moonling (the Moon Titan's brood, 20zk
   'moonbun', renamed by the bosses' worker): a hopping lump of moon rock with a glowing crescent slit for an eye and a moonstone shard on
   its back, stubby stone feet; mid-hop ('dash') it stretches.
   GLM models (rigid parts built once, all opaque, materials 1050..1061 in the HM-MOON-MAT block of 20k5uz (sub-ids .1-.4 only); a few
   hundred to ~2.5k triangles each), never drawn live: every frame the game needs is rendered ONCE into the monster sprite cache the 2D
   art already uses (DunArt.monSprite: type x size x frame x mode, an LRU of small canvases), as Rifts 05, 06 and 07's broods (20s6f,
   20u6f, 20zb5) are. Its painter (MP[type]) is wrapped: where the GPU can be used it renders the model posed for that frame and mode into
   the sprite's canvas (its contact shadow and soft lights laid in 2D once, inside the picture), else it paints the 2D art as before. A
   crowd costs what the 2D crowd cost: one drawImage a monster a frame, no GL per monster per frame (Ylth-Mora's tide of 50 included).
   Models with a front (mooncalf, tideling, marble sentry, moonling) are baked facing each way ('<' in the mode, DunArt.FACED); the
   others are baked once and mirrored. Frames are rendered on the loading screen (Rf.preload); anything first seen in play within a
   budget (two pictures or 4 ms in any 14 ms), the rest painted in 2D for a moment and rendered again later. Pictures and meshes' GPU
   buffers are let go when a stage closes. Only in Rift 08's lands (the Mare of Ash, the Hollow Shafts, the Moon Castle: their boss
   arenas and challenge stages too).
   THEIR ATTACKS: the brood's and the minis' tells (rings, lanes, cones), the shots (Gravity's rings of moonlight orbs: painted in the
   engine's own GPU pass, b.paint), the tidelings' lobbed bubbles (a glassy bubble arcing from the tideling onto its circle while the
   tell fills), the tide left behind (the 'stall' water: a silver-teal pool; 20b leaves a 'stall' zone with a `drawn` hook to its
   maker), the moths' dive streaks, the dust wraiths' furrows racing under the ground, the strikes' bursts (a shock of moon dust where a
   mooncalf lands or a wraith erupts, a flare of moonlight where a crater wisp's pull ends, a splash where a bubble bursts, a crescent
   swept across a marble sentry's arc) and a gravity geode's implosion (a ring of light collapsing from its pull's reach into its heart,
   then a flash) are painted on the GPU (FGFX kinds 720..726, HM-FX in 20k6h: laid over (the floors are pale regolith, dark moonstone and
   white marble), feathered, glow only; the tells in the land's own colours: deep indigo, moonstone, tide teal and black-sun gold on the
   pale lands, pale moonlight on the dark; no red circles). A ring tell shows what is coming: a mooncalf's landing circle has the
   leaper's shadow growing in it, a crater wisp's pull streaks spiralling in, a tideling's circle ripples, a wraith's eruption cracks of
   light spreading. Their numbers and timings are untouched: the AI is wrapped only to tag what it makes. Where FGFX is not usable the
   engine draws them in 2D as before.
   THE MINI BOSSES (Crater, Gravity, Undertow): giant evil Cocopets like every other rift's (EVIL_MINI, 20zz9: PetGL, its poses baked,
   v471), themed for the Moon by MINI_LOOK: Crater a moon-grey stone coat with ram horns and a crystal tail; Gravity an indigo starry coat
   with moonstone crystal horns and wings; Undertow a tide-teal scaled coat with a fish tail and fin ears; armoured, their own moves,
   health and blows kept (EVIL_MINI.arm with keep). Before, they were random Rift-touched pets.
   Without WebGL, on a software rasteriser (unless window.__MOON_GL = 1, tests), with window.__MOON_GL = 0 or after three failures in
   20 s, the 2D art is drawn exactly as before. window.__MOON_GLHQ = 1: full resolution on a software rasteriser (tests);
   window.__MOON_FX = 0: the attacks' GPU layer off; window.__MOON_NOBUDGET = 1: no baking budget in play (tests). */
const MOON_BROOD = (() => {
  const TAU = Math.PI * 2, GY = 0.72, ZK = 0.695, CW = [0, 0.6945, 0.7195], nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], vmul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], vlen = a => Math.sqrt(vdot(a, a)), vnrm = a => { const l = vlen(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const M3 = (x, y, z) => ({ x, y, z }), mv = (M, v) => [M.x[0] * v[0] + M.y[0] * v[1] + M.z[0] * v[2], M.x[1] * v[0] + M.y[1] * v[1] + M.z[1] * v[2], M.x[2] * v[0] + M.y[2] * v[1] + M.z[2] * v[2]], mm = (A, B) => M3(mv(A, B.x), mv(A, B.y), mv(A, B.z));
  const rotX = a => { const c = Math.cos(a), s = Math.sin(a); return M3([1, 0, 0], [0, c, s], [0, -s, c]); }, rotY = a => { const c = Math.cos(a), s = Math.sin(a); return M3([c, 0, -s], [0, 1, 0], [s, 0, c]); }, rotZ = a => { const c = Math.cos(a), s = Math.sin(a); return M3([c, s, 0], [-s, c, 0], [0, 0, 1]); };
  function frameXZ(xd, zh) { const x = vnrm(xd); let y = vcross(zh, x); if (vlen(y) < 1e-6) y = vcross([0, 0, 1], x); if (vlen(y) < 1e-6) y = [0, 1, 0]; y = vnrm(y); return M3(x, y, vcross(x, y)); }
  /* a frame whose z is along v (for a ring round the z axis turned to face a way) */
  function zTo(v) { const z = vnrm(v), h = Math.abs(z[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], x = vnrm(vcross(h, z)); return M3(x, vcross(z, x), z); }
  const win = k => { try { return typeof window !== 'undefined' ? window[k] : undefined; } catch (e) { return undefined; } };
  const lowFx = () => typeof st !== 'undefined' && st && !!st.lowFx;
  const I3 = () => ({ x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] });
  const LANDS = { mare: 1, shafts: 1, innertide: 1 };
  const MN = typeof MOON !== 'undefined' ? MOON : { MOONSTONE: '#A9C8F0', MOON_HI: '#E2EEFF', GOLD: '#E8C46A', GOLD_HI: '#FFF0B8', TIDE_HI: '#7FD8E0', REG_HI: '#E4E6EC', ROSE: '#E890B8' };
  const { MOONSTONE, MOON_HI, GOLD, GOLD_HI, TIDE_HI, ROSE } = MN;
  /* the lights (world: x east, y south toward the viewer, z up): each land's key colour (uAmb) and rim (uRim) */
  const LIGHT = {
    mare: { lk: vnrm([-0.5, 0.42, 0.78]), ls: vnrm([0.3, 0.25, 0.92]), lr: vnrm([0.55, -0.75, 0.38]), key: [1.36, 1.38, 1.48], rim: [0.6, 0.86, 1.5] },
    shafts: { lk: vnrm([-0.45, 0.38, 0.82]), ls: vnrm([0.25, 0.3, 0.92]), lr: vnrm([0.5, -0.8, 0.35]), key: [1.16, 1.24, 1.5], rim: [1.05, 0.78, 1.5] },
    innertide: { lk: vnrm([-0.42, 0.45, 0.8]), ls: vnrm([0.3, 0.25, 0.9]), lr: vnrm([-0.5, -0.75, 0.42]), key: [1.46, 1.43, 1.36], rim: [1.4, 1.14, 0.62] } };
  const OUTC = [0.07, 0.07, 0.11], UPW = [0, 0, 1], GLCAP = 1400, GLI = [], GLJ = [];
  /* the materials (HM-MOON-MAT, 20k5uz) */
  const REGO = 1050, BASALT = 1050.1, PALE = 1050.2, CALF = 1050.3, DUST = 1050.4, LIT = 1051, BELL = 1052, BUBBLE = 1052.1, SHELL = 1053, LEG = 1053.1, FIN = 1053.2,
    WING = 1054, FUZZ = 1054.1, MARBLE = 1055, FACE = 1055.1, DOME = 1055.2, GOLDM = 1056, GOLD_P = 1056.1, XTAL = 1057, XTAL_V = 1057.1, XTAL_L = 1057.2, HOLLOW = 1057.3,
    EYE = 1058, BLACK = 1058.1, UMBRA = 1059, FLESH = 1060, FLESH_T = 1060.1, STEEL = 1061, RUNE = 1061.1;
  /* ---- a model's GL state: meshes built once on first use (lowFx: fewer segments), failures counted ---- */
  let FAILS = 0, FAILT = 0, NOGL = false;
  function failed() { const t = nowMs(); if (t - FAILT > 20000) FAILS = 0; FAILT = t; if (++FAILS >= 3) NOGL = true; }
  function glBase() { if (NOGL || win('__MOON_GL') === 0 || typeof GLM === 'undefined') return false; try { if (!GLM.ok()) return false; if (GLM.soft && win('__MOON_GL') !== 1) return false; } catch (e) { return false; } return true; }
  const MODELS = [];
  function model(name, build) {
    const G = { name, MESH: null, PB: {}, ms: 0, n: 0, meshMs: 0,
      on() { if (!glBase()) return false; if (!G.MESH) { try { const t0 = nowMs(); G.MESH = build(lowFx() ? 0.65 : 1); G.meshMs = nowMs() - t0; } catch (e) { NOGL = true; if (typeof console !== 'undefined') console.warn('MOON_BROOD ' + name + ': meshes', e); return false; } } return true; },
      bounds(part) { let b = G.PB[part]; if (b) return b; const M = G.MESH && G.MESH[part]; if (!M) return [[-1, -1, -1], [1, 1, 1]]; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; const p = M.pos;
        for (let i = 0; i < p.length; i += 3) { if (p[i] < x0) x0 = p[i]; if (p[i] > x1) x1 = p[i]; if (p[i + 1] < y0) y0 = p[i + 1]; if (p[i + 1] > y1) y1 = p[i + 1]; if (p[i + 2] < z0) z0 = p[i + 2]; if (p[i + 2] > z1) z1 = p[i + 2]; }
        return (G.PB[part] = [[x0, y0, z0], [x1, y1, z1]]); },
      get tris() { return G.MESH ? Object.values(G.MESH).reduce((a, m) => a + (m ? m.ntri : 0), 0) : 0; } };
    MODELS.push(G); return G; }
  /* ---- one GPU pass: parts ({ part, R, o, s, sc, al, glow, glow2, spill, kind, fx, wear, outline }) in model units, the view
     V { k (px a unit), Rh (the heading), X0, Y0 (where the model's origin falls) } on c; o: { light, t, outline, res } ---- */
  function glPass(c, V, list, o, G) {
    const k = V.k, PX = [1, 0, 0], PY = [0, GY, -ZK], PD = CW, LT = LIGHT[o.light] || LIGHT.mare;
    let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
    for (const it of list) { if (!G.MESH[it.part]) continue; const [lo, hi] = G.bounds(it.part), sc = it.sc || [1, 1, 1], s = it.s || 1;
      for (let q = 0; q < 8; q++) { const lc = [(q & 1 ? hi[0] : lo[0]) * sc[0] * s, (q & 2 ? hi[1] : lo[1]) * sc[1] * s, (q & 4 ? hi[2] : lo[2]) * sc[2] * s], w = mv(V.Rh, vadd(it.o, mv(it.R, lc))), sx = V.X0 + w[0] * k, sy = V.Y0 + (w[1] * GY - w[2] * ZK) * k;
        if (sx < bx0) bx0 = sx; if (sx > bx1) bx1 = sx; if (sy < by0) by0 = sy; if (sy > by1) by1 = sy; } }
    { const pad = 2 + k * 0.03; bx0 -= pad; by0 -= pad; bx1 += pad; by1 += pad; }
    if (!(bx1 > bx0)) return false;
    const m = c.getTransform ? c.getTransform() : null, soft = GLM.soft && !win('__MOON_GLHQ'), dev = (m ? Math.max(0.25, Math.hypot(m.a, m.b)) : 1) * DRAWK.on(c) * (soft ? 0.5 : 1) * (o.res || 1);
    let W = Math.ceil((bx1 - bx0) * dev), H = Math.ceil((by1 - by0) * dev); const scl = Math.min(1, GLCAP / Math.max(W, H)); W = Math.max(2, Math.ceil(W * scl)); H = Math.max(2, Math.ceil(H * scl));
    const bw = bx1 - bx0, bh = by1 - by0;
    const S = { px: PX, py: PY, pd: PD, cl: [2 * k / bw, 2 * (V.X0 - bx0) / bw - 1, -2 * k / bh, 1 - 2 * (V.Y0 - by0) / bh], v: PD, lk: LT.lk, ls: LT.ls, lr: LT.lr, up: UPW, low: lowFx(), rim: LT.rim, amb: LT.key, t: (o.t || 0) % 600,
      outline: o.outline === 0 ? 0 : Math.max(1, (o.outline || 1.1) * (W / bw)), outlineCol: OUTC, keep: 1 };
    let n = 0; const items = GLJ; items.length = 0;
    for (const it of list) { const mesh = G.MESH[it.part]; if (!mesh) continue; const al = it.al == null ? 1 : it.al; if (!(al > 0.004)) continue; const Rw = mm(V.Rh, it.R), s2 = it.s || 1, sc = it.sc || [1, 1, 1], Tt = mv(V.Rh, it.o);
      const g = GLI[n] || (GLI[n] = { R0: new Float32Array(3), R1: new Float32Array(3), R2: new Float32Array(3), T: new Float32Array(3) }); n++;
      g.mesh = mesh; for (let i = 0; i < 3; i++) { g.R0[i] = Rw.x[i] * s2 * sc[0]; g.R1[i] = Rw.y[i] * s2 * sc[1]; g.R2[i] = Rw.z[i] * s2 * sc[2]; g.T[i] = Tt[i]; }
      g.alpha = al; g.glow = it.glow || 0; g.glow2 = it.glow2 || 0; g.spill = it.spill || 0; g.kind = it.kind || 0; g.wear = it.wear == null ? 0.37 : it.wear; g.fx = it.fx || 0; g.outline = it.outline; g.first = 0; g.cnt = 0; g.d = vdot(Tt, PD); items.push(g); }
    items.sort((p, q) => (p.alpha > 0.995 ? 0 : 1) - (q.alpha > 0.995 ? 0 : 1) || (p.alpha > 0.995 ? 0 : p.d - q.d));
    const t0 = nowMs(), cvs = GLM.render(W, H, S, items); if (!cvs) return false;
    c.drawImage(cvs, 0, 0, W, H, bx0, by0, bw, bh); G.box = [bx0, by0, bx1, by1];
    G.ms = G.ms * 0.9 + (nowMs() - t0) * 0.1; G.n++; return true;
  }
  /* ---- pose helpers (model units: the body radius r is 1; z up, the model's front +x) ---- */
  const P = (part, o, R, ex) => Object.assign({ part, o, R: R || I3() }, ex || {});
  const bone = (part, a, b, ex) => P(part, a, frameXZ(vsub(b, a), [0, 0, 1]), ex);
  const rz = rotZ, ry = rotY, rx = rotX, at3 = (R, p) => mv(R, p);
  const proj = (V, p) => { const w = mv(V.Rh, p); return [V.X0 + w[0] * V.k, V.Y0 + (w[1] * GY - w[2] * ZK) * V.k]; };
  function halos(c, V, list) { if (!list || !list.length || typeof glowSprite !== 'function') return; c.save(); c.globalCompositeOperation = 'lighter';
    for (const [p, r, col, a] of list) { if (!(a > 0.01)) continue; const [x, y] = proj(V, p), R = r * V.k; c.globalAlpha = Math.min(1, a); c.drawImage(glowSprite(col), x - R, y - R, R * 2, R * 2); } c.restore(); }
  let BLOB = null;
  function blob(c, x, y, rx2, ry2, a) { if (!BLOB) { BLOB = document.createElement('canvas'); BLOB.width = BLOB.height = 64; const g = BLOB.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(10,12,26,1)'); gr.addColorStop(0.5, 'rgba(10,12,26,.6)'); gr.addColorStop(1, 'rgba(10,12,26,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
    c.save(); c.globalAlpha = a; c.drawImage(BLOB, x - rx2, y - ry2, rx2 * 2, ry2 * 2); c.restore(); }
  /* a two-point leg: hip to foot with the knee lifted toward `out` (a unit vector), lengths l1, l2 */
  function knee(h, f, l1, l2, out) { const d = vsub(f, h), L = Math.min(l1 + l2 - 1e-3, Math.max(1e-3, vlen(d))), u = vnrm(d), a = (l1 * l1 - l2 * l2 + L * L) / (2 * L), hh = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    let w = vsub(out, vmul(u, vdot(out, u))); w = vlen(w) < 1e-5 ? [0, 0, 1] : vnrm(w); return vadd(vadd(h, vmul(u, a)), vmul(w, hh)); }
  const NS = (n, q) => Math.max(4, Math.round(n * q));
  /* a lump of moon rock: a sphere of radii rr pushed in and out by a few smooth waves (seed sd, depth amp), its normals from the grid;
     flat: its underside cut flat at z (the rock's own units) */
  const lumpK = (sd, amp, x, y, z) => 1 + amp * (0.55 * Math.sin(x * 2.3 + sd) * Math.sin(y * 2.9 + sd * 1.7) + 0.35 * Math.sin(z * 3.7 + x * 1.3 + sd * 2.3) + 0.25 * Math.sin((x + y + z) * 5.1 + sd * 0.7));
  function rock(B, c, rr, m, q, o) { o = o || {}; const sd = o.sd || 1, amp = o.amp == null ? 0.12 : o.amp, fz = o.flat == null ? -2 : o.flat;
    return B.surf((u, v) => { const th = v * Math.PI, ph = u * TAU, x = Math.sin(th) * Math.cos(ph), y = Math.sin(th) * Math.sin(ph), z = Math.cos(th), k = lumpK(sd, amp, x, y, z);
      return [c[0] + rr[0] * x * k, c[1] + rr[1] * y * k, c[2] + rr[2] * Math.max(fz, z * k)]; }, NS(o.nu || 14, q), NS(o.nv || 8, q), typeof m === 'function' ? m : () => m, { flip: true }); }
  /* an arc of tube along points (a glowing glyph, a slit) */
  function arcTube(B, pts, r, m) { for (let i = 1; i < pts.length; i++) B.tube(pts[i - 1], pts[i], r, r, m, { seg: 6, cap0: i === 1 ? 'round' : false, cap1: i === pts.length - 1 ? 'round' : false }); return B; }

  /* ======================= the models ======================= */
  const DEF = {};
  /* ---- the mooncalf: a squat pale moon-stone toad, eyeless, warty and pocked, a dark seam of a mouth, five pink feelers fanned on its
     snout, heavy haunches; 'block' crouched low to leap, 'dash' stretched in the air, hind legs trailing, feelers streaming ---- */
  const CALF_FEEL = [-0.56, -0.28, 0, 0.28, 0.56];
  DEF.mooncalf = { ext: 2.6, nf: 6, faced: true, head: 0.42, modes: ['', 'block', 'dash'], foot: 0.75,
    G: model('mooncalf', q => { const out = {}, Bd = () => GLM.builder(q);
      out.body = (() => { const B = Bd(); rock(B, [0, 0, 0], [0.98, 0.84, 0.6], CALF, q, { sd: 3.1, amp: 0.05, nu: 20, nv: 10 });
        for (const [x, y, z, r] of [[0.15, 0.55, 0.3, 0.13], [-0.35, 0.45, 0.4, 0.12], [-0.1, -0.6, 0.28, 0.12], [0.4, -0.35, 0.4, 0.1], [-0.55, -0.2, 0.42, 0.11], [0.3, 0.1, 0.55, 0.1]]) B.sph([x, y, z], r, CALF, 8);
        B.push([1, 0, 0], [0, 0.86, 0], [0, 0, 1], [0, 0, -0.06]); B.tor([0, 0, 0], 0.99, 0.055, BLACK, { seg: 18, rseg: 4, ph0: -0.95, ph1: 0.95 }); B.pop();
        return B.done(); })();
      out.feel = (() => { const B = Bd(); B.tube([0, 0, 0], [0.4, 0, 0], 0.055, 0.035, FLESH, { seg: 7, cap0: false, cap1: false }); B.sph([0.42, 0, 0], 0.06, FLESH_T, 7); return B.done(); })();
      out.haunch = Bd().ell([0, 0, 0], [0.44, 0.3, 0.34], CALF, { seg: 12, rings: 6 }).done();
      out.hfoot = Bd().ell([0.1, 0, 0], [0.3, 0.16, 0.07], CALF, { seg: 10, rings: 4 }).done();
      out.fleg = Bd().tube([0, 0, 0], [0.42, 0, 0], 0.1, 0.075, CALF, { seg: 8 }).done();
      out.ffoot = Bd().ell([0.06, 0, 0], [0.16, 0.11, 0.05], CALF, { seg: 8, rings: 4 }).done();
      return out; }),
    pose(ph, md) { const crouch = md === 'block' ? 1 : 0, air = md === 'dash' ? 1 : 0, br = Math.sin(ph * TAU) * 0.04, L = [];
      const bz = air ? 0.95 : crouch ? 0.44 : 0.6 + br * 0.5, BR = air ? ry(-0.28) : crouch ? ry(0.08) : I3(), bo = [air ? -0.05 : crouch ? 0.06 : 0, 0, bz], sc = air ? [0.92, 0.9, 1.14] : crouch ? [1.1, 1.08, 0.82] : [1, 1, 1 + br];
      L.push(P('body', bo, BR, { sc, wear: 0.4 }));
      // the feelers: fanned on the snout, waving; swept back taut in the crouch, streaming back in the air
      for (let i = 0; i < 5; i++) { const fa = CALF_FEEL[i], root = vadd(bo, at3(BR, [0.86 * sc[0], fa * 0.42, 0.12 * sc[2]])), w = Math.sin(ph * TAU * 2 + i * 1.3);
        const pitch = air ? 0.55 : crouch ? 0.4 + 0.05 * w : 0.12 + 0.14 * w, yaw = fa * (air ? 0.7 : crouch ? 1.25 : 1.05) + 0.06 * Math.cos(ph * TAU * 2 + i);
        const d = air ? vnrm([0.45, Math.sin(yaw) * 0.8, 0.6]) : [Math.cos(yaw) * Math.cos(pitch), Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch)];
        L.push(P('feel', root, mm(BR, frameXZ(d, [0, 0, 1])), { s: 1 - Math.abs(fa) * 0.25, wear: 0.2 + i * 0.12 })); }
      for (const sy of [1, -1]) {
        const hp = air ? [-0.52, sy * 0.56, 0.62] : crouch ? [-0.42, sy * 0.72, 0.3] : [-0.38, sy * 0.64, 0.36], hs = air ? [1.15, 0.95, 0.85] : crouch ? [1.08, 1.12, 1] : [1, 1, 1];
        L.push(P('haunch', hp, air ? ry(0.5) : I3(), { sc: hs, wear: 0.45 + sy * 0.1 }));
        const fp = air ? [-1.0, sy * 0.6, 0.3] : crouch ? [-0.12, sy * 0.92, 0.04] : [-0.08, sy * 0.84, 0.05]; L.push(P('hfoot', fp, air ? ry(0.7) : rz(-sy * 0.25), { wear: 0.5 }));
        const sh = vadd(bo, at3(BR, [0.48, sy * 0.48, -0.16])), ff = air ? [0.72, sy * 0.55, 0.38] : crouch ? [0.68, sy * 0.78, 0.03] : [0.62, sy * 0.68 + 0.04 * Math.sin(ph * TAU + (sy > 0 ? 0 : Math.PI)), 0.04];
        L.push(bone('fleg', sh, ff, { sc: [vlen(vsub(ff, sh)) / 0.42, 1, 1], wear: 0.45 }), P('ffoot', ff, rz(-sy * 0.3), { wear: 0.5 })); }
      return { parts: L, halos: [[vadd(bo, [0.95, 0, 0.15]), 0.4, ROSE, 0.12 + crouch * 0.1]], shadow: air ? [0.7, 0.24, 0.24] : [1.05, 0.34, 0.3] }; } };

  /* ---- the crater wisp: a lantern jelly of moonlight, a scalloped bell with canals from its crown, a ring of light round it, a bright
     heart hanging under it, four ribbons waving below; 'block' (the pull) the bell swells, ring and heart blazing, the ribbons flared ---- */
  const WISP_YAW = 0.2, WISP_V = (() => { const c = Math.cos(-WISP_YAW), s = Math.sin(-WISP_YAW); return vnrm([c * CW[0] - s * CW[1], s * CW[0] + c * CW[1], CW[2] * 0.7]); })();
  const WISP_RIB = [[0.32, 0.12], [0.1, 0.34], [-0.16, 0.26], [-0.3, -0.06], [-0.06, -0.33], [0.26, -0.22]];
  DEF.craterwisp = { ext: 3.0, nf: 6, faced: false, yaw: WISP_YAW, modes: ['', 'block'], foot: 1.2,
    G: model('craterwisp', q => { const out = {}, Bd = () => GLM.builder(q);
      out.bell = (() => { const B = Bd(); B.surf((u, v) => { const th = v * 1.78, ph = u * TAU, sc = 1 + 0.07 * Math.sin(ph * 8) * Math.pow(v, 4), rr = (0.92 * Math.sin(th) + 0.12 * Math.pow(v, 6)) * sc; return [rr * Math.cos(ph), rr * Math.sin(ph), 0.72 * Math.cos(th)]; }, NS(24, q), NS(8, q), () => BELL, { flip: true });
        return B.done(); })();
      out.ring = Bd().tor([0, 0, 0], 0.36, 0.05, LIT, { seg: 24, rseg: 5 }).done();
      out.heart = Bd().sph([0, 0, 0], 0.12, LIT, 10).done();
      // the ribbons: one mesh a frame (six), each ribbon a strip hanging from under the bell, waving
      for (let f = 0; f < 6; f++) { const B = Bd();
        WISP_RIB.forEach(([x0, y0], i) => { const ph0 = f / 6 * TAU + i * 1.1, len = 1.45 + 0.15 * (i % 3), l0 = Math.hypot(x0, y0) || 1, nx = -y0 / l0, ny = x0 / l0;
          B.surf((u, v) => { const zz = -u * len, sw = Math.sin(ph0 - u * 4.2) * 0.16 * u, sw2 = Math.cos(ph0 * 0.7 - u * 3.1 + i) * 0.1 * u, w = 0.1 * (1 - 0.6 * u); return [x0 * (1 + 0.25 * u) + sw + (v - 0.5) * 2 * w * nx, y0 * (1 + 0.25 * u) + sw2 + (v - 0.5) * 2 * w * ny, zz]; }, NS(8, q), 1, () => BELL); });
        out['rib' + f] = B.done(); }
      return out; }),
    pose(ph, md) { const pull = md === 'block' ? 1 : 0, bob = Math.sin(ph * TAU) * 0.2, c = [0, 0, 2.45 + bob], k = 1 + pull * 0.2 + 0.03 * Math.sin(ph * TAU * 2), f = Math.floor(ph * 6) % 6, L = [];
      L.push(P('bell', c, I3(), { s: k, sc: [1, 1, 1 - pull * 0.08], kind: 0, glow: 0.6 + pull * 1.1 + 0.15 * Math.sin(ph * TAU * 2), wear: 0.3 }));
      // (the ring of light and its white heart on the bell's face, turned to you, as the 2D draws them)
      const face = vadd(c, vmul(WISP_V, 0.86 * k)), RV = zTo(WISP_V);
      L.push(P('ring', face, RV, { s: k, sc: [1.15, 0.7, 1], kind: pull ? 3 : 0, glow: 0.75 + pull * 1.1, outline: false }));
      L.push(P('heart', vadd(face, vmul(WISP_V, 0.04)), I3(), { s: 1 + pull * 0.35, kind: 3, glow: 1.4 + pull * 1.2, outline: false }));
      L.push(P('rib' + f, vadd(c, [0, 0, -0.05]), I3(), { sc: pull ? [1.5, 1.5, 0.82] : [1, 1, 1], wear: 0.25, kind: 0, glow: 0.7 + pull * 0.6 }));
      return { parts: L, halos: [[c, 1.35 + pull * 0.6, MOONSTONE, 0.3 + pull * 0.3], [vadd(c, vmul(WISP_V, 0.9)), 0.32 + pull * 0.25, '#FFFFFF', 0.16 + pull * 0.3]], shadow: [0.6, 0.18, 0.18] }; } };

  /* ---- the dust wraith: a hunched hooded wraith of moon dust, its ragged hem trailing into the ground, two pin-light eyes in a dark
     hood, thin arms reaching; 'dash' (burrowed) a heaving mound of dust and grit ---- */
  const WR_LUMPS = [[-0.62, 0.05, 0.3], [-0.3, -0.18, 0.36], [0, 0.12, 0.42], [0.3, -0.1, 0.36], [0.6, 0.1, 0.3], [0.1, -0.32, 0.26]];
  DEF.dustwraith = { ext: 2.4, nf: 6, faced: false, yaw: Math.PI / 2 - 0.35, modes: ['', 'dash'], foot: 0.8,
    G: model('dustwraith', q => { const out = {}, Bd = () => GLM.builder(q);
      out.body = (() => { const B = Bd(), prof = v => (v < 0.12 ? 0.66 - v * 0.6 : v < 0.62 ? 0.59 - (v - 0.12) * 0.1 + 0.08 * Math.sin((v - 0.12) / 0.5 * Math.PI) : v < 0.86 ? 0.59 - (v - 0.62) * 0.85 : Math.sqrt(Math.max(0, 1 - Math.pow((v - 0.86) / 0.14, 2))) * 0.39);
        B.surf((u, v) => { const ph = u * TAU, hem = v < 0.14 ? (0.14 - v) / 0.14 : 0, rag = 1 + hem * 0.18 * Math.sin(ph * 7 + 1.3) + 0.04 * Math.sin(ph * 3 + v * 9), rr = prof(v) * rag, hunch = 0.3 * v * v, z = 1.85 * v - hem * hem * (0.1 + 0.08 * Math.sin(ph * 5)) - (v > 0.8 ? (v - 0.8) * 0.4 : 0);
          return [hunch + rr * Math.cos(ph) * (v > 0.62 ? 1.05 : 1), rr * Math.sin(ph) * 1.22, Math.max(-0.04, z)]; }, NS(18, q), NS(12, q), () => DUST, { flip: true });
        // the hood's hollow face and its pin-light eyes
        B.ell([0.62, 0, 1.43], [0.1, 0.28, 0.18], BLACK, { seg: 10, rings: 5 }); for (const sy of [1, -1]) B.sph([0.69, sy * 0.11, 1.46], 0.055, LIT, 6);
        return B.done(); })();
      out.arm = (() => { const B = Bd(); B.tube([0, 0, 0], [0.62, 0, 0], 0.1, 0.045, DUST, { seg: 7 }); for (const a of [-0.45, 0, 0.45]) B.spike([0.6, 0, 0], [0.82, Math.sin(a) * 0.12, -0.04 + Math.cos(a) * 0.02], 0.03, DUST, { seg: 4 }); return B.done(); })();
      out.lump = (() => { const B = Bd(); rock(B, [0, 0, 0], [0.32, 0.28, 0.24], DUST, q, { sd: 2.2, amp: 0.2, nu: 10, nv: 6 }); return B.done(); })();
      out.grit = (() => { const B = Bd(); rock(B, [0, 0, 0], [0.09, 0.08, 0.07], REGO, q, { sd: 5.5, amp: 0.25, nu: 6, nv: 4 }); return B.done(); })();
      return out; }),
    pose(ph, md) { const L = [];
      if (md === 'dash') { WR_LUMPS.forEach(([x, y, r], i) => { const hv = Math.abs(Math.sin(ph * TAU * 3 + i * 1.1)); L.push(P('lump', [x, y, 0.08 + hv * 0.18], rz(i * 1.3 + ph * 2), { s: r / 0.32 * (0.85 + 0.25 * hv), wear: 0.3 + i * 0.1 })); });
        for (let i = 0; i < 3; i++) { const a = i * 2.1 + ph * TAU, u = (ph * 3 + i / 3) % 1; L.push(P('grit', [Math.cos(a) * 0.5, Math.sin(a) * 0.3, 0.3 + Math.sin(u * Math.PI) * 0.45], rz(a), { wear: 0.6 })); }
        return { parts: L, halos: [], shadow: [0.85, 0.3, 0.22] }; }
      const sw = Math.sin(ph * TAU) * 0.1, bob = Math.sin(ph * TAU) * 0.04, BR = ry(0.04 * Math.sin(ph * TAU + 1)), bo = [0, 0, bob];
      L.push(P('body', bo, BR, { sc: [1, 1 + 0.02 * Math.sin(ph * TAU * 2), 1], wear: 0.35, kind: 3, glow: 1.4 + 0.3 * Math.sin(ph * TAU * 3) }));
      for (const sy of [1, -1]) { const sh = vadd(bo, at3(BR, [0.2, sy * 0.62, 1.15])), hand = vadd(sh, [0.3 + sw * sy * 0.6, sy * (0.5 + sw * 0.5), -0.38 + sw * sy]); L.push(bone('arm', sh, hand, { sc: [vlen(vsub(hand, sh)) / 0.62, 1, 1], wear: 0.4 + sy * 0.1 })); }
      return { parts: L, halos: [[vadd(bo, [0.72, 0, 1.46]), 0.5, MOON_HI, 0.5], [vadd(bo, [0.3, 0, 1.9]), 0.9, '#B9BCC6', 0.12]], shadow: [0.85, 0.28, 0.26] }; } };

  /* ---- the tideling: a teal crab-fish, a banded wet shell, a forked fish tail, six scuttling legs, two claws, two eyes on stalks;
     'block' (the lob) claws raised and opened, a bubble of tide swelling at its mouth ---- */
  const TIDE_LEGS = [[0.3, 0], [0.0, 0.5], [-0.3, 0]];
  DEF.tideling = { ext: 2.5, nf: 6, faced: true, head: 0.45, modes: ['', 'block'], foot: 0.75,
    G: model('tideling', q => { const out = {}, Bd = () => GLM.builder(q);
      out.shell = (() => { const B = Bd(); B.ell([0, 0, 0], [0.8, 0.64, 0.44], SHELL, { seg: 18, rings: 8, th1: Math.PI * 0.62, cap: true, capM: LEG }); B.ell([0.05, 0, -0.08], [0.72, 0.56, 0.2], LEG, { seg: 14, rings: 4, th0: Math.PI * 0.5 }); return B.done(); })();
      out.tail = Bd().surf((u, v) => { const w = 0.08 + 0.38 * u, notch = u > 0.7 ? (1 - Math.abs(v - 0.5) * 2) * (u - 0.7) * 0.9 : 0; return [-u * 0.62 + notch * 0.5, 0.0 + Math.sin(v * Math.PI) * 0.02, (v - 0.5) * 2 * w]; }, NS(6, q), 4, () => FIN).done();
      out.leg1 = Bd().tube([0, 0, 0], [0.4, 0, 0], 0.05, 0.04, LEG, { seg: 6 }).done();
      out.leg2 = Bd().tube([0, 0, 0], [0.48, 0, 0], 0.04, 0.012, LEG, { seg: 6, cap1: false }).done();
      out.carm = Bd().tube([0, 0, 0], [0.4, 0, 0], 0.07, 0.06, LEG, { seg: 7 }).done();
      out.claw = Bd().ell([0.12, 0, 0], [0.2, 0.13, 0.11], SHELL, { seg: 10, rings: 5 }).done();
      out.jaw = Bd().ell([0.12, 0, 0], [0.16, 0.07, 0.05], LEG, { seg: 8, rings: 4 }).done();
      out.stalk = (() => { const B = Bd(); B.tube([0, 0, 0], [0, 0, 0.36], 0.035, 0.03, LEG, { seg: 6 }); return B.done(); })();
      out.eye = Bd().sph([0, 0, 0], 1, EYE, 12).done();
      out.bubble = Bd().sph([0, 0, 0], 1, BUBBLE, 14).done();
      return out; }),
    pose(ph, md) { const spit = md === 'block' ? 1 : 0, run = Math.sin(ph * TAU * 2), L = [], bo = [0, 0, 0.58 + Math.abs(Math.cos(ph * TAU * 2)) * 0.03], BR = ry(-spit * 0.1);
      L.push(P('shell', bo, BR, { wear: 0.35 }), P('tail', vadd(bo, at3(BR, [-0.68, 0, 0.05])), mm(BR, rz(Math.sin(ph * TAU) * 0.35)), { wear: 0.5 }));
      for (let i = 0; i < 3; i++) for (const sy of [1, -1]) { const [lx, off] = TIDE_LEGS[i], u = (ph * 2 + off + (sy > 0 ? 0 : 0.5)) * TAU, hip = vadd(bo, [lx, sy * 0.48, -0.12]), foot = [lx * 1.3 + Math.sin(u) * 0.12, sy * (0.95 + i * 0.04), Math.max(0, Math.cos(u)) * 0.07], kn = knee(hip, foot, 0.4, 0.48, vnrm([0, sy, 1.4]));
        L.push(bone('leg1', hip, kn, { wear: 0.3 }), bone('leg2', kn, foot, { wear: 0.6 })); }
      for (const sy of [1, -1]) { const sh = vadd(bo, at3(BR, [0.55, sy * 0.36, -0.02])), hand = vadd(bo, at3(BR, spit ? [0.82, sy * 0.52, 0.42] : [0.95, sy * (0.5 + 0.03 * run), 0.05])), dir = spit ? vnrm([0.6, sy * 0.3, 0.75]) : vnrm([1, sy * 0.25, 0.05]);
        L.push(bone('carm', sh, hand, { sc: [vlen(vsub(hand, sh)) / 0.4, 1, 1], wear: 0.4 }));
        const CR = frameXZ(dir, [0, 0, 1]), op = spit ? 0.55 : 0.12 + 0.08 * Math.sin(ph * TAU * 2 + sy); L.push(P('claw', hand, mm(CR, ry(0.1)), { wear: 0.5 }), P('jaw', vadd(hand, at3(CR, [0.02, 0, 0.08])), mm(CR, ry(-op)), { wear: 0.6 })); }
      for (const sy of [1, -1]) { const base = vadd(bo, at3(BR, [0.35, sy * 0.16, 0.3])), top = vadd(base, [0.04, sy * 0.03, 0.36 + 0.02 * Math.sin(ph * TAU * 2 + sy)]); L.push(P('stalk', base, mm(BR, rx(-sy * 0.08)), { wear: 0.4 }), P('eye', top, frameXZ([1, sy * 0.15, 0.35], [0, 0, 1]), { s: 0.13, kind: 0, wear: 0.2 })); }
      const hz = []; if (spit) { const bp = vadd(bo, at3(BR, [0.88, 0, 0.12])); L.push(P('bubble', bp, I3(), { s: 0.22 + 0.02 * Math.sin(ph * TAU * 3), glow: 0.6, wear: 0.3 })); hz.push([bp, 0.5, TIDE_HI, 0.35]); }
      return { parts: L, halos: hz, shadow: [0.95, 0.32, 0.3] }; } };

  /* ---- the eclipse moth: a moth of the black sun flying upright toward you, black-indigo velvet wings each with a pale gold ring round a
     black disc, a furred body, gold eyes, feathered antennae; 'block' / 'dash' (the dive) its wings folded back like a dart ---- */
  const MOTH_YAW = Math.PI / 2 - 0.1;
  DEF.eclipsemoth = { ext: 2.9, nf: 6, faced: false, yaw: MOTH_YAW, modes: ['', 'block', 'dash'], foot: 1.1,
    G: model('eclipsemoth', q => { const out = {}, Bd = () => GLM.builder(q);
      const wing = sd => Bd().surf((u, v) => { const y = 0.08 + 1.32 * u, top = 0.1 + 0.75 * Math.sin(Math.PI * u * 0.85), bot = -0.2 - 0.45 * Math.sin(Math.PI * u * 0.9), s = Math.sqrt(Math.max(0, 1 - Math.pow(u, 6))), mid = (top + bot) / 2, hh = (top - bot) / 2 * Math.max(0.12, s);
        return [-0.14 * u * u + 0.05 * Math.sin(Math.PI * v), sd * y, mid + hh * (1 - 2 * v)]; }, NS(10, q), NS(4, q), () => WING, { flip: sd < 0 }).done();
      out.wingR = wing(1); out.wingL = wing(-1);
      out.body = (() => { const B = Bd(); B.ell([0, 0, 0], [0.22, 0.2, 0.3], FUZZ, { seg: 12, rings: 6 }); B.ell([-0.02, 0, -0.48], [0.17, 0.15, 0.36], FUZZ, { seg: 10, rings: 6 });
        for (let i = 1; i <= 3; i++) B.tor([-0.02, 0, -0.48 + (i - 2) * 0.2], 0.16 - Math.abs(i - 2) * 0.03, 0.02, WING, { seg: 12, rseg: 3 });
        B.sph([0.06, 0, 0.36], 0.16, FUZZ, 10); for (const sy of [1, -1]) B.sph([0.17, sy * 0.08, 0.4], 0.05, LIT, 6); return B.done(); })();
      out.ant = (() => { const B = Bd(); B.tube([0, 0, 0], [0.22, 0, 0.06], 0.018, 0.014, FUZZ, { seg: 5 }); B.tube([0.22, 0, 0.06], [0.38, 0, 0.0], 0.014, 0.008, FUZZ, { seg: 5 }); for (let i = 1; i <= 4; i++) B.tube([i * 0.08, 0, 0.03], [i * 0.08 - 0.02, 0.05, 0.08], 0.008, 0.004, FUZZ, { seg: 3 }); return B.done(); })();
      return out; }),
    pose(ph, md) { const dive = md === 'block' || md === 'dash' ? 1 : 0, fl = Math.sin(ph * TAU * 2.5) * 0.42, bob = Math.sin(ph * TAU) * 0.14, c = [0, 0, 2.15 + bob], L = [];
      const BR = mm(ry(-0.78 + dive * 0.3), rx(Math.sin(ph * TAU) * 0.04));
      L.push(P('body', c, BR, { kind: 1, glow: 1.2 + dive * 0.6, wear: 0.4 }));
      for (const sd of [1, -1]) { const root = vadd(c, at3(BR, [-0.02, sd * 0.1, 0.06])), WR = dive ? mm(BR, mm(rz(sd * 0.45), rx(sd * -0.85))) : mm(BR, mm(rx(sd * fl), rz(-sd * 0.12 * Math.cos(ph * TAU * 2.5))));
        L.push(P(sd > 0 ? 'wingR' : 'wingL', root, WR, { s: dive ? 0.8 : 1, kind: 1, glow: 0.35 + dive * 0.5, wear: sd > 0 ? 0.3 : 0.65 }));
        L.push(P('ant', vadd(c, at3(BR, [0.12, sd * 0.06, 0.48])), mm(BR, frameXZ([0.15, sd * 0.6, 0.8 - dive * 0.3], [1, 0, 0])), { wear: 0.4 })); }
      return { parts: L, halos: [[vadd(c, at3(BR, [0.2, 0, 0.4])), 0.35, GOLD_HI, 0.4 + dive * 0.25]], shadow: [0.62, 0.2, 0.2] }; } };

  /* ---- the gravity geode: a pitted basalt geode split open on a dark violet hollow full of crystals, three pebbles circling in its pull ---- */
  DEF.gravgeode = { ext: 2.1, nf: 4, faced: false, yaw: 0.3, modes: [''], foot: 0.75,
    G: model('gravgeode', q => { const out = {}, Bd = () => GLM.builder(q);
      out.body = (() => { const B = Bd(); rock(B, [0, 0, 0.6], [0.98, 0.86, 0.66], BASALT, q, { sd: 4.4, amp: 0.13, nu: 18, nv: 9, flat: -0.92 });
        B.ell([0.04, 0, 1.18], [0.62, 0.52, 0.11], HOLLOW, { seg: 16, rings: 4 }); B.tor([0.04, 0, 1.2], 0.6, 0.07, BASALT, { seg: 18, rseg: 4 });
        [[0, 0, 0.95, 0.24, XTAL_L, 0.04], [-0.3, 0.18, 0.62, 0.17, XTAL_V, -0.4], [0.28, -0.2, 0.66, 0.16, XTAL_V, 0.4], [-0.2, -0.28, 0.55, 0.14, XTAL_L, -0.3], [0.3, 0.24, 0.5, 0.13, XTAL_L, 0.5], [0.05, 0.36, 0.45, 0.12, XTAL_V, 0.2], [-0.42, -0.02, 0.48, 0.13, XTAL_L, -0.6]].forEach(([x, y, h, r, m, lean], i) => {
          B.crystal([0.04 + x, y, 1.1], [0.04 + x * 1.5 + lean * 0.25, y * 1.5, 1.1 + h], r, m, { n: 5, seed: i + 1, belly: 0.35 }); });
        return B.done(); })();
      out.pebble = (() => { const B = Bd(); rock(B, [0, 0, 0], [0.14, 0.12, 0.11], BASALT, q, { sd: 7.7, amp: 0.22, nu: 8, nv: 5 }); return B.done(); })();
      return out; }),
    pose(ph) { const k = 0.5 + 0.5 * Math.sin(ph * TAU), L = [P('body', [0, 0, 0], I3(), { wear: 0.4, glow: 0.5 + k * 0.6 })];
      for (let i = 0; i < 3; i++) { const a = ph * TAU / 3 + i * TAU / 3, p = [Math.cos(a) * 1.25, Math.sin(a) * 1.0, 1.0 + Math.sin(a + 0.6) * 0.28]; L.push(P('pebble', p, rz(a * 2 + i), { wear: 0.3 + i * 0.2 })); }
      return { parts: L, halos: [[[0.04, 0, 1.45], 1.1 + k * 0.4, '#B9A6FF', 0.4 + k * 0.25]], shadow: [1.05, 0.34, 0.32] }; } };

  /* ---- the marble sentry: a castle guard of polished white marble (a robe hemmed and striped in gold, a gold star on its breast, a face
     with moonstone eyes under an onion-dome helmet), a crescent glaive of moon steel on a gold haft: upright, raised back overhead
     ('block'), swept low and forward ('dash') ---- */
  DEF.marblesentry = { ext: 3.4, nf: 6, faced: true, head: 0.4, modes: ['', 'block', 'dash'], foot: 0.95,
    G: model('marblesentry', q => { const out = {}, Bd = () => GLM.builder(q);
      out.robe = (() => { const B = Bd(); B.push([0, 0, 1], [1, 0, 0], [0, 1, 0], [0, 0, 0]); B.lathe([[0, 0], [0, 0.7], [0.1, 0.72], [0.55, 0.6], [1.05, 0.5], [1.45, 0.45], [1.66, 0.4], [1.78, 0.22], [1.82, 0]], MARBLE, { seg: 22 }); B.pop();
        B.tor([0, 0, 0.12], 0.7, 0.035, GOLDM, { seg: 22, rseg: 4 }); B.tor([0, 0, 1.68], 0.42, 0.03, GOLDM, { seg: 18, rseg: 4 });
        B.tube([0.705, 0, 0.14], [0.43, 0, 1.62], 0.028, 0.028, GOLDM, { seg: 5 });
        B.push([0, 0, 1], [0, 1, 0], [-1, 0, 0], [0.57, 0, 0.95]); const star = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r = i % 2 ? 0.06 : 0.14; star.push([Math.cos(a) * r, Math.sin(a) * r]); } B.prism(star, -0.02, 0.03, GOLD_P, { b: 0.01 }); B.pop();
        return B.done(); })();
      out.head = (() => { const B = Bd(); B.ell([0, 0, 0], [0.32, 0.31, 0.34], FACE, { seg: 16, rings: 8 }); for (const sy of [1, -1]) B.ell([0.28, sy * 0.12, 0.02], [0.05, 0.085, 0.042], LIT, { seg: 8, rings: 4 }); return B.done(); })();
      out.dome = (() => { const B = Bd(); B.push([0, 0, 1], [1, 0, 0], [0, 1, 0], [0, 0, 0]); B.lathe([[0, 0], [0, 0.36], [0.12, 0.43], [0.3, 0.4], [0.48, 0.26], [0.64, 0.1], [0.74, 0.02], [0.76, 0]], DOME, { seg: 20 }); B.pop();
        B.tor([0, 0, 0.02], 0.36, 0.04, GOLDM, { seg: 18, rseg: 4 }); B.tube([0, 0, 0.7], [0, 0, 0.92], 0.02, 0.012, GOLD_P, { seg: 5 }); B.sph([0, 0, 0.84], 0.05, GOLD_P, 8); return B.done(); })();
      out.arm = Bd().tube([0, 0, 0], [0.5, 0, 0], 0.1, 0.08, MARBLE, { seg: 8 }).done();
      out.hand = Bd().sph([0, 0, 0], 0.09, FACE, 8).done();
      out.glaive = (() => { const B = Bd(); B.tube([-0.75, 0, 0], [1.85, 0, 0], 0.045, 0.042, GOLDM, { seg: 7 }); B.torX([1.82, 0, 0], 0.065, 0.026, GOLD_P, { seg: 10, rseg: 4 }); B.sph([-0.78, 0, 0], 0.06, GOLD_P, 8);
        // the crescent blade: a band round a centre past the haft's end, tapering to both horns (edge = its outer rim)
        for (const yy of [-0.018, 0.018]) B.surf((u, v) => { const a = -1.35 + 2.95 * u, w = 0.24 * Math.pow(Math.sin(Math.PI * u), 0.8) + 0.01, R = 0.56 - v * w; return [1.9 + Math.sin(a) * R, yy * (1 - 0.6 * v), -0.06 + Math.cos(a) * R * -1 + 0.0]; }, NS(14, q), 2, () => STEEL, { e: (u, v) => 1 - v, flip: yy > 0 });
        return B.done(); })();
      return out; }),
    pose(ph, md) { const up = md === 'block' ? 1 : 0, sw = md === 'dash' ? 1 : 0, bob = Math.sin(ph * TAU) * 0.03, L = [];
      const BR = sw ? rz(-0.35) : up ? ry(-0.06) : I3(), bo = [0, 0, bob * 0.5];
      L.push(P('robe', bo, BR, { wear: 0.4 }));
      const hd = vadd(bo, at3(BR, [0.02, 0, 2.08 + bob])), HR = mm(BR, ry(up ? -0.12 : sw ? 0.12 : 0)); L.push(P('head', hd, HR, { kind: 0, glow: 1.2 + (up + sw) * 0.8, wear: 0.3 }), P('dome', vadd(hd, at3(HR, [0, 0, 0.22])), HR, { wear: 0.35 }));
      // the glaive in both hands (the near hand on +y)
      const d = up ? vnrm([-0.45, 0.12, 0.88]) : sw ? vnrm([0.92, -0.35, -0.08]) : vnrm([0.18, 0.05, 1]), hand = vadd(bo, at3(BR, up ? [0.05, 0.42, 2.05] : sw ? [0.6, 0.3, 1.0] : [0.32, 0.6, 1.55])), hand2 = vsub(hand, vmul(d, 0.5));
      const GR = frameXZ(d, up ? [-1, 0, 0] : sw ? [0, 1, 0] : [-1, 0, 0]); L.push(P('glaive', hand, GR, { wear: 0.5, kind: 0, glow: up || sw ? 1 : 0 }));
      for (const [sy, hp] of [[1, hand], [-1, hand2]]) { const sh = vadd(bo, at3(BR, [0.02, sy * 0.44, 1.6])); L.push(bone('arm', sh, hp, { sc: [vlen(vsub(hp, sh)) / 0.5, 1, 1], wear: 0.4 }), P('hand', hp, I3(), { wear: 0.3 })); }
      const tip = vadd(hand, at3(GR, [1.92, 0, -0.06])), hz = [[vadd(hd, at3(HR, [0.3, 0, 0])), 0.3, MOONSTONE, 0.3 + (up + sw) * 0.25]]; if (up || sw) hz.push([tip, 0.75, MOON_HI, 0.45 + sw * 0.2]);
      return { parts: L, halos: hz, shadow: [0.9, 0.3, 0.3] }; } };

  /* ---- the seal crystal: a tall moonstone crystal rising from a heap of bleached regolith, two small ones at its feet, a crescent glyph
     glowing in its face, a silver ring of runes turning round it ---- */
  DEF.moonseal = { ext: 3.4, nf: 4, faced: false, yaw: Math.PI / 2 - 0.3, modes: [''], foot: 0.62,
    G: model('moonseal', q => { const out = {}, Bd = () => GLM.builder(q);
      out.body = (() => { const B = Bd(); rock(B, [0, 0, 0.02], [1.05, 0.95, 0.42], PALE, q, { sd: 6.3, amp: 0.16, nu: 18, nv: 8, flat: -0.2 });
        for (const [x, y, s] of [[0.8, 0.55, 0.22], [-0.85, 0.4, 0.18], [0.3, -0.85, 0.2]]) rock(B, [x, y, s * 0.6], [s, s * 0.9, s * 0.75], PALE, q, { sd: x * 9 + y, amp: 0.2, nu: 8, nv: 5 });
        B.crystal([0, 0, 0.15], [0.03, 0, 3.45], 0.52, XTAL, { n: 6, belly: 0.78, base: 0.92, thin: 0.78, jit: 0.08, rot: 0.26 });
        B.crystal([0.1, 0.62, 0.15], [0.3, 0.95, 1.25], 0.22, XTAL, { n: 5, seed: 3, belly: 0.55 }); B.crystal([-0.1, -0.6, 0.15], [-0.25, -0.85, 1.05], 0.19, XTAL, { n: 5, seed: 5, belly: 0.55 });
        return B.done(); })();
      out.glyph = (() => { const B = Bd(), o = []; for (let i = 0; i <= 9; i++) { const a = 0.75 + i / 9 * (TAU - 1.5); o.push([0, Math.cos(a) * 0.22, Math.sin(a) * 0.22]); }
        arcTube(B, o, 0.035, LIT); return B.done(); })();
      out.ring = Bd().tor([0, 0, 0], 1.22, 0.055, RUNE, { seg: 40, rseg: 5 }).done();
      return out; }),
    pose(ph) { const k = 0.5 + 0.5 * Math.sin(ph * TAU), L = [P('body', [0, 0, 0], I3(), { glow: 0.4 + k * 0.5, wear: 0.35 })];
      L.push(P('glyph', [0.42, 0, 1.75], I3(), { kind: 0, glow: 1.0 + k * 0.8, outline: false }));
      L.push(P('ring', [0, 0, 1.55], mm(rx(0.12), rz(ph * TAU / 16)), { kind: 0, glow: 0.6 + k * 0.6, wear: 0.4 }));
      return { parts: L, halos: [[[0, 0, 1.8], 1.5, MOONSTONE, 0.32 + k * 0.22], [[0.5, 0, 1.75], 0.4, '#FFFFFF', 0.25 + k * 0.3]], shadow: [1.2, 0.38, 0.32] }; } };

  /* ---- the umbral shade: a sphere of black velvet ringed by a thin gold corona (an eclipse), two hollow gold eyes, four wisps of shadow
     trailing under it; 'block' (drinking) its corona flares, a drop of gold light at its mouth ---- */
  const UMB_YAW = Math.PI / 2, UMB_V = (() => { const c = Math.cos(-UMB_YAW), s = Math.sin(-UMB_YAW); return vnrm([c * CW[0] - s * CW[1], s * CW[0] + c * CW[1], CW[2]]); })();
  DEF.umbral = { ext: 2.4, nf: 6, faced: false, yaw: UMB_YAW, modes: ['', 'block'], foot: 0.75,
    G: model('umbral', q => { const out = {}, Bd = () => GLM.builder(q);
      out.orb = Bd().sph([0, 0, 0], 0.58, UMBRA, 16).done();
      out.corona = Bd().tor([0, 0, 0], 0.64, 0.04, LIT, { seg: 30, rseg: 4 }).done();
      out.eyering = Bd().tor([0, 0, 0], 0.1, 0.022, LIT, { seg: 12, rseg: 4 }).done();
      out.drop = Bd().sph([0, 0, 0], 0.09, LIT, 8).done();
      for (let f = 0; f < 6; f++) { const B = Bd();
        for (let i = 0; i < 4; i++) { const ax = (i - 1.5) * 0.22, pts = []; for (let j = 0; j <= 5; j++) { const u = j / 5, w = Math.sin(f / 6 * TAU * 2 + i * 1.3 - u * 3.2) * 0.22 * u; pts.push([w * 0.6, ax * (1 + 0.4 * u) + w, -0.35 - u * 1.3]); }
          for (let j = 1; j < pts.length; j++) B.tube(pts[j - 1], pts[j], 0.085 * (1 - (j - 1) / 5) + 0.018, 0.085 * (1 - j / 5) + 0.018, UMBRA, { seg: 6, cap0: j === 1 ? 'round' : false, cap1: j === pts.length - 1 ? 'round' : false }); }
        out['wisp' + f] = B.done(); }
      return out; }),
    pose(ph, md) { const drink = md === 'block' ? 1 : 0, bob = Math.sin(ph * TAU) * 0.12, c = [0, 0, 2.1 + bob], f = Math.floor(ph * 6) % 6, RV = zTo(UMB_V), L = [];
      L.push(P('wisp' + f, c, I3(), { wear: 0.4, glow: 0.2 }), P('orb', c, I3(), { glow: 0.5 + drink * 0.9, wear: 0.3 }), P('corona', c, RV, { kind: 1, glow: 1.2 + drink * 1.2 + 0.15 * Math.sin(ph * TAU * 3), outline: false }));
      const fw = vmul(UMB_V, 0.56), side = vnrm(vcross([0, 0, 1], UMB_V));
      for (const sy of [1, -1]) L.push(P('eyering', vadd(vadd(c, fw), vadd(vmul(side, sy * 0.21), [0, 0, 0.04])), RV, { kind: 1, glow: 1.4 + drink * 0.6, outline: false }));
      const hz = [[c, 1.25, GOLD, 0.45 + drink * 0.3]]; if (drink) { const dp = vadd(vadd(c, vmul(UMB_V, 0.5)), [0, 0, -0.35 - 0.05 * Math.sin(ph * TAU * 3)]); L.push(P('drop', dp, I3(), { kind: 1, glow: 2, outline: false })); hz.push([dp, 0.35, GOLD_HI, 0.7]); }
      return { parts: L, halos: hz, shadow: [0.62, 0.2, 0.2] }; } };

  /* ---- the moonling (the Moon Titan's brood, 20zk 'moonbun'): a hopping lump of moon rock, a glowing crescent slit for an eye, a
     moonstone shard on its back, stubby stone feet; 'dash' (mid-hop) stretched ---- */
  DEF.moonbun = { ext: 2.6, nf: 4, faced: true, head: 0.45, modes: ['', 'dash'], foot: 0.75,
    G: model('moonling', q => { const out = {}, Bd = () => GLM.builder(q);
      out.body = (() => { const B = Bd(); rock(B, [0, 0, 0], [0.66, 0.58, 0.56], REGO, q, { sd: 8.1, amp: 0.16, nu: 16, nv: 9 });
        B.crystal([-0.3, 0.05, 0.3], [-0.55, 0.1, 0.95], 0.13, XTAL, { n: 5, seed: 2 }); B.crystal([-0.1, -0.2, 0.42], [-0.18, -0.34, 0.82], 0.09, XTAL, { n: 5, seed: 4 });
        const sl = []; for (let i = 0; i <= 7; i++) { const a = -0.9 + i / 7 * 1.8; sl.push([0.66 - Math.abs(Math.sin(a)) * 0.08, Math.sin(a) * 0.3, 0.16 - Math.cos(a) * 0.12]); } arcTube(B, sl, 0.06, LIT);
        return B.done(); })();
      out.foot = (() => { const B = Bd(); rock(B, [0.05, 0, 0.08], [0.2, 0.14, 0.1], BASALT, q, { sd: 3.3, amp: 0.15, nu: 8, nv: 5, flat: -0.6 }); return B.done(); })();
      return out; }),
    pose(ph, md) { const hop = md === 'dash' ? 1 : 0, sq = Math.sin(ph * TAU) * 0.04, L = [], bo = [0, 0, hop ? 0.85 : 0.56 + sq], sc = hop ? [0.9, 0.9, 1.16] : [1 + sq, 1 + sq, 1 - sq];
      L.push(P('body', bo, hop ? ry(-0.18) : I3(), { sc, kind: 0, glow: 1.3 + 0.3 * Math.sin(ph * TAU * 2), wear: 0.4 }));
      for (const sy of [1, -1]) L.push(P('foot', hop ? [-0.15, sy * 0.3, 0.32] : [0.12 + 0.06 * Math.sin(ph * TAU + (sy > 0 ? 0 : Math.PI)), sy * 0.34, 0], hop ? ry(0.5) : I3(), { wear: 0.5 }));
      return { parts: L, halos: [[vadd(bo, [0.62, 0, 0.14]), 0.42, MOON_HI, 0.45]], shadow: hop ? [0.55, 0.2, 0.22] : [0.8, 0.28, 0.3] }; } };
  const TYPES = Object.keys(DEF);

  /* ======================= baking a sprite frame ======================= */
  let CUR_BIO = null, ACT = null, ACTT = -1e9;
  const gameDbg = () => { try { const D = typeof arc !== 'undefined' && arc && arc.game && arc.game._dbg; return D || null; } catch (e) { return null; } };
  const gameBio = () => { const D = gameDbg(); try { return D && D.F ? D.F.biome : null; } catch (e) { return null; } };
  const bio = () => CUR_BIO || gameBio() || 'mare';
  function active() { const t = nowMs(); if (t - ACTT < 250 && ACT != null) return ACT; ACTT = t; const b = CUR_BIO || gameBio(); ACT = (!b || !!LANDS[b]) && glBase(); return ACT; }
  const ST = { baked: 0, ms: 0, prov: 0, over: {}, lazy: 0, fx: { passes: 0, quads: 0, shots: 0, tells: 0, pools: 0, dashes: 0, furrows: 0, bursts: 0, lobs: 0, implodes: 0, ms: 0 }, mini: 0 };
  const BW = { t: -1e9, n: 0, ms: 0 }, PROV = [];
  const playing = () => typeof arc !== 'undefined' && arc && arc.state === 'play';
  function budget() { const t = nowMs(); if (t - BW.t > 14) { BW.t = t; BW.n = 0; BW.ms = 0; flushProv(); } return !playing() || win('__MOON_NOBUDGET') === 1 || (BW.n < 2 && BW.ms < 4); }
  let PRAF = 0;
  function provTick() { if (PRAF || typeof requestAnimationFrame !== 'function') return; const f = () => { PRAF = 0; if (!PROV.length) return; if (nowMs() - BW.t > 14) { BW.t = nowMs(); BW.n = 0; BW.ms = 0; flushProv(); } if (PROV.length) PRAF = requestAnimationFrame(f); }; PRAF = requestAnimationFrame(f); }
  function flushProv() { const MC = DunArt.monCache; for (let i = 0; i < 2 && PROV.length; i++) { const k = PROV.shift(); if (MC) { MC.delete(k); MC.delete(k + '|f'); } } }
  /* (20b's drawMon asks DunArt.FACED whether a type has its own left-facing frames; taken over on first use, its answer kept for every
     type not ours) */
  function ensureFaced() { const f0 = DunArt.FACED; if (f0 && f0.__moon) return; const f = t => { const D = DEF[t]; if (D) return !!(D.faced && active()); return !!(f0 && f0(t)); }; f.__moon = 1; DunArt.FACED = f; }
  /* render type's frame ph in mode md0 ('<' at its end: facing left) into the sprite canvas c (its origin the sprite's centre; r the
     body radius in its pixels). False: not done (the caller paints the 2D art) */
  function bake(c, type, r, ph, o) {
    const D = DEF[type], md0 = (o && o.mode) || '', left = md0.charCodeAt(md0.length - 1) === 60, md1 = left ? md0.slice(0, -1) : md0, md = D && D.modes.includes(md1) ? md1 : '';
    if (!D || !active() || !D.G.on()) return false;
    ensureFaced();
    if (!budget()) { ST.prov++; provTick(); PROV.push(type + '|' + Math.max(4, Math.round(r)) + '|' + Math.floor(((ph % 1) + 1) % 1 * ((DunArt.NF && DunArt.NF[type]) || 4)) + '|' + (o && o.color) + '|' + md0); return false; }
    const t0 = nowMs(); let ok = false;
    try { const Ps = D.pose(ph, md, o), head = D.faced ? (left ? Math.PI - (D.head || 0.4) : (D.head || 0.4)) : (D.yaw || 0), V = { k: r, Rh: rz(head), X0: 0, Y0: D.foot * r }, sh = Ps.shadow;
      if (sh) blob(c, 0, V.Y0, sh[0] * r * 1.05, sh[1] * r * 1.05, sh[2]);
      ok = glPass(c, V, Ps.parts, { light: LANDS[bio()] ? bio() : 'mare', t: ph * 10, res: lowFx() ? 0.8 : 1, outline: 1.5 }, D.G);
      if (ok) { halos(c, V, Ps.halos); const half = c.canvas ? c.canvas.width / 2 : 0, b = D.G.box; if (half && b) { const ov = Math.max(-b[0], b[2], -b[1], b[3]) / half; if (ov > (ST.over[type] || 0)) ST.over[type] = +ov.toFixed(2); } }
    } catch (e) { failed(); if (typeof console !== 'undefined') console.warn('MOON_BROOD bake ' + type, e); ok = false; }
    const dt = nowMs() - t0; BW.n++; BW.ms += dt; ST.ms += dt; if (ok) { ST.baked++; if (playing()) ST.lazy++; }
    return ok;
  }
  /* the painters wrapped; the sprites' room (EXT) and frame counts (NF) the models' own while the GPU is used (the 2D art's otherwise).
     The moonling's painter is made later (20zk, after this file): wrapped when it exists (on the next tick and at every preload) */
  const { MP, EXT, NF } = DunArt, ORIG = {};
  function wrapType(t) { if (ORIG[t]) return true; const p0 = MP[t]; if (typeof p0 !== 'function') return false; const e0 = EXT[t] || 1.6; ORIG[t] = { p0, e0 };
    MP[t] = function (c, r, ph, o) { if (bake(c, t, r, ph, o)) return; const md = (o && o.mode) || '';
      if (md.charCodeAt(md.length - 1) === 60) { c.save(); c.scale(-1, 1); p0(c, r, ph, Object.assign({}, o, { mode: md.slice(0, -1) })); c.restore(); return; }
      return p0(c, r, ph, o); };
    try { Object.defineProperty(EXT, t, { get: () => (active() ? DEF[t].ext : ORIG[t].e0), set: v => { ORIG[t].e0 = v; }, configurable: true, enumerable: true }); } catch (e) { /* (kept as it was) */ }
    const n0 = NF[t] || 4; ORIG[t].n0 = n0; if (DEF[t].nf && DEF[t].nf !== n0) { try { Object.defineProperty(NF, t, { get: () => (active() ? DEF[t].nf : ORIG[t].n0), set: v => { ORIG[t].n0 = v; }, configurable: true, enumerable: true }); } catch (e) { NF[t] = DEF[t].nf; } }
    return true; }
  const lateWrap = () => { for (const t of TYPES) wrapType(t); };
  lateWrap(); if (typeof setTimeout === 'function') setTimeout(lateWrap, 0);
  ensureFaced();

  /* ======================= their attacks on the GPU (FGFX kinds 720..726, laid over) ======================= */
  const FGX = () => { try { const F = self.NIDHOGG_MOVES && self.NIDHOGG_MOVES.FGFX; return F && F.usable() ? F : null; } catch (e) { return null; } };
  const HDM = () => typeof MOON_MONS !== 'undefined' && !!MOON_MONS && MOON_MONS.on();   /* Rift 8 HD: the modelled brood (414b) draws these creatures, their warnings and pools; this layer sleeps meanwhile (never in the Pisces gate) */
  const fxOn = () => !HDM() && win('__MOON_FX') !== 0 && win('__DUN_GL') !== 0 && !!FGX();
  /* each land's colours for them: deep enough to read on pale regolith and white marble, pale enough on the dark moonstone */
  const PAL = { mare: { calf: '#2E2C64', pull: '#2450A8', dust: '#3E3654', tide: '#136A7A', gold: '#8A5E08', blade: '#24489C', violet: '#4E2EA0', orb: '#9CC0F0', bubble: '#5AC8D8', lift: '#FFFFFF' },
    shafts: { calf: '#E6EAF8', pull: '#A9C8F0', dust: '#D2CEE2', tide: '#7FD8E0', gold: '#FFE08A', blade: '#E2EEFF', violet: '#C9B4FF', orb: '#E2EEFF', bubble: '#9FE8F0', lift: '#FFFFFF' },
    innertide: { calf: '#2C2A60', pull: '#22489C', dust: '#4A4260', tide: '#0E6676', gold: '#8C6006', blade: '#1E3E92', violet: '#4A2C9A', orb: '#9CC0F0', bubble: '#5AC8D8', lift: '#FFFFFF' } };
  const pal = () => PAL[bio()] || PAL.mare;
  const hexRGB0 = h => { const s = String(h || '').replace('#', ''); if (s.length < 6) return [255, 255, 255]; return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)]; };
  const KNOWN = { '#D6D2DA': 'calf', '#E4E6EC': 'calf', '#A9C8F0': 'pull', '#B9BCC6': 'dust', '#7FD8E0': 'tide', '#1E3A48': 'tide', '#FFF0B8': 'gold', '#E8C46A': 'gold', '#E2EEFF': 'blade', '#B9A6FF': 'violet', '#FF4D6D': 'violet' };
  function tellKey(c0) { const k = KNOWN[String(c0 || '').toUpperCase()]; if (k) return k; const [r, g, b] = hexRGB0(c0); if (r > 200 && g > 160 && b < 150) return 'gold'; if (g > r + 30 && b > r + 30) return 'tide'; if (b > r + 30) return 'pull'; return 'violet'; }
  const tellCol = c0 => pal()[tellKey(c0)];
  /* a ring tell's look by its maker: 0 a landing (the leaper's shadow growing), 1 a pull, 2 water, 3 an eruption */
  const RING_STY = { mooncalf: 0, craterpet: 0, craterwisp: 1, gravpet: 1, tideling: 2, tidepet: 2, dustwraith: 3 };
  /* what the AI makes, tagged: a shot gets its painter, a tell (and a tide pool) its 'drawn' hook (the engine leaves it to this layer
     while the layer paints), the default red tells made violet for the 2D too (no red circles) */
  const LAY = { g: null, ft: -1e9, zones: null, tells: [], pools: [], bursts: [], dash: new Map(), furrow: new Map(), seen: new WeakSet() };
  const DRAWN = () => !!LAY.g && Math.abs(LAY.ft - LAY.g.t) < 0.3;
  const SHOT = { gravpet: 'orb' };
  function paintShot(Q, X, Y, r, T, b) { const p = pal(); ST.fx.shots++; const sd = (b.hmSd = b.hmSd || Math.random() * 40), a = Math.atan2(b.vy || 0, b.vx || 1), R = r * 3.0, ca = Math.cos(a), sa = Math.sin(a);
    Q.quad(723, X, Y, ca * R, sa * R, -sa * R, ca * R, b.hmk === 'bubble' ? p.bubble : p.orb, 1, b.hmk === 'bubble' ? 1 : 0, sd); return true; }
  function tagPool(q) { if (!q || q.kind !== 'stall' || q.hmPool) return; q.hmPool = 1; q.hmSd = Math.random() * 40; q.drawn = DRAWN; LAY.pools.push(q); }
  function tagZone(z, t, m) { if (!z || LAY.seen.has(z)) return; LAY.seen.add(z);
    if (z.kind === 'stall' && z.own === 'enemy') { tagPool(z); return; }
    if (z.kind === 'warn' && z.own !== 'pet' && !z.drawn) { z.drawn = DRAWN; if (!z.color || z.color === '#FF4D6D') z.color = MOON_HI; z.hmSd = Math.random() * 40; z.hmSty = RING_STY[t] != null ? RING_STY[t] : 0; z.hmBy = t; LAY.tells.push(z);
      // (a tideling's lob: a bubble arcing from it onto the circle while the tell fills)
      if (t === 'tideling' && m) z.hmLob = { x: m.x, y: m.y };
      // (a tell's blow may leave tide behind it: the pools)
      if (typeof z.fn === 'function') { const f0 = z.fn; z.fn = function () { const Z = LAY.zones, n0 = Z ? Z.length : 0; const r = f0.apply(this, arguments); try { if (Z) for (let i = n0; i < Z.length; i++) tagPool(Z[i]); } catch (e) { /* (only the picture) */ } return r; }; } } }
  function tagNew(t, m, X, E, ne, Z, nz) {
    if (E && E.length > ne) for (let i = ne; i < E.length; i++) { const b = E[i]; if (!b || b.paint || b.mine || b.hmk) continue; const k = SHOT[t]; if (!k) continue; b.hmk = k; b.paint = paintShot; }
    if (Z) { LAY.zones = Z; if (Z.length > nz) for (let i = nz; i < Z.length; i++) tagZone(Z[i], t, m); }
  }
  const burst = (x, y, R, mode, col, max) => { if (LAY.bursts.length < 40) LAY.bursts.push({ x, y, R, mode, col, t: 0, max: max || 0.5, sd: Math.random() * 40 }); };
  { const { mon, boss } = DunAI;
    const wrapAI = (tab, t) => { const f0 = tab[t]; if (typeof f0 !== 'function' || f0.__moon) return;
      const w = function (m, A, X) { const E = X && X.eshots, Z = X && X.zones, ne = E ? E.length : 0, nz = Z ? Z.length : 0;
        const r = f0.apply(this, arguments);
        try { tagNew(t, m, X, E, ne, Z, nz); } catch (e) { /* (only the pictures) */ }
        return r; };
      w.__moon = 1; w.toString = () => String(f0); tab[t] = w; };
    for (const t of ['mooncalf', 'craterwisp', 'dustwraith', 'tideling', 'eclipsemoth', 'marblesentry']) wrapAI(mon, t);
    for (const t of ['craterpet', 'gravpet', 'tidepet']) wrapAI(boss, t); }
  // a gravity geode imploding: a ring of light collapsing from its pull's reach into its heart, then a flash (the engine's own crush kept)
  try { const C0 = MON.gravgeode, d0 = C0 && C0.onDeath; if (C0 && d0 && !d0.__moon) { C0.onDeath = function (m) { try { if (fxOn() && m && !(typeof MOON_TRAPS_HD !== 'undefined' && MOON_TRAPS_HD && MOON_TRAPS_HD.on()) /* Rift 8 in HD: 412b's own */) { burst(m.x, m.y, 5, 3, 'violet', 0.85); ST.fx.implodes++; } } catch (e) { /* */ } return d0.apply(this, arguments); }; C0.onDeath.__moon = 1; } } catch (e) { /* (no geode) */ }
  /* the layer: one GPU pass under the monsters (tells, pools, lobs, streaks, furrows, bursts), made only when something shows */
  function fxLayer(X) {
    LAY.g = X.g; LAY.ft = -1e9; LAY.tells.length = 0; LAY.pools.length = 0; LAY.bursts.length = 0; LAY.dash.clear(); LAY.furrow.clear(); LAY.zones = null;
    const live = z => z.life > 0 && (!LAY.zones || LAY.zones.indexOf(z) >= 0);
    return {
      update(dt) { const on = fxOn(); try { trim(); } catch (e) { /* */ }
        if (!LAY.zones && X.zones) LAY.zones = X.zones;
        for (let i = LAY.tells.length - 1; i >= 0; i--) { const z = LAY.tells[i]; if (live(z)) continue; LAY.tells.splice(i, 1);
          // (its strike: the same shape flaring out where it was)
          if (on && LAY.bursts.length < 40) LAY.bursts.push({ strike: z.shape || 'ring', sty: z.hmSty || 0, x: z.x, y: z.y, a: z.a || 0, len: z.len || 0, w: z.w || 0, spread: z.spread || 0, R: z.r || 1, col: TELL_RED /* v621 FH (12b) */, t: 0, max: z.shape === 'cone' ? 0.4 : 0.42, sd: z.hmSd || 0 }); }
        for (let i = LAY.pools.length - 1; i >= 0; i--) if (!live(LAY.pools[i])) LAY.pools.splice(i, 1);
        for (let i = LAY.bursts.length - 1; i >= 0; i--) { const b = LAY.bursts[i]; b.t += dt; if (b.t >= b.max) LAY.bursts.splice(i, 1); }
        // (a moth's dive: where it set off, for its streak; a wraith under the ground: the last stretch of its path, for its furrow)
        for (const m of X.mons) {
          if (m.type === 'eclipsemoth') { const D = LAY.dash.get(m); if (!m.dead && m.dashT > 0) { if (!D) LAY.dash.set(m, { x: m.x, y: m.y, t: 0 }); else D.t = 0; } else if (D) { D.t += dt; if (D.t > 0.25 || m.dead) LAY.dash.delete(m); else { D.ex = D.ex == null ? m.x : D.ex; D.ey = D.ey == null ? m.y : D.ey; } } }
          else if (m.type === 'dustwraith') { let F = LAY.furrow.get(m); if (!m.dead && m.burrowT > 0) { if (!F) LAY.furrow.set(m, F = { pts: [], t: 0, k: 1 }); F.t += dt; F.k = 1; const lp = F.pts[F.pts.length - 1]; if (!lp || Math.hypot(lp.x - m.x, lp.y - m.y) > 0.35) { F.pts.push({ x: m.x, y: m.y }); if (F.pts.length > (lowFx() ? 4 : 9)) F.pts.shift(); } }
            else if (F) { F.k -= dt / 0.4; if (F.k <= 0 || m.dead) LAY.furrow.delete(m); } } } },
      drawGround(c) { if (!fxOn()) return; const g = X.g, tq = nowMs(); LAY.ft = g.t;
        if (!LAY.tells.length && !LAY.pools.length && !LAY.bursts.length && !LAY.dash.size && !LAY.furrow.size) return;
        const F = FGX(); if (!F) return; let Q = null; try { Q = F.begin(c, null); } catch (e) { Q = null; } if (!Q) return;
        const T = X.Tz(), p = pal(), n0 = (Q.nl || 0) + (Q.ns || 0), VW = X.W ? X.W() : 1e5, VH = X.H ? X.H() : 1e5, vis = (x, y, R) => x + R > -40 && x - R < VW + 40 && y + R > -40 && y - R < VH + 40;   /* (off screen: nothing laid) */
        const lane = (ax, ay, a, len, w, col, q0, sd) => { const dx = Math.cos(a), dy = Math.sin(a), L2 = len * T / 2, W2 = Math.max(0.5, w) * T * 0.62; Q.quad(720, ax + dx * L2, ay + dy * L2, dx * L2, dy * L2, -dy * W2, dx * W2, col, TELL_K, q0, sd, len / Math.max(0.3, w)); };
        try {
          let px = 1e9, py = 1e9; for (const z of LAY.pools) { if (Math.abs(z.x - px) + Math.abs(z.y - py) < 0.3) continue; px = z.x; py = z.y; const s = Math.max(0, Math.min(1, z.life / 0.6, (z.max - z.life) / 0.25 + 0.15)), R = z.r * T * 1.12; if (!vis(X.sx(z.x), X.sy(z.y), R)) continue; Q.quad(724, X.sx(z.x), X.sy(z.y), R, 0, 0, R * 0.78, p.tide, 1, s, z.hmSd || 0); ST.fx.pools++; }
          for (const [m, Fw] of LAY.furrow) { const pts = Fw.pts.concat(m.dead ? [] : [{ x: m.x, y: m.y }]), w = T * 0.42; if (!vis(X.sx(m.x), X.sy(m.y), T * 5)) continue;
            for (let i = 1; i < pts.length; i++) { const ax = X.sx(pts[i - 1].x), ay = X.sy(pts[i - 1].y), bx = X.sx(pts[i].x), by = X.sy(pts[i].y), hx = (bx - ax) / 2, hy = (by - ay) / 2, l = Math.hypot(hx, hy); if (l < 1) continue;
              const ex = hx / l * w * 0.5, ey = hy / l * w * 0.5; Q.quad(726, ax + hx, ay + hy, hx + ex, hy + ey, -hy / l * w, hx / l * w, p.dust, 1, 2 + Math.max(0, Fw.k) * (0.4 + 0.6 * i / pts.length), m.x * 3.1 + i); ST.fx.furrows++; } }
          for (const z of LAY.tells) { const u = z.max ? Math.max(0, Math.min(1, 1 - z.life / z.max)) : 0.5, col = TELL_RED /* v621 FH: red, at 0.6 (12b) */, Xs = X.sx(z.x), Ys = X.sy(z.y); if (!vis(Xs, Ys, (z.len || z.r || 1) * T * 1.2 + (z.hmLob ? T * 4 : 0))) continue; ST.fx.tells++;
            if (z.shape === 'line') lane(Xs, Ys, z.a, z.len, z.w, col, u, z.hmSd);
            else if (z.shape === 'cone') { const R = z.len * T * 1.06; Q.quad(722, Xs, Ys, R, 0, 0, R, col, TELL_K, u, z.a, z.spread); }
            else { const R = z.r * T * 1.1; Q.quad(721, Xs, Ys, R, 0, 0, R, col, TELL_K, u, z.hmSd, z.hmSty || 0);
              if (z.hmLob) { const L = z.hmLob, k = Math.min(1, u * 1.05), bx = X.sx(L.x + (z.x - L.x) * k), by = X.sy(L.y + (z.y - L.y) * k) - Math.sin(k * Math.PI) * T * 2.2 - T * 0.4 * (1 - k), rb = T * 0.62, a = Math.atan2(X.sy(z.y) - X.sy(L.y) - Math.cos(k * Math.PI) * T * 2.2 * Math.PI, X.sx(z.x) - X.sx(L.x)), ca = Math.cos(a), sa = Math.sin(a);
                if (k < 0.98) { Q.quad(723, bx, by, ca * rb, sa * rb, -sa * rb, ca * rb, p.bubble, 1, 1, z.hmSd); ST.fx.lobs++; } } } }
          for (const [m, D] of LAY.dash) { const ex = D.ex != null ? D.ex : m.x, ey = D.ey != null ? D.ey : m.y, s = D.ex != null ? Math.max(0, 1 - D.t / 0.25) : 1, dl = Math.hypot(ex - D.x, ey - D.y); if (dl < 0.3) continue;
            const ax = X.sx(D.x), ay = X.sy(D.y) - T * 0.3, bx = X.sx(ex), by = X.sy(ey) - T * 0.3, hx = (bx - ax) / 2, hy = (by - ay) / 2, l = Math.hypot(hx, hy) || 1, w = T * 0.42;
            Q.quad(726, ax + hx, ay + hy, hx, hy, -hy / l * w, hx / l * w, p.gold, 1, 0.85 * s, D.x * 7.3); ST.fx.dashes++; }
          for (const b of LAY.bursts) { const k = Math.min(1, b.t / b.max), Xs = X.sx(b.x), Ys = X.sy(b.y); if (!vis(Xs, Ys, (b.len || b.R || 1) * T * 1.2)) continue; ST.fx.bursts++;
            if (b.strike === 'line') lane(Xs, Ys, b.a, b.len, b.w, b.col, 1 + k, b.sd);
            else if (b.strike === 'cone') { const R = b.len * T * 1.06; Q.quad(722, Xs, Ys, R, 0, 0, R, b.col, TELL_K, 1 + k, b.a, b.spread); }
            else if (b.strike) { const R = b.R * T * 1.1; Q.quad(721, Xs, Ys, R, 0, 0, R, b.col, TELL_K, 1 + k, b.sd, b.sty || 0); }
            else { const R = b.R * T; Q.quad(725, Xs, Ys, R, 0, 0, R * 0.72, p[b.col] || b.col, 1, k, b.sd, b.mode || 0); } }
        } catch (e) { /* (the pass still closes) */ }
        ST.fx.quads += Math.round(((Q.nl || 0) + (Q.ns || 0) - n0) / 6); ST.fx.passes++;
        try { F.flush(c); } catch (e) { /* */ } ST.fx.ms += nowMs() - tq; } };
  }
  try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.moon; if (Rf) { const es0 = Rf.everyStage;
    Rf.everyStage = function (X, self2, H) { const a = (typeof es0 === 'function' ? es0.apply(this, arguments) : null) || {}; let L = null; try { L = fxLayer(X); } catch (e) { L = null; } if (!L) return a;
      return Object.assign({}, a, { update(dt) { if (a.update) a.update(dt); L.update(dt); }, drawGround(c) { if (a.drawGround) a.drawGround(c); L.drawGround(c); }, drawOver(c) { if (a.drawOver) a.drawOver(c); } }); }; } } catch (e) { /* (no rift) */ }

  /* ======================= the mini bosses: giant evil Cocopets, themed for the Moon ======================= *
     (v469/v470/v472/v474's way, 20s7 / 20s6f / 20u6f / 20zb5): riftFight (20m) takes the mini's look from Rf.miniEvil instead of a
     random Rift-touched pet, and its stage arms it as the far gate's guardian (EVIL_MINI.arm, keep: its own moves (20zi), health and
     blows), drawn, woken and felled by EVIL_MINI's layer on the GPU (PetGL, its poses baked: v471). */
  const MINI_LOOK = {
    craterpet: { name: 'Crater the Moon-Grey', short: 'Crater', el: 'crystal', seed: 8123, sub: 'A Rift-touched Cocopet stalks the Mare of Ash', hint: { fur: 'stone', horns: 'ram', tail: 'crystal', armor: true },
      palette: { tint: '#7A7E90', tintK: 0.78, pal: { sec: MOON_HI, cheek: '#4A4E62' }, col: MOON_HI, glow: MOONSTONE, core: '#FFFFFF' } },
    gravpet: { name: 'Gravity the Hollow Pull', short: 'Gravity', el: 'crystal', seed: 8249, sub: 'A Rift-touched Cocopet bends the Hollow Shafts', hint: { fur: 'curly', horns: 'crystal', wings: 'crystal', armor: true },
      palette: { tint: '#2E2A5A', tintK: 0.84, pal: { sec: MOONSTONE, cheek: '#1E1A40' }, col: MOONSTONE, glow: '#7F9FD2', core: '#E2EEFF' } },
    tidepet: { name: 'Undertow the Inner Tide', short: 'Undertow', el: 'water', seed: 8371, sub: 'A Rift-touched Cocopet rises from the castle pools', hint: { fur: 'scaly', tail: 'fish', ears: 'fin', armor: true },
      palette: { tint: '#1E3A48', tintK: 0.8, pal: { sec: TIDE_HI, cheek: '#123040' }, col: TIDE_HI, glow: '#3A9AAA', core: '#E8FBFF' } } };
  const EMI = () => { try { return (typeof self !== 'undefined' && self.EVIL_MINI) || null; } catch (e) { return null; } };
  const SPECS = {};
  function miniSpec(id, B) { if (SPECS[id]) return SPECS[id]; const E = EMI(), L = MINI_LOOK[id]; if (!E || !E.specOf || !L) return null;
    return (SPECS[id] = E.specOf(Object.assign({}, L, { hp: (B && B.hp) || 1, dmg: (B && B.dmg) || 1, r: (B && B.r) || 1.4, spd: (B && B.spd) || 1.8 }))); }
  try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.moon; if (Rf) {
    const me0 = Rf.miniEvil; Rf.miniEvil = id => { if (MINI_LOOK[id]) { try { const E = EMI(), d = miniSpec(id, BOSSES.find(b => b.id === id)); if (E && d) return E.evilOf(d); } catch (e) { /* (a random one) */ } } return me0 ? me0(id) : null; };
    for (const S of Rf.stages) { if (S.kind !== 'fight' || !MINI_LOOK[S.mini] || S.__moonArm) continue; S.__moonArm = 1; const ex0 = S.extra;
      S.extra = (X, self2, H) => { const xm = (ex0 ? ex0(X, self2, H) : null) || {};
        const E = EMI(); if (!E || !E.arm || !E.layer) return xm; if (typeof MOON_GUARDS !== 'undefined' && MOON_GUARDS && MOON_GUARDS.takes(S.mini)) return xm; /* Rift 8 HD: a beast of the moon's own stands there (418) */
        const m = X.mons.find(q => q && q.boss && q.lesser && !q.dead && q.bk && q.bk.id === S.mini && !q.calMini), d = m && miniSpec(S.mini, m.bk); if (!m || !d) return xm;
        let gm = null; try { E.arm(X, m, Object.assign({}, d, { r: m.evK ? m.r / m.evK : m.r }), { keep: true, home: { x: m.x, y: m.y }, sub: d.sub || MINI_LOOK[S.mini].sub, wakeR: 9.5 }); m.bname = d.name; gm = E.layer(X); ST.mini++; } catch (e) { if (typeof console !== 'undefined') console.warn('MOON_BROOD mini', e); return xm; }
        return Object.assign(xm, { update: (u0 => dt => { if (u0) u0(dt); gm.update(dt); })(xm.update), drawGround: (g0 => c => { if (g0) g0(c); gm.drawGround(c); })(xm.drawGround), drawOver: (o0 => c => { if (o0) o0(c); gm.drawOver(c); })(xm.drawOver) }); }; } } } catch (e) { /* (no rift) */ }

  /* ======================= warming on the loading screen, and letting go ======================= */
  const KEEP = new Set(TYPES);
  const BOSS_TYPES = { tsukimochi: ['moonbun'], selenarch: ['craterwisp', 'mooncalf'], ylthmora: ['tideling', 'eclipsemoth'] };
  const LAND_TYPES = { mare: ['mooncalf', 'craterwisp', 'dustwraith', 'gravgeode'], shafts: ['mooncalf', 'craterwisp', 'dustwraith', 'gravgeode', 'moonseal'], innertide: ['tideling', 'eclipsemoth', 'marblesentry', 'umbral', 'craterwisp', 'mooncalf', 'dustwraith', 'gravgeode'] };
  function preload(Pp) {
    try { CUR_BIO = Pp && Pp.F && Pp.F.biome || null; ACTT = -1e9; } catch (e) { CUR_BIO = null; }
    lateWrap();
    if (!active()) return [];
    ensureFaced();
    let HDT = null; try { HDT = HDM() && !(Pp && Pp.F && Pp.F.rift && Pp.F.rift.gate) ? MOON_MONS.TY : null; } catch (e) { /* (all are warmed) */ }   /* Rift 8 HD: (what 414b draws is not warmed here) */
    const want = new Map(), add = (t, rpx, col) => { if (HDT && HDT[t]) return; if (!DEF[t] || !(rpx > 0) || !MON[t]) return; const key = t + '|' + Math.max(4, Math.round(rpx)) + '|' + (col || MON[t].color); if (!want.has(key)) want.set(key, [t, rpx, col || MON[t].color]); };
    for (const m of (Pp.mons || []).concat(Pp.reserve || [])) if (m && !m.dead && !m.boss && !m.fiend && DEF[m.type]) add(m.type, m.r * Pp.T * Pp.k, m.color);
    const S = Pp.S, more = S ? (S.kind === 'boss' ? BOSS_TYPES[S.boss] || [] : LAND_TYPES[CUR_BIO] || []) : [];
    for (const t of more) if (typeof Pp.monPx === 'function') add(t, Pp.monPx(t));
    const jobs = [];
    jobs.push(() => { for (const t of new Set([...want.values()].map(w => w[0]))) DEF[t].G.on(); });
    for (const [t, rpx, col] of want.values()) { const D = DEF[t], nf = D.nf || 4; for (const md of D.modes) for (const lf of D.faced ? [false, true] : [false]) jobs.push(() => { for (let f = 0; f < nf; f++) DunArt.monSprite(t, rpx, (f + 0.5) / nf, col, lf ? md + '<' : md, false); }); }
    // (the attacks' GPU kinds compiled with the rest: one quad of each, drawn off screen)
    jobs.push(() => { const F = FGX(); if (!F || typeof document === 'undefined') return; const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'); let Q = null; try { Q = F.begin(x, null); } catch (e) { Q = null; } if (!Q) return; for (let k = 720; k <= 726; k++) Q.quad(k, 32, 32, 20, 0, 0, 20, '#2450A8', 0.6, 0.5, 1, 2); try { F.flush(x); } catch (e) { /* */ } });
    return jobs;
  }
  try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.moon; if (Rf) { const p0 = Rf.preload; Rf.preload = function (Pp) { let a = null; if (typeof p0 === 'function') { try { a = p0.apply(this, arguments); } catch (e) { a = null; } } let b = []; try { b = preload(Pp); } catch (e) { b = []; } return (Array.isArray(a) ? a : []).concat(b); }; } } catch (e) { /* (no rift) */ }
  function mem() { const MC = DunArt.monCache, by = {}; let px = 0, n = 0; if (MC) for (const [k, s] of MC) { const t = k.slice(0, k.indexOf('|')); if (!KEEP.has(t) || !s || !s.cv) continue; const p = s.cv.width * s.cv.height; px += p; n++; by[t] = (by[t] || 0) + p; }
    const MB = {}; for (const t in by) MB[t] = +(by[t] * 4 / 1048576).toFixed(2); return { n, px, MB: +(px * 4 / 1048576).toFixed(2), by: MB }; }
  /* (a cap on the pictures held, as the other broods': past it the least recently used of ours are let go (rendered again when next
     drawn, within the budget). Checked once a second) */
  const CAP_PX = () => (lowFx() ? 2.6e6 : 4.6e6);
  let TRIM_T = -1e9, TRIMMED = 0;
  function trim() { const t = nowMs(); if (t - TRIM_T < 1000) return; TRIM_T = t; const MC = DunArt.monCache; if (!MC) return; let px = 0; const mine = [];
    for (const [k, s] of MC) { const ty = k.slice(0, k.indexOf('|')); if (!KEEP.has(ty) || !s || !s.cv) continue; px += s.cv.width * s.cv.height; mine.push(k); }
    const cap = CAP_PX(); if (px <= cap) return; for (const k of mine) { if (px <= cap * 0.75) break; const s = MC.get(k); MC.delete(k); if (s && s.cv) { px -= s.cv.width * s.cv.height; s.cv.width = 1; s.cv.height = 1; } TRIMMED++; } }
  function gpuBuffers() { let n = 0; for (const G of MODELS) if (G.MESH) for (const k in G.MESH) if (G.MESH[k] && G.MESH[k].gl) n++; return n; }
  let REL_N = 0;
  function release() { const MC = DunArt.monCache; if (MC) for (const k of [...MC.keys()]) { const t = k.slice(0, k.indexOf('|')); if (!KEEP.has(t)) continue; const s = MC.get(k); MC.delete(k); if (s && s.cv && s.cv.width > 1) { s.cv.width = 1; s.cv.height = 1; } }
    for (const G of MODELS) if (G.MESH && typeof GLM !== 'undefined' && GLM.free) for (const k in G.MESH) if (G.MESH[k]) GLM.free(G.MESH[k]);
    PROV.length = 0; if (PRAF && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(PRAF); PRAF = 0; CUR_BIO = null; ACT = null; ACTT = -1e9; REL_N++;
    LAY.g = null; LAY.tells.length = 0; LAY.pools.length = 0; LAY.bursts.length = 0; LAY.dash.clear(); LAY.furrow.clear(); LAY.zones = null; }
  try { if (typeof BEL !== 'undefined' && BEL && Array.isArray(BEL.onRelease)) BEL.onRelease.push(release); } catch (e) { /* (no rift hook) */ }
  try { const GD = typeof GAMES !== 'undefined' && GAMES.dungeon; if (GD && GD.create && !GD.__moonRel) { const c0 = GD.create; GD.__moonRel = 1; GD.create = function () { const api = c0.apply(this, arguments); if (api && typeof api.destroy === 'function') { const d0 = api.destroy; api.destroy = function () { try { release(); } catch (e) { /* (nothing held) */ } return d0.apply(this, arguments); }; } return api; }; } } catch (e) { /* (no dungeon) */ }
  return { DRAWN /* Rift 8 HD: 414b takes over what this layer has tagged */, DEF, MINI_LOOK, miniSpec, TYPES, LIGHT, PAL, bake, preload, release, mem, active, fxOn, lateWrap, get gpuBuffers() { return gpuBuffers(); },
    get stats() { return Object.assign({ prov: PROV.length, models: MODELS.map(G => ({ name: G.name, tris: G.tris, meshMs: +G.meshMs.toFixed(1), passMs: +G.ms.toFixed(2), n: G.n })), released: REL_N, trimmed: TRIMMED, bio: bio(), tells: LAY.tells.length, pools: LAY.pools.length, bursts: LAY.bursts.length, dashes: LAY.dash.size, furrows: LAY.furrow.size, wrapped: Object.keys(ORIG) }, ST); },
    get bio() { return bio(); }, set bio(v) { CUR_BIO = v; ACTT = -1e9; }, env: () => ({ DunArt, MON, BIOMES }) };
})();
if (typeof window !== 'undefined') window.MOON_BROOD = MOON_BROOD;
