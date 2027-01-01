/* ---------- (v478 BM) BAS_BROOD: Rift 09's brood in three dimensions, its attacks on the GPU, its mini bosses as giant evil Cocopets ----------
   The user (2026-12-04): "Rebuild Rift 9 using the SAME GPU rendering methods and architecture used to recreate Rifts 6 and 7 ... KEEP
   NORMAL MONSTERS LIGHTWEIGHT: remake every monster type while preserving its recognizable identity and behaviour ... Each monster needs a
   distinct silhouette and readable movement, attack, hit and death animations where applicable."

   THE BROOD (20zt2's MON; the stages' and trials' foes in 20zt are the same three kinds; the bosses bring none). Each is its 2D drawing
   made a model, in the Basilica's own stone: pale calcite, black basalt, ochre inlay, red sightless-organism eyes.
   The calcite leech: a pale smooth cone of calcite lying on the floor, its tail on the ground and its wide round mouth raised toward you,
   growth ridges round it, a wet lip, a dark red throat with a coal of light deep in it, three wet red eyes in fleshy lids down its spine.
   Spitting ('block') it rears, the lip gapes, the throat and eyes blaze and a bead of petrifying calcite swells at the mouth. Hit
   ('hit') it flinches, the lip pinches and the three eyes squeeze shut. Dying ('die') the cone cracks along its ridges into four pieces
   that slump apart, eyes shut, the colour drained.
   The witness scarab: a flat black beetle, glossy chitin with calcite dust in its punctures, six working legs, a head with curved
   mandibles, and on its back an upright arched slab of black basalt banded in calcite with one great wet red eye in fleshy lids. The
   slab turns on the beetle's back toward where its gaze looks ('g0'..'g7', the 2D's eight directions): the eye is seen to look along
   the cone; turned away, the slab shows its back, carved with a closed eye. Hit ('h0'..'h7') it ducks and the eye shuts; dying it
   rolls onto its side, legs curling, the slab toppling, the eye dark.
   The broken sentinel: a headless four-legged beast of weathered calcite blocks, an ochre band round its torso, a jagged stump of
   fresh-broken stone where its neck was, and above it a floating red glass orb with a slit pupil, two chips of the lost head circling
   it. Locking ('lock') it crouches, rear raised, the orb drawing back and blazing, its pupil narrowed; charging ('dash') it stretches into
   a gallop, the orb leading. Hit it jolts, the orb flickering; dying its legs buckle, the torso cracks in two and the orb drops dark.
   GLM models (rigid parts built once, all opaque, materials 1140..1144 in the BM-BAS-MAT block of 20k5uz; ~1-2.6k triangles each),
   never drawn live: every frame the game needs is rendered ONCE into the monster sprite cache the 2D art already uses (DunArt.monSprite:
   type x size x frame x mode), as Rifts 06, 07 and 08's broods (20u6f, 20zb5, 20zi5) are. Its painter (MP[type]) is wrapped: where the
   GPU can be used it renders the model posed for that frame and mode into the sprite (its contact shadow and soft lights laid in 2D
   once, inside the picture), else it paints the 2D art exactly as before. A crowd costs what the 2D crowd cost: one drawImage a
   monster a frame, no GL per monster per frame. The leech and the sentinel are baked facing each way ('<'); the scarab once and
   mirrored (its slab's gaze turned so the mirrored picture still looks the way its cone does); the death frames of all three baked once
   and mirrored. Still poses share pictures across a mode's frames (hit: one; the leech's breathing and spitting, lock, the gallop and the scarab's gazes: two), so they cost no more
   memory than that many frames. Frames are rendered on the loading screen
   (Rf.preload); anything first seen in play within a budget (two pictures or 4 ms in any 14 ms), the rest painted in 2D for a moment
   and rendered again later. A cap on the pictures held (least recently used let go). Pictures and meshes' GPU buffers are let go when
   a stage closes.
   HIT AND DEATH: a struck monster shows its hit pose for 0.22 s (picked at draw time from its health falling; an attack pose wins); a
   slain one leaves its death frames on the floor for 0.6 s (four baked frames, then a fade) over a GPU crumble of calcite dust. The
   simulation never sees either (m.mode is only a picture's name; the corpse is a picture).
   THEIR ATTACKS ON THE GPU (FGFX kinds 770..776, BM-FX in 20k6h, laid over, feathered, glow only; no GPU pass of their own: every quad is
   queued into the environment's one ground pass a frame (20zt3 BAS_PROPS.ql, from BAS's droplets hook, which runs inside it), the
   Calcification stone on the pet's feet into its over pass (BAS_PROPS.qo); a pass of this layer's own only where that pass is not running): the petrification droplets (BAS.spit:
   the leeches', the Witness mini's spray: a milky bead of calcite with a red heart and a mist wake, its soft shadow below; a puff at the
   mouth when spat, a splash of white stone where one breaks), the sentinels' lock line (beads of red eye-light running from the orb to
   you that join into one taut thread as the second runs out) and their LOCKED charge lane (a band of amber light filling from the
   sentinel behind a hot front, cracks along it; then a shock racing down it, a dust plume behind the charging beast and a burst where it
   ends), the Basalt mini's falling slabs and heave (the same amber lanes and dust), the Veil mini's flung stone chips (calcite shards
   with a red core). Their numbers, timings and areas are untouched: the AI is wrapped only to tag what it makes; the lanes are drawn
   exactly on the zones' own lines. Where FGFX is not usable the engine and BAS draw them in 2D as before. The gaze cones (scarabs',
   minis', pylons') are the environment layer's (20zt3b, BAS.gl.cone); this file paints BAS.gl.drops and BAS.gl.locks.
   THE MINI BOSSES (Veil, Witness, Basalt): giant evil Cocopets like every other rift's (EVIL_MINI, 20zz9: PetGL, its poses baked, v471),
   themed for the Basilica by MINI_LOOK: Veil a pale calcite stone coat with crystal horns and tail; Witness a glossy black scaled coat
   with devil horns and bat wings; Basalt a black basalt stone coat with ram horns, crystal arms and an ochre glow; armoured, their own
   moves (20zt2's DunAI.boss), health and blows kept (EVIL_MINI.arm with keep; the hit size kept). Before, they were random Rift-touched pets.
   Without WebGL, on a software rasteriser (unless window.__BAS_GL = 1, tests), with window.__BAS_GL = 0 or after three failures in 20 s,
   the 2D art is drawn exactly as before. window.__BAS_GLHQ = 1: full resolution on a software rasteriser (tests); window.__BAS_FX = 0:
   the attacks' GPU layer off; window.__BAS_NOBUDGET = 1: no baking budget in play (tests). */
const BAS_BROOD = (() => {
  const TAU = Math.PI * 2, GY = 0.72, ZK = 0.695, CW = [0, 0.6945, 0.7195], nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], vmul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], vlen = a => Math.sqrt(vdot(a, a)), vnrm = a => { const l = vlen(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], vlerp = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  const M3 = (x, y, z) => ({ x, y, z }), mv = (M, v) => [M.x[0] * v[0] + M.y[0] * v[1] + M.z[0] * v[2], M.x[1] * v[0] + M.y[1] * v[1] + M.z[1] * v[2], M.x[2] * v[0] + M.y[2] * v[1] + M.z[2] * v[2]], mm = (A, B) => M3(mv(A, B.x), mv(A, B.y), mv(A, B.z));
  const rotX = a => { const c = Math.cos(a), s = Math.sin(a); return M3([1, 0, 0], [0, c, s], [0, -s, c]); }, rotY = a => { const c = Math.cos(a), s = Math.sin(a); return M3([c, 0, -s], [0, 1, 0], [s, 0, c]); }, rotZ = a => { const c = Math.cos(a), s = Math.sin(a); return M3([c, s, 0], [-s, c, 0], [0, 0, 1]); };
  function frameXZ(xd, zh) { const x = vnrm(xd); let y = vcross(zh, x); if (vlen(y) < 1e-6) y = vcross([0, 0, 1], x); if (vlen(y) < 1e-6) y = [0, 1, 0]; y = vnrm(y); return M3(x, y, vcross(x, y)); }
  function zTo(v) { const z = vnrm(v), h = Math.abs(z[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], x = vnrm(vcross(h, z)); return M3(x, vcross(z, x), z); }
  const win = k => { try { return typeof window !== 'undefined' ? window[k] : undefined; } catch (e) { return undefined; } };
  const lowFx = () => typeof st !== 'undefined' && st && !!st.lowFx;
  const I3 = () => ({ x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] });
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const LANDS = { cloister: 1, courtyard: 1, sanctuary: 1 };
  const BC = typeof BAS !== 'undefined' ? BAS : { CALCITE: '#D8D1BB', CALCITE_HI: '#F0EBDB', OCHRE_HI: '#C4B38C', RED: '#BF675D', RED_HI: '#E08A7E', BLACK: '#242428', BLACK_HI: '#3A3A42', OCHRE: '#A18E65' };
  const { CALCITE, CALCITE_HI, OCHRE_HI, RED_HI, BLACK, BLACK_HI } = BC;
  /* the lights (world: x east, y south toward the viewer, z up): each land's key colour (uAmb) and rim (uRim): the cloister's pale
     daylight with the ceiling slits' red behind, the courtyard's bright lilac-white with ochre bounce, the sanctuary's dim warmth and red */
  const LIGHT = {
    cloister: { lk: vnrm([-0.5, 0.42, 0.78]), ls: vnrm([0.3, 0.25, 0.92]), lr: vnrm([0.55, -0.75, 0.38]), key: [1.42, 1.36, 1.27], rim: [1.35, 0.52, 0.44] },
    courtyard: { lk: vnrm([-0.45, 0.4, 0.82]), ls: vnrm([0.25, 0.3, 0.92]), lr: vnrm([-0.5, -0.78, 0.38]), key: [1.46, 1.44, 1.52], rim: [1.25, 0.98, 0.58] },
    sanctuary: { lk: vnrm([-0.42, 0.45, 0.8]), ls: vnrm([0.3, 0.25, 0.9]), lr: vnrm([0.5, -0.75, 0.42]), key: [1.18, 1.04, 0.96], rim: [1.55, 0.46, 0.36] } };
  const OUTC = [0.07, 0.06, 0.07], UPW = [0, 0, 1], GLCAP = 1400, GLI = [], GLJ = [];
  /* the materials (BM-BAS-MAT, 20k5uz) */
  const CALC = 1140, STONE = 1140.1, FRACT = 1140.2, BASALT = 1140.3, OCHRE = 1140.4, LIT = 1141, EYE = 1142, LID = 1142.1, ORB = 1142.2, CHIT = 1143, CLEG = 1143.1, GROOVE = 1143.2, THROAT = 1144, DROP = 1144.1;
  /* ---- a model's GL state: meshes built once on first use (lowFx: fewer segments), failures counted ---- */
  let FAILS = 0, FAILT = 0, NOGL = false;
  function failed() { const t = nowMs(); if (t - FAILT > 20000) FAILS = 0; FAILT = t; if (++FAILS >= 3) NOGL = true; }
  function glBase() { if (NOGL || win('__BAS_GL') === 0 || typeof GLM === 'undefined') return false; try { if (!GLM.ok()) return false; if (GLM.soft && win('__BAS_GL') !== 1) return false; } catch (e) { return false; } return true; }
  const MODELS = [];
  function model(name, build) {
    const G = { name, MESH: null, PB: {}, ms: 0, n: 0, meshMs: 0,
      on() { if (!glBase()) return false; if (!G.MESH) { try { const t0 = nowMs(); G.MESH = build(lowFx() ? 0.65 : 1); G.meshMs = nowMs() - t0; } catch (e) { NOGL = true; if (typeof console !== 'undefined') console.warn('BAS_BROOD ' + name + ': meshes', e); return false; } } return true; },
      bounds(part) { let b = G.PB[part]; if (b) return b; const M = G.MESH && G.MESH[part]; if (!M) return [[-1, -1, -1], [1, 1, 1]]; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; const p = M.pos;
        for (let i = 0; i < p.length; i += 3) { if (p[i] < x0) x0 = p[i]; if (p[i] > x1) x1 = p[i]; if (p[i + 1] < y0) y0 = p[i + 1]; if (p[i + 1] > y1) y1 = p[i + 1]; if (p[i + 2] < z0) z0 = p[i + 2]; if (p[i + 2] > z1) z1 = p[i + 2]; }
        return (G.PB[part] = [[x0, y0, z0], [x1, y1, z1]]); },
      get tris() { return G.MESH ? Object.values(G.MESH).reduce((a, m) => a + (m ? m.ntri : 0), 0) : 0; } };
    MODELS.push(G); return G; }
  /* ---- one GPU pass (20zi5's): parts ({ part, R, o, s, sc, al, glow, glow2, kind, fx, wear, outline }) in model units, the view
     V { k (px a unit), Rh (the heading), X0, Y0 (where the model's origin falls) } on c; o: { light, t, outline, res } ---- */
  function glPass(c, V, list, o, G) {
    const k = V.k, PX = [1, 0, 0], PY = [0, GY, -ZK], PD = CW, LT = LIGHT[o.light] || LIGHT.cloister;
    let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
    for (const it of list) { if (!G.MESH[it.part]) continue; const [lo, hi] = G.bounds(it.part), sc = it.sc || [1, 1, 1], s = it.s || 1;
      for (let q = 0; q < 8; q++) { const lc = [(q & 1 ? hi[0] : lo[0]) * sc[0] * s, (q & 2 ? hi[1] : lo[1]) * sc[1] * s, (q & 4 ? hi[2] : lo[2]) * sc[2] * s], w = mv(V.Rh, vadd(it.o, mv(it.R, lc))), sx = V.X0 + w[0] * k, sy = V.Y0 + (w[1] * GY - w[2] * ZK) * k;
        if (sx < bx0) bx0 = sx; if (sx > bx1) bx1 = sx; if (sy < by0) by0 = sy; if (sy > by1) by1 = sy; } }
    { const pad = 2 + k * 0.03; bx0 -= pad; by0 -= pad; bx1 += pad; by1 += pad; }
    if (!(bx1 > bx0)) return false;
    const m = c.getTransform ? c.getTransform() : null, soft = GLM.soft && !win('__BAS_GLHQ'), dev = (m ? Math.max(0.25, Math.hypot(m.a, m.b)) : 1) * DRAWK.on(c) * (soft ? 0.5 : 1) * (o.res || 1);
    let W = Math.ceil((bx1 - bx0) * dev), H = Math.ceil((by1 - by0) * dev); const scl = Math.min(1, GLCAP / Math.max(W, H)); W = Math.max(2, Math.ceil(W * scl)); H = Math.max(2, Math.ceil(H * scl));
    const bw = bx1 - bx0, bh = by1 - by0;
    const S = { px: PX, py: PY, pd: PD, cl: [2 * k / bw, 2 * (V.X0 - bx0) / bw - 1, -2 * k / bh, 1 - 2 * (V.Y0 - by0) / bh], v: PD, lk: LT.lk, ls: LT.ls, lr: LT.lr, up: UPW, low: lowFx(), rim: LT.rim, amb: LT.key, t: (o.t || 0) % 600,
      outline: o.outline === 0 ? 0 : Math.max(1, (o.outline || 1.1) * (W / bw)), outlineCol: OUTC, keep: 1 };
    let n = 0; const items = GLJ; items.length = 0;
    for (const it of list) { const mesh = G.MESH[it.part]; if (!mesh) continue; const al = it.al == null ? 1 : it.al; if (!(al > 0.004)) continue; const Rw = mm(V.Rh, it.R), s2 = it.s || 1, sc = it.sc || [1, 1, 1], Tt = mv(V.Rh, it.o);
      const g = GLI[n] || (GLI[n] = { R0: new Float32Array(3), R1: new Float32Array(3), R2: new Float32Array(3), T: new Float32Array(3) }); n++;
      g.mesh = mesh; for (let i = 0; i < 3; i++) { g.R0[i] = Rw.x[i] * s2 * sc[0]; g.R1[i] = Rw.y[i] * s2 * sc[1]; g.R2[i] = Rw.z[i] * s2 * sc[2]; g.T[i] = Tt[i]; }
      g.alpha = al; g.glow = it.glow || 0; g.glow2 = it.glow2 || 0; g.spill = 0; g.kind = it.kind || 0; g.wear = it.wear == null ? 0.37 : it.wear; g.fx = it.fx || 0; g.outline = it.outline; g.first = 0; g.cnt = 0; g.d = vdot(Tt, PD); items.push(g); }
    items.sort((p, q) => (p.alpha > 0.995 ? 0 : 1) - (q.alpha > 0.995 ? 0 : 1) || (p.alpha > 0.995 ? 0 : p.d - q.d));
    const t0 = nowMs(), cvs = GLM.render(W, H, S, items); if (!cvs) return false;
    c.drawImage(cvs, 0, 0, W, H, bx0, by0, bw, bh); G.box = [bx0, by0, bx1, by1];
    G.ms = G.ms * 0.9 + (nowMs() - t0) * 0.1; G.n++; return true;
  }
  /* ---- pose helpers (model units: the body radius r is 1; z up, the model's front +x) ---- */
  const P = (part, o, R, ex) => Object.assign({ part, o, R: R || I3() }, ex || {});
  const bone = (part, a, b, ex) => P(part, a, frameXZ(vsub(b, a), [0, 0, 1]), ex);
  const rz = rotZ, ry = rotY, rx = rotX, at3 = (R, p) => mv(R, p);
  /* a group's parts moved together: each part's place and turn through the group's (o, R) */
  const grp = (L, go, GR) => { for (const p of L) { p.o = vadd(go, mv(GR, p.o)); p.R = mm(GR, p.R); } return L; };
  const proj = (V, p) => { const w = mv(V.Rh, p); return [V.X0 + w[0] * V.k, V.Y0 + (w[1] * GY - w[2] * ZK) * V.k]; };
  function halos(c, V, list) { if (!list || !list.length || typeof glowSprite !== 'function') return; c.save(); c.globalCompositeOperation = 'lighter';
    for (const [p, r, col, a] of list) { if (!(a > 0.01)) continue; const [x, y] = proj(V, p), R = r * V.k; c.globalAlpha = Math.min(1, a); c.drawImage(glowSprite(col), x - R, y - R, R * 2, R * 2); } c.restore(); }
  let BLOB = null;
  function blob(c, x, y, rx2, ry2, a) { if (!BLOB) { BLOB = document.createElement('canvas'); BLOB.width = BLOB.height = 64; const g = BLOB.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(18,14,16,1)'); gr.addColorStop(0.5, 'rgba(18,14,16,.6)'); gr.addColorStop(1, 'rgba(18,14,16,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
    c.save(); c.globalAlpha = a; c.drawImage(BLOB, x - rx2, y - ry2, rx2 * 2, ry2 * 2); c.restore(); }
  /* a two-point leg: hip to foot with the knee lifted toward `out` (a unit vector), lengths l1, l2 */
  function knee(h, f, l1, l2, out) { const d = vsub(f, h), L = Math.min(l1 + l2 - 1e-3, Math.max(1e-3, vlen(d))), u = vnrm(d), a = (l1 * l1 - l2 * l2 + L * L) / (2 * L), hh = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    let w = vsub(out, vmul(u, vdot(out, u))); w = vlen(w) < 1e-5 ? [0, 0, 1] : vnrm(w); return vadd(vadd(h, vmul(u, a)), vmul(w, hh)); }
  const NS = (n, q) => Math.max(4, Math.round(n * q));
  function arcTube(B, pts, r, m) { for (let i = 1; i < pts.length; i++) B.tube(pts[i - 1], pts[i], r, r, m, { seg: 5, cap0: i === 1 ? 'round' : false, cap1: i === pts.length - 1 ? 'round' : false }); return B; }
  /* a disc filling a ring of points (a fracture face) */
  function fan(B, cen, ring, m) { B.surf((u, v) => vlerp(cen, ring(u), v), ring.n || 12, 1, () => m); return B; }

  /* ======================= the models ======================= */
  const DEF = {};
  /* ---- the calcite leech: a pale cone of calcite on the floor, tail down, its round mouth raised toward you; growth ridges, a wet lip,
     a red throat, three wet red eyes in fleshy lids down its spine. 'block' (spitting) rears and gapes, 'hit' flinches with its eyes shut,
     'die' cracks into four pieces ---- */
  const LT0 = [-1.32, 0, 0.17], LM0 = [0.8, 0, 0.6], LD = vnrm(vsub(LM0, LT0)), LUP = vnrm(vcross(LD, [0, 1, 0]));
  const lc = u => vadd(vlerp(LT0, LM0, u), [0, 0, 0.07 * Math.sin(Math.PI * u)]);
  const lR = u => 0.64 * Math.pow(Math.max(0, 1 - Math.pow(1 - Math.max(u, 0), 2.3)), 0.72) * (1 + 0.05 * Math.sin(u * 27 + 0.9) * Math.min(1, u * 3));
  const lp = (u, ph) => { const c = lc(u), R = lR(u), s = Math.sin(ph), cs = Math.cos(ph); return vadd(c, vadd([0, R * cs * 1.02, 0], vmul(LUP, R * s * (s < 0 ? 0.8 : 0.96)))); };
  const LSEG = [0, 0.3, 0.52, 0.75, 1], LEYE = [0.44, 0.62, 0.8];
  const lcen = i => lc((LSEG[i] + LSEG[i + 1]) / 2);
  const LZ = zTo(LD);
  DEF.calciteleech = { ext: 1.85, nf: 4, faced: true, head: 0.5, modes: ['', 'block', 'hit', 'die'], few: { '': 2, block: 2, hit: 1 }, foot: 0.42,
    G: model('calciteleech', q => { const out = {}, Bd = () => GLM.builder(q);
      for (let i = 0; i < 4; i++) { const B = Bd(), u0 = LSEG[i], u1 = LSEG[i + 1], cen = lcen(i); B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], vmul(cen, -1));
        B.surf((uu, v) => lp(u0 + (u1 - u0) * uu, v * TAU), NS(i === 0 ? 7 : 6, q), NS(16, q), () => CALC, { e: uu => u0 + (u1 - u0) * uu, flip: true });
        // (the fracture faces at its inner ends: hidden while the leech is whole, raw calcite when it breaks)
        const ring = u => { const f = uu => lp(u, uu * TAU); f.n = NS(12, q); return f; };
        if (u0 > 0) fan(B, lc(u0), ring(u0), FRACT); if (u1 < 1) fan(B, lc(u1), ring(u1), FRACT);
        B.pop(); out['seg' + i] = B.done(); }
      out.lip = (() => { const B = Bd(); B.push(LZ.x, LZ.y, LZ.z, [0, 0, 0]); B.tor([0, 0, 0], 0.585, 0.075, CALC, { seg: 22, rseg: 6 }); B.pop(); return B.done(); })();
      out.throat = (() => { const B = Bd(); B.push(LZ.x, LZ.y, LZ.z, [0, 0, 0]); B.surf((u, v) => { const a = u * TAU, rr = 0.56 + (0.1 - 0.56) * Math.pow(v, 0.75), fold = 1 + 0.08 * Math.sin(a * 7) * (1 - v); return [Math.cos(a) * rr * fold, Math.sin(a) * rr * fold, -0.42 * v]; }, NS(18, q), NS(4, q), () => THROAT);
        B.sph([0, 0, -0.38], 0.1, LIT, 8); B.pop(); return B.done(); })();
      out.eye = Bd().sph([0, 0, 0], 1, EYE, 14).done();
      out.lidring = Bd().torX([0.04, 0, 0], 1.0, 0.17, LID, { seg: 14, rseg: 5 }).done();
      out.lidshut = Bd().ell([0.14, 0, 0], [0.92, 1.14, 1.14], LID, { seg: 12, rings: 7 }).done();
      out.drop = Bd().sph([0, 0, 0], 1, DROP, 10).done();
      return out; }),
    pose(ph, md) { const sp = md === 'block' ? 1 : 0, hit = md === 'hit' ? 1 : 0, die = md === 'die', kd = die ? clamp(ph * 1.2, 0, 1) : 0, br = Math.sin(ph * TAU) * 0.025, L = [], hz = [];
      const throb = sp ? 0.6 + 0.4 * Math.sin(ph * TAU) : 0;
      const GR = sp ? ry(-0.13 - 0.04 * throb) : hit ? ry(0.07) : ry(br), go = sp ? [0.04, 0, 0.02] : hit ? [-0.1, 0, -0.02] : [0, 0, 0];
      const shut = hit || die, fade = kd, wB = 0.35;
      // the body: four pieces (whole, they meet seamlessly; dying, they slump apart along the ridges they broke on)
      for (let i = 0; i < 4; i++) { const cen = lcen(i), side = (i % 2 ? 1 : -1);
        if (!die) L.push(P('seg' + i, cen, I3(), { wear: wB + i * 0.07, sc: hit ? [0.97, 1.04, 0.94] : [1, 1, 1] }));
        else { const o = vadd(cen, [(i - 1.5) * 0.16 * kd, side * 0.12 * kd * (i === 3 ? 0.4 : 1), -0.12 * kd * (0.5 + 0.5 * Math.abs(i - 1.5) / 1.5)]); L.push(P('seg' + i, o, mm(rx(side * 0.5 * kd), ry((i - 1.5) * 0.22 * kd)), { wear: wB + i * 0.07, fx: fade * 0.9 })); } }
      // the mouth: a wet lip round a dark red throat, gaping as it spits; dying, the lip falls slack
      const gape = sp ? 1.1 + 0.18 * throb : hit ? 0.84 : 1 + br * 0.5, mo = die ? vadd(LM0, [0.18 * kd, 0.05 * kd, -0.3 * kd]) : LM0, MR = die ? ry(0.7 * kd) : I3();
      L.push(P('lip', mo, MR, { s: gape, wear: 0.5, fx: fade * 0.9 }), P('throat', mo, MR, { s: gape * (sp ? 1.02 : 1), kind: 0, glow: (sp ? 1.6 + 0.8 * throb : 0.55) * (1 - kd), wear: 0.4, fx: fade }));
      // the three eyes in their lids down the spine: open, flaring as it spits; shut when struck or dying
      LEYE.forEach((u, i) => { const seg = u < 0.52 ? 1 : u < 0.75 ? 2 : 3, cen = lcen(seg), c = lc(u), base = vadd(c, vmul(LUP, lR(u) * 0.9 - 0.02)), s = 0.12 + i * 0.016;
        const dir = vnrm(vadd(vmul(LUP, 0.82), [0.3, 0.42, 0])), ER = frameXZ(dir, LD);
        let o = base, R = ER; if (die) { const so = (seg % 2 ? 1 : -1), dO = vsub(base, cen), DR = mm(rx(so * 0.5 * kd), ry((seg - 1.5) * 0.22 * kd)), oc = vadd(cen, [(seg - 1.5) * 0.16 * kd, so * 0.12 * kd * (seg === 3 ? 0.4 : 1), -0.12 * kd * (0.5 + 0.5 * Math.abs(seg - 1.5) / 1.5)]); o = vadd(oc, mv(DR, dO)); R = mm(DR, ER); }
        if (shut) L.push(P('lidshut', o, R, { s, kind: 1, wear: 0.3 + i * 0.2, fx: fade }));
        else { L.push(P('eye', vadd(o, at3(R, [0.18 * s, 0, 0])), R, { s, kind: sp ? 1 : 0, glow: sp ? 1.8 : 0.7, wear: 0.2 + i * 0.2, outline: false }), P('lidring', o, R, { s, wear: 0.3 + i * 0.2 }));
          hz.push([o, 0.22 + sp * 0.12, RED_HI, 0.12 + sp * 0.3]); } });
      // the bead of petrifying calcite swelling at the mouth as it spits
      if (sp) { const gb = 0.1 + 0.08 * (0.5 + 0.5 * Math.sin(ph * TAU)); L.push(P('drop', vadd(LM0, vmul(LD, 0.08 + gb * 0.6)), I3(), { s: gb, glow: 0.6, wear: 0.3 })); }
      grp(L, go, GR); for (const h of hz) h[0] = vadd(go, mv(GR, h[0]));
      hz.push([vadd(go, mv(GR, vadd(LM0, vmul(LD, -0.1)))), 0.6 + sp * 0.35, RED_HI, (sp ? 0.35 + 0.25 * throb : 0.12) * (1 - kd)]);
      return { parts: L, halos: hz, shadow: die ? [1.25, 0.36, 0.3 * (1 - kd * 0.4)] : [1.3, 0.38, 0.32] }; } };

  /* ---- the witness scarab: a flat black beetle (glossy chitin, calcite dust in its punctures, six legs, curved mandibles), an upright
     arched basalt slab on its back with one great wet red eye in fleshy lids, turned toward where its gaze looks ('g0'..'g7'); 'h0'..'h7'
     struck: it ducks and the eye shuts; 'die' it rolls onto its side, the slab toppled, the eye dark ---- */
  const SC_LEGS = [[0.38, 0], [0.04, 0.5], [-0.3, 0]], SC_YAW = 0.32;
  const scArch = (() => { const pts = [], w = 0.31, h0 = 0.76, h1 = 1.12; pts.push([-w, 0], [w, 0], [w, h0 * 0.5]); for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI; pts.push([Math.cos(a) * w, h0 + Math.sin(a) * (h1 - h0)]); } pts.push([-w, h0 * 0.5]); return pts; })();
  const SC_MODES = ['die']; for (let i = 0; i < 8; i++) SC_MODES.push('g' + i, 'h' + i);
  DEF.witnessscarab = { ext: 1.9, nf: 4, faced: false, yaw: SC_YAW, modes: SC_MODES, few: m => (m[0] === 'h' ? 1 : m[0] === 'g' ? 2 : 0), foot: 0.55, def: 'g2',
    G: model('witnessscarab', q => { const out = {}, Bd = () => GLM.builder(q);
      out.body = (() => { const B = Bd();
        B.ell([-0.12, 0, 0.33], [0.76, 0.58, 0.31], CHIT, { seg: 22, rings: 10 });
        B.ell([0.5, 0, 0.32], [0.27, 0.42, 0.19], CHIT, { seg: 16, rings: 7 }); B.ell([0.77, 0, 0.26], [0.17, 0.24, 0.13], CHIT, { seg: 12, rings: 6 });
        // (the elytra's seam and the pronotum's groove)
        arcTube(B, [[0.22, 0, 0.62], [-0.12, 0, 0.645], [-0.5, 0, 0.6], [-0.82, 0, 0.42]], 0.02, GROOVE); arcTube(B, [[0.25, -0.38, 0.38], [0.29, 0, 0.5], [0.25, 0.38, 0.38]], 0.016, GROOVE);
        for (const sy of [1, -1]) { arcTube(B, [[0.88, sy * 0.1, 0.24], [1.05, sy * 0.2, 0.22], [1.2, sy * 0.1, 0.2], [1.24, sy * 0.02, 0.2]], 0.032, CLEG); B.sph([0.9, sy * 0.14, 0.3], 0.045, LIT, 6); }
        // (the slab's socket on the back)
        B.ell([-0.15, 0, 0.6], [0.16, 0.3, 0.07], BASALT, { seg: 12, rings: 4 });
        return B.done(); })();
      out.leg1 = Bd().tube([0, 0, 0], [0.32, 0, 0], 0.05, 0.04, CLEG, { seg: 6 }).done();
      out.leg2 = Bd().tube([0, 0, 0], [0.38, 0, 0], 0.04, 0.012, CLEG, { seg: 6, cap1: false }).done();
      out.plate = (() => { const B = Bd(); B.push([0, 1, 0], [0, 0, 1], [1, 0, 0], [0, 0, 0]); B.prism(scArch, -0.07, 0.07, BASALT, { b: 0.02 }); B.pop();
        B.box([0, 0, 0.24], [0.078, 0.318, 0.035], 0.01, STONE);   // (the calcite band)
        B.box([0, 0, 0.09], [0.08, 0.32, 0.02], 0.006, OCHRE);
        // (its eye: a wet red globe bulging from the face, its fleshy lids round it; carved on the back, a closed eye)
        B.torX([0.075, 0, 0.72], 0.2, 0.05, LID, { seg: 18, rseg: 5 });
        const cl = []; for (let i = 0; i <= 8; i++) { const a = Math.PI * (0.15 + 0.7 * i / 8); cl.push([-0.075, Math.cos(a) * 0.19, 0.74 - Math.sin(a) * 0.09]); } arcTube(B, cl, 0.022, STONE);
        for (const u of [-0.12, 0, 0.12]) B.tube([-0.075, u, 0.66 - Math.abs(u) * 0.1], [-0.075, u * 1.3, 0.57 - Math.abs(u) * 0.1], 0.016, 0.012, STONE, { seg: 4 });
        return B.done(); })();
      out.eye = Bd().sph([0, 0, 0], 1, EYE, 16).done();
      out.lidshut = Bd().ell([0.12, 0, 0], [0.9, 1.1, 1.1], LID, { seg: 12, rings: 7 }).done();
      return out; }),
    pose(ph, md) { const die = md === 'die', hit = md[0] === 'h', gi = die ? 2 : +(md.slice(1)) || 0, ga = gi / 8 * TAU, kd = die ? clamp(ph * 1.25, 0, 1) : 0, run = Math.sin(ph * TAU * 2), L = [], hz = [];
      const bo = [0, 0, hit ? -0.05 : 0.02 * Math.abs(Math.cos(ph * TAU * 2))], BR = die ? mm(rx(-1.05 * kd), rz(0.25 * kd)) : hit ? ry(0.06) : I3(), dO = die ? [0, 0.1 * kd, 0.12 * Math.sin(kd * Math.PI) + 0.02 * kd] : [0, 0, 0];
      const B0 = [];
      B0.push(P('body', [0, 0, 0], I3(), { wear: 0.4, kind: 0, glow: 0.4 * (1 - kd), fx: kd * 0.85 }));
      for (let i = 0; i < 3; i++) for (const sy of [1, -1]) { const [lx, off] = SC_LEGS[i], u = (ph + off + (sy > 0 ? 0 : 0.5)) * TAU, hip = [lx, sy * 0.4, 0.24];
        const curl = die ? kd : hit ? 0.35 : 0, foot = vlerp([lx * 1.45 + Math.sin(u) * 0.1 * (1 - curl), sy * (0.8 + i * 0.03), Math.max(0, Math.cos(u)) * 0.05], [lx * 0.8, sy * 0.5, 0.14], curl), kn = knee(hip, foot, 0.32, 0.38, vnrm([0, sy, 0.9]));
        B0.push(bone('leg1', hip, kn, { wear: 0.3, fx: kd * 0.85 }), bone('leg2', kn, foot, { wear: 0.6, fx: kd * 0.85 })); }
      // the slab turned on the beetle's back toward the gaze (in the world: the picture's yaw taken off); dying it topples
      const py = ga - SC_YAW, PR = die ? mm(rz(py), ry(1.0 * kd)) : mm(rz(py), ry(hit ? 0.12 : 0.03 * Math.sin(ph * TAU))), pb = [-0.15, 0, 0.6];
      B0.push(P('plate', pb, PR, { wear: 0.45, fx: kd * 0.85 }));
      const ec = vadd(pb, at3(PR, [0.07, 0, 0.72])), ER = PR;
      if (hit || die) B0.push(P('lidshut', ec, ER, { s: 0.19, kind: 1, wear: 0.4, fx: kd }));
      else { B0.push(P('eye', vadd(ec, at3(ER, [0.012, 0, 0])), ER, { s: 0.185, kind: 0, glow: 1.2, wear: 0.35, outline: false })); }
      grp(B0, vadd(bo, dO), BR); for (const p of B0) L.push(p);
      if (!die && !hit) { const gw = vadd(vadd(bo, dO), mv(BR, ec)), fw = [Math.cos(py) * 0.18, Math.sin(py) * 0.18, 0]; hz.push([vadd(gw, fw), 0.42, RED_HI, 0.3 + 0.25 * Math.max(0, Math.cos(py + SC_YAW - Math.PI / 2))]); }
      return { parts: L, halos: hz, shadow: [1.05, 0.34, 0.3 * (1 - kd * 0.3)] }; } };

  /* ---- the broken sentinel: a headless four-legged beast of weathered calcite blocks, an ochre band, a jagged stump where the neck was,
     a floating red glass orb with a slit pupil and two chips of the lost head circling it; 'lock' crouched, the orb drawn back and
     blazing; 'dash' a gallop, the orb leading; 'hit' a jolt; 'die' legs buckled, the torso cracked in two, the orb dropped dark ---- */
  const SN_HIPS = [[0.5, 0.24], [0.5, -0.24], [-0.5, 0.24], [-0.5, -0.24]], SN_TZ = 1.3;
  DEF.brokensentinel = { ext: 1.9, nf: 4, faced: true, head: 0.42, modes: ['', 'lock', 'dash', 'hit', 'die'], few: { hit: 1, lock: 2, dash: 2 }, foot: 0.86,
    G: model('brokensentinel', q => { const out = {}, Bd = () => GLM.builder(q);
      out.front = (() => { const B = Bd(); B.box([0.36, 0, 0], [0.36, 0.3, 0.28], 0.06, STONE); B.box([0.36, 0, -0.03], [0.366, 0.306, 0.026], 0.008, OCHRE);
        // (the stump: a broken neck of fresh calcite, shards standing up out of it)
        B.tube([0.5, 0, 0.25], [0.52, 0, 0.38], 0.19, 0.17, STONE, { seg: 8, cap0: false, cap1: 'flat' });
        [[0.4, 0.1, 0.18, 0.2, 0.1], [0.55, -0.08, 0.26, 0.12, 0.11], [0.5, 0.12, 0.13, 0.08, 0.08], [0.38, -0.12, 0.12, -0.1, 0.07], [0.56, 0.05, 0.2, 0.14, 0.07]].forEach(([x, y, h, lean, r], i) => B.crystal([x, y, 0.36], [x + lean * 0.4, y * 1.3, 0.36 + h], r, FRACT, { n: 4, seed: i + 2, belly: 0.25, base: 0.9, jit: 0.3 }));
        // (chips and a crack's lip on its flank)
        B.box([0.66, 0.16, 0.16], [0.07, 0.06, 0.05], 0.015, STONE); B.box([0.12, -0.25, 0.2], [0.08, 0.07, 0.05], 0.015, STONE);
        return B.done(); })();
      out.back = (() => { const B = Bd(); B.box([-0.36, 0, 0], [0.36, 0.3, 0.28], 0.06, STONE); B.box([-0.36, 0, -0.03], [0.366, 0.306, 0.026], 0.008, OCHRE);
        B.box([-0.58, 0.15, 0.23], [0.09, 0.07, 0.06], 0.02, STONE); B.box([-0.72, 0, 0.05], [0.05, 0.12, 0.1], 0.02, STONE);
        return B.done(); })();
      out.thigh = Bd().tube([0, 0, 0], [0.5, 0, 0], 0.11, 0.09, STONE, { seg: 7 }).done();
      out.shin = Bd().tube([0, 0, 0], [0.55, 0, 0], 0.085, 0.07, STONE, { seg: 7 }).done();
      out.paw = Bd().box([0.05, 0, 0.045], [0.12, 0.09, 0.05], 0.025, STONE).done();
      out.orb = Bd().sph([0, 0, 0], 1, ORB, 16).done();
      out.chip = (() => { const B = Bd(); B.crystal([-0.5, 0, 0], [0.5, 0, 0.05], 0.35, FRACT, { n: 4, seed: 7, belly: 0.4, base: 0.8 }); return B.done(); })();
      return out; }),
    pose(ph, md) { const lock = md === 'lock' ? 1 : 0, dash = md === 'dash' ? 1 : 0, hit = md === 'hit' ? 1 : 0, die = md === 'die', kd = die ? clamp(ph * 1.2, 0, 1) : 0, run = ph * TAU * (dash ? 1 : 2), L = [], hz = [];
      const bob = Math.sin(run * 2) * 0.03 * (dash ? 2 : 1);
      // the torso (two halves meeting under the band): crouched to lock, stretched to charge, jolted when struck, broken when dying
      const tz = die ? SN_TZ - 0.62 * kd : lock ? SN_TZ - 0.18 : dash ? SN_TZ - 0.08 + bob : SN_TZ + bob, pitch = lock ? 0.12 : dash ? -0.1 : hit ? -0.14 : 0, TR = ry(pitch), to = [hit ? -0.08 : dash ? 0.06 : 0, 0, tz];
      const fR = die ? mm(TR, mm(ry(0.35 * kd), rx(0.25 * kd))) : TR, bR = die ? mm(TR, mm(ry(-0.3 * kd), rx(-0.2 * kd))) : TR, fo = die ? vadd(to, [0.16 * kd, 0.06 * kd, -0.06 * kd]) : to, bo = die ? vadd(to, [-0.16 * kd, -0.04 * kd, 0]) : to;
      const fx = kd * 0.85;
      L.push(P('front', fo, fR, { wear: 0.42, glow: lock ? 0.9 : 0.3, fx }), P('back', bo, bR, { wear: 0.58, fx }));
      // the legs: a walk (diagonal pairs), a gallop, a crouch, buckled
      SN_HIPS.forEach(([hx, hy], i) => { const fr = hx > 0, sy = Math.sign(hy), ROW = fr ? fR : bR, HO = fr ? fo : bo, hip = vadd(HO, at3(ROW, [hx, hy, -0.18]));
        const pha = run + (i === 0 || i === 3 ? 0 : Math.PI);
        let foot; if (die) foot = [hx * 1.5 + (fr ? 0.2 : -0.2) * kd, hy * (1.3 + 0.6 * kd), 0.06];
        else if (dash) { const sw = fr ? 0.55 : -0.5; foot = [hx + sw + Math.sin(pha) * 0.12, hy * 1.05, 0.05 + Math.max(0, Math.cos(pha)) * 0.12]; }
        else if (lock) foot = [hx + (fr ? 0.12 : -0.05), hy * 1.12, 0.03];
        else foot = [hx + Math.sin(pha) * 0.14, hy * 1.02, 0.03 + Math.max(0, Math.cos(pha)) * 0.08];
        const kn = knee(hip, foot, 0.5, 0.55, vnrm([fr ? -0.6 : 0.6, sy * 0.25, 0.2]));
        L.push(bone('thigh', hip, kn, { wear: 0.4 + i * 0.1, fx }), bone('shin', kn, foot, { wear: 0.5 + i * 0.1, fx }), P('paw', foot, rz(die ? sy * 0.6 * kd : 0), { wear: 0.6, fx })); });
      // the floating orb and the two chips of its head circling it
      const stump = vadd(fo, at3(fR, [0.52, 0, 0.4])), orb = die ? vadd(vlerp(vadd(stump, [0.05, 0, 0.5]), [0.95, 0.15, 0.2], kd), [0, 0, Math.sin(kd * Math.PI) * 0.2]) : vadd(stump, [lock ? -0.08 : dash ? 0.18 : 0.04, 0, (lock ? 0.6 : dash ? 0.55 : 0.72) + Math.sin(ph * TAU) * 0.05]);
      const og = die ? 0.3 * (1 - kd) : lock ? 2.4 + 0.4 * Math.sin(ph * TAU * 2) : dash ? 2 : hit ? 0.4 : 1.1;
      L.push(P('orb', orb, rz(0.85 + (lock ? 0 : 0.05 * Math.sin(ph * TAU))), { s: 0.2, kind: lock || dash ? 1 : 0, glow: og, glow2: hit ? 0.5 : 0, wear: 0.4, fx: kd, outline: false }));
      if (!die) for (let i = 0; i < 2; i++) { const a = ph * TAU + i * Math.PI, rr = lock ? 0.26 : 0.34; L.push(P('chip', vadd(orb, [Math.cos(a) * rr, Math.sin(a) * rr * 0.8, Math.sin(a + 1) * 0.06 - 0.04]), mm(rz(a + 1.2), rx(a)), { s: 0.2, wear: 0.3 + i * 0.4 })); }
      if (og > 0.05) hz.push([orb, 0.45 + og * 0.15, RED_HI, Math.min(0.7, 0.12 + og * 0.2)]);
      return { parts: L, halos: hz, shadow: dash ? [1.15, 0.32, 0.26] : [1.2, 0.38, 0.32] }; } };
  const TYPES = Object.keys(DEF);

  /* ======================= baking a sprite frame ======================= */
  let CUR_BIO = null, ACT = null, ACTT = -1e9;
  const gameDbg = () => { try { const D = typeof arc !== 'undefined' && arc && arc.game && arc.game._dbg; return D || null; } catch (e) { return null; } };
  const gameBio = () => { const D = gameDbg(); try { return D && D.F ? D.F.biome : null; } catch (e) { return null; } };
  const bio = () => CUR_BIO || gameBio() || 'cloister';
  function active() { const t = nowMs(); if (t - ACTT < 250 && ACT != null) return ACT; ACTT = t; const b = CUR_BIO || gameBio(); ACT = (!b || !!LANDS[b]) && glBase(); return ACT; }
  const ST = { baked: 0, ms: 0, prov: 0, over: {}, lazy: 0, lazyK: [], hits: 0, deaths: 0, fx: { passes: 0, folded: 0, quads: 0, drops: 0, locks: 0, tells: 0, dashes: 0, bursts: 0, chips: 0, corpses: 0, feet: 0, ms: 0 }, mini: 0 };
  const BW = { t: -1e9, n: 0, ms: 0 }, PROV = [];
  const playing = () => typeof arc !== 'undefined' && arc && arc.state === 'play';
  function budget() { const t = nowMs(); if (t - BW.t > 14) { BW.t = t; BW.n = 0; BW.ms = 0; flushProv(); } return !playing() || win('__BAS_NOBUDGET') === 1 || (BW.n < 2 && BW.ms < 4); }
  let PRAF = 0;
  function provTick() { if (PRAF || typeof requestAnimationFrame !== 'function') return; const f = () => { PRAF = 0; if (!PROV.length) return; if (nowMs() - BW.t > 14) { BW.t = nowMs(); BW.n = 0; BW.ms = 0; flushProv(); } if (PROV.length) PRAF = requestAnimationFrame(f); }; PRAF = requestAnimationFrame(f); }
  function flushProv() { const MC = DunArt.monCache; for (let i = 0; i < 2 && PROV.length; i++) { const k = PROV.shift(); if (MC) { MC.delete(k); MC.delete(k + '|f'); } } }
  function ensureFaced() { const f0 = DunArt.FACED; if (f0 && f0.__bas) return; const f = t => { const D = DEF[t]; if (D) return !!(D.faced && active()); return !!(f0 && f0(t)); }; f.__bas = 1; DunArt.FACED = f; }
  /* a mode's picture count: the still poses share one (or two) pictures across the type's frames */
  const fewOf = (D, md) => !D.few ? 0 : typeof D.few === 'function' ? D.few(md) : D.few[md] || 0;
  function bake(c, type, r, ph, o) {
    const D = DEF[type], md0 = (o && o.mode) || '', left = md0.charCodeAt(md0.length - 1) === 60, md1 = left ? md0.slice(0, -1) : md0, md = D && D.modes.includes(md1) ? md1 : (D && D.def) || '';
    if (!D || !active() || !D.G.on()) return false;
    ensureFaced();
    if (!budget()) { ST.prov++; provTick(); PROV.push(type + '|' + Math.max(4, Math.round(r)) + '|' + Math.floor(((ph % 1) + 1) % 1 * ((DunArt.NF && DunArt.NF[type]) || 4)) + '|' + (o && o.color) + '|' + md0); return false; }
    const t0 = nowMs(); let ok = false;
    try { const Ps = D.pose(ph, md, o), head = D.faced ? (left ? Math.PI - (D.head || 0.4) : (D.head || 0.4)) : (D.yaw || 0), V = { k: r, Rh: rz(head), X0: 0, Y0: D.foot * r }, sh = Ps.shadow;
      if (sh) blob(c, 0, V.Y0, sh[0] * r * 1.05, sh[1] * r * 1.05, sh[2]);
      ok = glPass(c, V, Ps.parts, { light: LANDS[bio()] ? bio() : 'cloister', t: ph * 10, res: lowFx() ? 0.8 : 1, outline: 1.5 }, D.G);
      if (ok) { halos(c, V, Ps.halos); const half = c.canvas ? c.canvas.width / 2 : 0, b = D.G.box; if (half && b) { const ov = Math.max(-b[0], b[2], -b[1], b[3]) / half; if (ov > (ST.over[type] || 0)) ST.over[type] = +ov.toFixed(2); } }
    } catch (e) { failed(); if (typeof console !== 'undefined') console.warn('BAS_BROOD bake ' + type, e); ok = false; }
    const dt = nowMs() - t0; BW.n++; BW.ms += dt; ST.ms += dt; if (ok) { ST.baked++; if (playing()) { ST.lazy++; if (ST.lazyK.length < 24) ST.lazyK.push(type + '|' + Math.round(r) + '|' + md0); } }
    return ok;
  }
  /* the painters wrapped; the sprites' room (EXT) and frame counts (NF) the models' own while the GPU is used (the 2D art's otherwise) */
  const { MP, EXT, NF } = DunArt, ORIG = {};
  function wrapType(t) { if (ORIG[t]) return true; const p0 = MP[t]; if (typeof p0 !== 'function') return false; const e0 = EXT[t] || 1.6; ORIG[t] = { p0, e0 };
    MP[t] = function (c, r, ph, o) { if (bake(c, t, r, ph, o)) return; const md = (o && o.mode) || '';
      if (md.charCodeAt(md.length - 1) === 60) { c.save(); c.scale(-1, 1); p0(c, r, ph, Object.assign({}, o, { mode: md.slice(0, -1) })); c.restore(); return; }
      return p0(c, r, ph, o); };
    try { Object.defineProperty(EXT, t, { get: () => (active() ? DEF[t].ext : ORIG[t].e0), set: v => { ORIG[t].e0 = v; }, configurable: true, enumerable: true }); } catch (e) { /* (kept as it was) */ }
    const n0 = NF[t] || 4; ORIG[t].n0 = n0; if (DEF[t].nf && DEF[t].nf !== n0) { try { Object.defineProperty(NF, t, { get: () => (active() ? DEF[t].nf : ORIG[t].n0), set: v => { ORIG[t].n0 = v; }, configurable: true, enumerable: true }); } catch (e) { NF[t] = DEF[t].nf; } }
    return true; }
  for (const t of TYPES) wrapType(t);
  ensureFaced();
  /* (the sprite cache's door: a still pose's frames asked under one frame's name, so they share its picture) */
  { const MS0 = DunArt.monSprite; if (typeof MS0 === 'function' && !MS0.__bas) { const ms = function (type, rpx, ph, color, mode, flash) { const D = DEF[type];
        if (D && D.few && active()) { const m0 = mode || '', md = m0.charCodeAt(m0.length - 1) === 60 ? m0.slice(0, -1) : m0, k = fewOf(D, md); if (k) { const nf = D.nf || 4, fi = Math.floor(((ph % 1) + 1) % 1 * nf), per = Math.max(1, Math.floor(nf / k)); ph = (Math.min(k - 1, Math.floor(fi / per)) * per + 0.5) / nf; } }
        return MS0.call(this, type, rpx, ph, color, mode, flash); }; ms.__bas = 1; DunArt.monSprite = ms; } }

  /* ======================= in play: the hit poses, the scarab's slab, the corpses ======================= */
  const SKf = () => Math.min((typeof arc !== 'undefined' && arc && arc.dpr) || 1, 2);
  const ATTACK = { block: 1, lock: 1, dash: 1 };
  /* the picture each of ours shows this frame (set just before the monsters are drawn; the simulation never reads m.mode) */
  function showModes(X) { const t = X.g.t;
    for (const m of X.mons) { const D = DEF[m.type]; if (!D || m.dead || m.boss) continue;
      if (m.bmHp == null) m.bmHp = m.hp; if (m.hp < m.bmHp - 1e-6) { m.bmHitT = t; ST.hits++; } m.bmHp = m.hp;
      const struck = m.bmHitT != null && t - m.bmHitT < 0.22 && t >= m.bmHitT;
      if (m.type === 'witnessscarab') { const g = m.gaze; let gi = g ? (((Math.round(g.a / TAU * 8) % 8) + 8) % 8) : 2; if (m.face < 0) gi = (12 - gi) % 8; m.mode = (struck ? 'h' : 'g') + gi; continue; }
      if (struck && !(typeof m.mode === 'string' && ATTACK[m.mode])) m.mode = 'hit'; } }
  /* the slain: their death frames left on the floor for 0.6 s */
  const CORPSE_T = 0.6;
  function watchDeaths(X, LAY, dt) { const seen = LAY.seen2; seen.clear();
    for (const m of X.mons) { if (!DEF[m.type] || m.boss) continue; seen.add(m); if (!LAY.alive.has(m)) LAY.alive.set(m, 1); }
    for (const m of LAY.alive.keys()) { const gone = !seen.has(m) || m.dead || m.hp <= 0; if (!gone) continue; LAY.alive.delete(m);
      if ((m.dead || m.hp <= 0) && m.falling == null && LAY.corpses.length < 40) { LAY.corpses.push({ type: m.type, x: m.x, y: m.y, r: m.r, color: m.color, face: m.face || 1, t: 0 }); ST.deaths++;
        burst(m.x, m.y, m.r * 2.4, 1, 'dust', 0.7); } }
    for (let i = LAY.corpses.length - 1; i >= 0; i--) { const q = LAY.corpses[i]; q.t += dt; if (q.t >= CORPSE_T) LAY.corpses.splice(i, 1); } }
  function drawCorpses(c, X, LAY) { if (!LAY.corpses.length || !active()) return; const T = X.Tz(), zoom = (X.g && X.g.zoom) || 1, TS = T / zoom, SK = SKf(), k2 = zoom / SK, VW = X.W ? X.W() : 1e5, VH = X.H ? X.H() : 1e5;
    for (const q of LAY.corpses) { const D = DEF[q.type]; if (!D) continue; const Xs = X.sx(q.x), Ys = X.sy(q.y); if (Xs < -T * 3 || Xs > VW + T * 3 || Ys < -T * 3 || Ys > VH + T * 3) continue;
      const u = q.t / CORPSE_T, fi = Math.min(3, Math.floor(u / 0.62 * 4)), left = q.face < 0, s = DunArt.monSprite(q.type, q.r * TS * SK, (fi + 0.5) / 4, q.color, 'die', false);
      c.save(); c.globalAlpha = u < 0.75 ? 1 : 1 - (u - 0.75) / 0.25; c.translate(Xs, Ys); if (left) c.scale(-1, 1);   /* (death frames baked facing right only, mirrored: they last 0.6 s) */ c.drawImage(s.cv, -s.half * k2, -s.half * k2, s.half * 2 * k2, s.half * 2 * k2); c.restore(); ST.fx.corpses++; } }

  /* ======================= their attacks on the GPU (FGFX kinds 770..775, laid over) ======================= */
  const FGX = () => { try { const F = self.NIDHOGG_MOVES && self.NIDHOGG_MOVES.FGFX; return F && F.usable() ? F : null; } catch (e) { return null; } };
  const fxOn = () => win('__BAS_FX') !== 0 && win('__DUN_GL') !== 0 && !!FGX();
  /* each land's colours for them: deep on the pale calcite of the cloister and courtyard, bright on the sanctuary's black stone */
  const PAL = { cloister: { eye: '#C42E34', lane: '#B85A16', calc: '#F6F0E0', dust: '#7A6A4E', chip: '#F0E8D4' },
    courtyard: { eye: '#BE2A3A', lane: '#B0561A', calc: '#F6F0E0', dust: '#7E6C4C', chip: '#F0E8D4' },
    sanctuary: { eye: '#FF5448', lane: '#FFB066', calc: '#F4EEDE', dust: '#C4B38C', chip: '#F4ECD8' } };
  const pal = () => PAL[bio()] || PAL.cloister;
  const LAY = { g: null, ft: -1e9, live: false, zones: null, tells: [], bursts: [], dash: new Map(), drops: new Map(), C: null, alive: new Map(), seen2: new Set(), corpses: [], seen: new WeakSet() };
  const DRAWN = () => !!LAY.g && LAY.live && Math.abs(LAY.ft - LAY.g.t) < 0.3;
  const burst = (x, y, R, mode, col, max) => { if (LAY.bursts.length < 48) LAY.bursts.push({ x, y, R, mode, col, t: 0, max: max || 0.5, sd: Math.random() * 40 }); };
  /* a Veil mini's flung chip: a shard of calcite with a red core, on the engine's own GPU pass */
  function paintChip(Q, X, Y, r, T, b) { const p = pal(); ST.fx.chips++; const sd = (b.bmSd = b.bmSd || Math.random() * 40), a = Math.atan2(b.vy || 0, b.vx || 1), R = r * 2.6, ca = Math.cos(a), sa = Math.sin(a);
    Q.quad(775, X, Y, ca * R, sa * R, -sa * R, ca * R, p.chip, 1, 0, sd); return true; }
  function tagZone(z, t) { if (!z || LAY.seen.has(z)) return; LAY.seen.add(z);
    if (z.kind === 'warn' && z.own !== 'pet' && !z.drawn && z.shape === 'line') { z.drawn = DRAWN; z.bmSd = Math.random() * 40; z.bmBy = t; LAY.tells.push(z); } }
  function tagNew(t, m, X, E, ne, Z, nz) {
    if (E && E.length > ne && t === 'veilpet') for (let i = ne; i < E.length; i++) { const b = E[i]; if (!b || b.paint || b.mine || b.bmk) continue; b.bmk = 'chip'; b.paint = paintChip; }
    if (Z) { LAY.zones = Z; if (Z.length > nz) for (let i = nz; i < Z.length; i++) tagZone(Z[i], t); } }
  { const { mon, boss } = DunAI;
    const wrapAI = (tab, t) => { const f0 = tab[t]; if (typeof f0 !== 'function' || f0.__bas) return;
      const w = function (m, A, X) { const E = X && X.eshots, Z = X && X.zones, ne = E ? E.length : 0, nz = Z ? Z.length : 0;
        const r = f0.apply(this, arguments);
        try { tagNew(t, m, X, E, ne, Z, nz); } catch (e) { /* (only the pictures) */ }
        return r; };
      w.__bas = 1; w.toString = () => String(f0); tab[t] = w; };
    for (const t of ['calciteleech', 'witnessscarab', 'brokensentinel']) wrapAI(mon, t);
    for (const t of ['veilpet', 'witnesspet', 'basaltpet']) wrapAI(boss, t); }
  /* BAS's own drawing of the droplets and the lock lines hands over to this layer while it paints (20zt2's BAS.gl hooks) */
  try { if (typeof BAS !== 'undefined') { BAS.gl = BAS.gl || {};
    BAS.gl.drops = (c, C) => { if (!(LAY.live && fxOn() && active())) return false; LAY.C = C; try { if (LAY.L) LAY.L.fold(c); } catch (e) { /* (its own pass then) */ } return true; };
    BAS.gl.locks = () => !!(LAY.live && fxOn() && active());
    /* the stone creeping over the pet's feet (Calcification), on the GPU in the environment's over pass (20zt3 BAS_PROPS's QO): a crust of
       calcite rising with each stage, cracked, a rim of light; rooted, a cocoon to the knees pulsing with a soft glow (no red ring) */
    BAS.gl.feet = (c, X, cal) => { if (!(LAY.live && fxOn() && beLive(X))) return false; const k = cal.rooted > 0 ? 1 : cal.k / 3; if (k <= 0.01) return true;
      const me = X.me, T = X.Tz(), Xs = X.sx(me.x), Ys = X.sy(me.y), r = T * 0.5, hgt = T * (cal.rooted > 0 ? 0.8 : 0.1 + k * 0.5), H2 = hgt * 0.62 + T * 0.1;
      BEO.quad(776, Xs, Ys + T * 0.16 - H2, r * 1.35, 0, 0, H2, pal().eye, 1, k, cal.rooted > 0 ? 1 : 0, Math.floor(me.x * 3) * 0.37); ST.fx.feet++; return true; }; } } catch (e) { /* (no BAS) */ }
  /* the environment's ground pass (20zt3 BAS_PROPS), while BAS's drawGround runs inside it: its queue, as a quad sink */
  const BEQ = { quad(k, x, y, ux, uy, vx, vy, col, al, q0, q1, q2) { BAS_PROPS.ql('quad', k, x, y, ux, uy, vx, vy, col, al, q0, q1, q2); } }, BEO = { quad(k, x, y, ux, uy, vx, vy, col, al, q0, q1, q2) { BAS_PROPS.qo('quad', k, x, y, ux, uy, vx, vy, col, al, q0, q1, q2); } };
  const beLive = X => { try { const B = typeof BAS_PROPS !== 'undefined' ? BAS_PROPS : null; return !!(B && B.inPass && typeof B.ql === 'function' && typeof B.qo === 'function' && B.live(X)) && win('__BAS_FOLD') !== 0; } catch (e) { return false; } };
  const beQ = X => (beLive(X) ? BEQ : null);
  /* where a sentinel's orb is drawn (its model's orb projected as its sprite is laid), for the lock line's start */
  function orbAt(X, m) { const T = X.Tz(), r = m.r * T, D = DEF.brokensentinel, left = (m.face || 1) < 0, head = left ? Math.PI - D.head : D.head, Rh = rz(head), lock = m.mode === 'lock', p = [0.52 + (lock ? -0.08 : 0.04), 0, SN_TZ - (lock ? 0.18 : 0) + 0.4 + (lock ? 0.6 : 0.72)];
    const w = mv(Rh, p), bob = m.mv ? Math.sin(m.t * 3 + m.wob) * r * 0.12 : 0; return [X.sx(m.x) + w[0] * r, X.sy(m.y) + bob + D.foot * r + (w[1] * GY - w[2] * ZK) * r]; }
  /* the layer: one GPU pass under the monsters, made only when something shows */
  const HD9 = () => typeof BAS9_MONS !== 'undefined' && !!BAS9_MONS && BAS9_MONS.on();   /* Rift 9 HD: the modelled brood (424b) draws these creatures, their warnings, drops and lock lines; this layer sleeps meanwhile */
  function fxLayer(X, C0) {
    LAY.g = X.g; LAY.ft = -1e9; LAY.live = true; LAY.tells.length = 0; LAY.bursts.length = 0; LAY.dash.clear(); LAY.drops.clear(); LAY.zones = null; LAY.C = C0 || null; LAY.alive.clear(); LAY.corpses.length = 0;
    const live = z => z.life > 0 && (!LAY.zones || LAY.zones.indexOf(z) >= 0);
    const API = {
      update(dt) { if (HD9()) { LAY.tells.length = LAY.bursts.length = LAY.corpses.length = 0; LAY.dash.clear(); LAY.drops.clear(); LAY.alive.clear(); return; } const on = fxOn(); try { trim(); } catch (e) { /* */ }
        if (!LAY.zones && X.zones) LAY.zones = X.zones;
        for (let i = LAY.tells.length - 1; i >= 0; i--) { const z = LAY.tells[i]; if (live(z)) continue; LAY.tells.splice(i, 1);
          if (on && LAY.bursts.length < 48) LAY.bursts.push({ strike: 1, x: z.x, y: z.y, a: z.a || 0, len: z.len || 0, w: z.w || 0, t: 0, max: 0.42, sd: z.bmSd || 0, by: z.bmBy }); }
        for (let i = LAY.bursts.length - 1; i >= 0; i--) { const b = LAY.bursts[i]; b.t += dt; if (b.t >= b.max) LAY.bursts.splice(i, 1); }
        // (a charging sentinel: where it set off, for its dust plume; its end, a shock)
        for (const m of X.mons) { if (m.type !== 'brokensentinel') continue; const D = LAY.dash.get(m);
          if (!m.dead && m.chT > 0) { if (!D) LAY.dash.set(m, { x: m.x, y: m.y, t: 0 }); else { D.t = 0; D.ex = null; } }
          else if (D) { if (D.ex == null) { D.ex = m.x; D.ey = m.y; if (on) burst(m.x, m.y, 1.6, 2, 'dust', 0.45); } D.t += dt; if (D.t > 0.3 || m.dead) LAY.dash.delete(m); } }
        // (the droplets: a puff where one is spat, a splash where one breaks)
        const C = LAY.C;
        if (C && C.drops) { const now = new Set(C.drops); for (const d of C.drops) if (!LAY.drops.has(d)) { LAY.drops.set(d, { x: d.x, y: d.y }); if (on) burst(d.x, d.y, 0.7, 3, 'calc', 0.3); }
          for (const [d, p] of LAY.drops) { if (now.has(d)) { p.x = d.x; p.y = d.y; continue; } LAY.drops.delete(d); if (on) burst(p.x, p.y, 1.1, 0, 'calc', 0.45); } }
        try { watchDeaths(X, LAY, dt); } catch (e) { /* (only pictures) */ } },
      /* every quad of this layer laid through Q (anything with .quad(...)): the environment's ground pass's queue, or a pass of its own */
      emit(Q) { const g = X.g, C = LAY.C, T = X.Tz(), p = pal(), VW = X.W ? X.W() : 1e5, VH = X.H ? X.H() : 1e5, vis = (x, y, R) => x + R > -40 && x - R < VW + 40 && y + R > -40 && y - R < VH + 40; let n = 0;
        const lane = (ax, ay, a, len, w, col, q0, sd) => { const dx = Math.cos(a), dy = Math.sin(a), L2 = len * T / 2, W2 = Math.max(0.5, w) * T * 0.62; Q.quad(772, ax + dx * L2, ay + dy * L2, dx * L2, dy * L2, -dy * W2, dx * W2, col, TELL_K, q0, sd, len / Math.max(0.3, w)); n++; };   /* v621 FH: the lane tells and their strikes red, at 0.6 (12b) */
        // the lanes: the LOCKED charge, the slabs and the heave, filling from their maker to their far end
        for (const z of LAY.tells) { const u = z.max ? clamp(1 - z.life / z.max, 0, 1) : 0.5, Xs = X.sx(z.x), Ys = X.sy(z.y); if (!vis(Xs, Ys, (z.len || 1) * T * 1.2)) continue; ST.fx.tells++; lane(Xs, Ys, z.a, z.len, z.w, TELL_RED, u, z.bmSd); }
        // a charging sentinel's dust plume
        for (const [m, D] of LAY.dash) { const ex = D.ex != null ? D.ex : m.x, ey = D.ex != null ? D.ey : m.y, s = D.ex != null ? Math.max(0, 1 - D.t / 0.3) : 1, dl = Math.hypot(ex - D.x, ey - D.y); if (dl < 0.3) continue;
          const ax = X.sx(D.x), ay = X.sy(D.y), bx = X.sx(ex), by = X.sy(ey), hx = (bx - ax) / 2, hy = (by - ay) / 2, l = Math.hypot(hx, hy) || 1, w = T * 0.7; if (!vis(ax + hx, ay + hy, l + w)) continue;
          Q.quad(774, ax + hx, ay + hy, hx, hy, -hy / l * w, hx / l * w, p.dust, 1, s, D.x * 7.3); n++; ST.fx.dashes++; }
        // the bursts: strikes down the lanes, puffs, splashes, shocks and the crumbling of the slain
        for (const b of LAY.bursts) { const k = Math.min(1, b.t / b.max), Xs = X.sx(b.x), Ys = X.sy(b.y); if (!vis(Xs, Ys, (b.len || b.R || 1) * T * 1.2)) continue; ST.fx.bursts++;
          if (b.strike) lane(Xs, Ys, b.a, b.len, b.w, TELL_RED, 1 + k, b.sd);
          else { const R = b.R * T; Q.quad(773, Xs, Ys - (b.mode === 3 ? T * 0.45 : 0), R, 0, 0, R * 0.72, p[b.col] || b.col, 1, k, b.sd, b.mode || 0); n++; } }
        // the sentinels' lock lines: from the orb to you
        for (const m of X.mons) { if (m.type !== 'brokensentinel' || m.dead || !m.lock) continue; const [ox, oy] = orbAt(X, m), tx = X.sx(m.lock.x), ty = X.sy(m.lock.y) - T * 0.4, hx = (tx - ox) / 2, hy = (ty - oy) / 2, l = Math.hypot(hx, hy); if (l < 2 || !vis(ox + hx, oy + hy, l)) continue;
          const w = T * 0.32; Q.quad(771, ox + hx, oy + hy, hx, hy, -hy / l * w, hx / l * w, p.eye, 1, Math.min(1, m.lock.t), m.x * 3.7, l / w); n++; ST.fx.locks++; }
        // the petrification droplets: a soft shadow on the floor, the bead in the air
        if (C && C.drops) for (const d of C.drops) { const Xs = X.sx(d.x), Ys = X.sy(d.y), r = d.r * T; if (!vis(Xs, Ys, r * 4)) continue; const a = Math.atan2(d.vy || 0, d.vx || 1), ca = Math.cos(a), sa = Math.sin(a), R = r * 2.4, Y2 = Ys - T * 0.35 + Math.sin(g.t * 6 + (d.ph || 0)) * T * 0.03;
          Q.quad(770, Xs, Ys + T * 0.1, r * 1.1, 0, 0, r * 0.42, '#141018', 1, 1, d.ph || 0); Q.quad(770, Xs, Y2, ca * R, sa * R, -sa * R, ca * R, p.calc, 1, 0, d.ph || 0); n += 2; ST.fx.drops++; }
        ST.fx.quads += n; return n; },
      /* (inside BAS's own drawGround, from its droplets' hook) the pictures and every quad folded into the environment's ground pass
         (20zt3 BAS_PROPS: one GPU pass a frame for the stage's light, pieces, cones and this): no pass of this layer's own */
      fold(c) { const g = X.g; if (!active() || !fxOn()) return false; const B = beQ(X); if (!B) return false;
        try { showModes(X); } catch (e) { /* */ } try { drawCorpses(c, X, LAY); } catch (e) { /* */ }
        LAY.ft = g.t; LAY.foldT = g.t; try { this.emit(B); } catch (e) { /* */ } ST.fx.folded++; return true; },
      drawGround(c) { const g = X.g; if (!active() || HD9()) return; if (LAY.foldT === g.t) return;   /* (already laid in the environment's pass this frame) */
        try { showModes(X); } catch (e) { /* */ } try { drawCorpses(c, X, LAY); } catch (e) { /* */ }
        if (!fxOn()) return; LAY.ft = g.t;   /* (the zones this layer took over are left to it only while it paints) */
        const C = LAY.C, nDrops = C && C.drops ? C.drops.length : 0, locks = X.mons.some(m => m.type === 'brokensentinel' && !m.dead && m.lock);
        if (!nDrops && !locks && !LAY.tells.length && !LAY.bursts.length && !LAY.dash.size) return;   /* (nothing to draw: no pass) */
        // (the fallback: the environment's pass not running here) one pass of its own
        const F = FGX(); if (!F) return; let Q = null; try { Q = F.begin(c, null); } catch (e) { Q = null; } if (!Q) return; const tq = nowMs();
        try { this.emit(Q); } catch (e) { /* (the pass still closes) */ } ST.fx.passes++;
        try { F.flush(c); } catch (e) { /* */ } ST.fx.ms += nowMs() - tq; } };
    LAY.L = API; return API;
  }
  try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.basilica; if (Rf) { const es0 = Rf.everyStage;
    Rf.everyStage = function (X, self2, H) { const a = (typeof es0 === 'function' ? es0.apply(this, arguments) : null) || {}; let L = null; try { L = fxLayer(X, a.C); } catch (e) { L = null; } if (!L) return a;
      return Object.assign({}, a, { update(dt) { if (a.update) a.update(dt); L.update(dt); }, drawGround(c) { if (a.drawGround) a.drawGround(c); L.drawGround(c); }, drawOver(c) { if (a.drawOver) a.drawOver(c); } }); }; } } catch (e) { /* (no rift) */ }

  /* ======================= the mini bosses: giant evil Cocopets, themed for the Basilica ======================= *
     (v469..v476's way, 20s7 / 20s6f / 20u6f / 20zb5 / 20zi5): riftFight (20m) takes the mini's look from Rf.miniEvil instead of a random
     Rift-touched pet, and its stage arms it as the far gate's guardian (EVIL_MINI.arm, keep: its own moves (20zt2), health and blows, its
     hit size), drawn, woken and felled by EVIL_MINI's layer on the GPU (PetGL, its poses baked: v471). */
  const MINI_LOOK = {
    veilpet: { name: 'Veil the Lidded', short: 'Veil', el: 'crystal', seed: 9127, sub: 'A Rift-touched Cocopet keeps the Outer Cloister', hint: { fur: 'stone', horns: 'crystal', tail: 'crystal', armor: true },
      palette: { tint: '#B8AE94', tintK: 0.8, pal: { sec: RED_HI, cheek: '#7A6A58' }, col: CALCITE_HI, glow: RED_HI, core: '#FFF4EC' } },
    witnesspet: { name: 'Witness the Unblinking', short: 'Witness', el: 'dark', seed: 9241, sub: 'A Rift-touched Cocopet watches the Calcite Courtyard', hint: { fur: 'scaly', horns: 'devil', wings: 'bat', armor: true },
      palette: { tint: '#26262C', tintK: 0.86, pal: { sec: '#E04A44', cheek: '#141418' }, col: '#E85A50', glow: '#C8303A', core: '#FFE2DC' } },
    basaltpet: { name: 'Basalt the Buried', short: 'Basalt', el: 'fire', seed: 9373, sub: 'A Rift-touched Cocopet heaves in the Petrified Sanctuary', hint: { fur: 'stone', horns: 'ram', arms: 'crystal', tail: 'spade', armor: true },
      palette: { tint: '#2C2A2E', tintK: 0.84, pal: { sec: OCHRE_HI, cheek: '#1A181C' }, col: OCHRE_HI, glow: '#C89A50', core: '#FFF0C8' } } };
  const EMI = () => { try { return (typeof self !== 'undefined' && self.EVIL_MINI) || null; } catch (e) { return null; } };
  const SPECS = {};
  function miniSpec(id, B) { if (SPECS[id]) return SPECS[id]; const E = EMI(), L = MINI_LOOK[id]; if (!E || !E.specOf || !L) return null;
    return (SPECS[id] = E.specOf(Object.assign({}, L, { hp: (B && B.hp) || 1, dmg: (B && B.dmg) || 1, r: (B && B.r) || 1.4, spd: (B && B.spd) || 1.8 }))); }
  try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.basilica; if (Rf) {
    const me0 = Rf.miniEvil; Rf.miniEvil = id => { if (MINI_LOOK[id]) { try { const E = EMI(), d = miniSpec(id, BOSSES.find(b => b.id === id)); if (E && d) return E.evilOf(d); } catch (e) { /* (a random one) */ } } return me0 ? me0(id) : null; };
    for (const S of Rf.stages) { if (S.kind !== 'fight' || !MINI_LOOK[S.mini] || S.__basArm) continue; S.__basArm = 1; const ex0 = S.extra;
      S.extra = (X, self2, H) => { const xm = (ex0 ? ex0(X, self2, H) : null) || {};
        const E = EMI(); if (!E || !E.arm || !E.layer) return xm; if (typeof BAS_GUARDS !== 'undefined' && BAS_GUARDS && BAS_GUARDS.takes(S.mini)) return xm; /* Rift 9 HD: a beast of the basilica's own stands there (428) */
        const m = X.mons.find(q => q && q.boss && q.lesser && !q.dead && q.bk && q.bk.id === S.mini && !q.calMini), d = m && miniSpec(S.mini, m.bk); if (!m || !d) return xm;
        let gm = null; try { E.arm(X, m, Object.assign({}, d, { r: m.evK ? m.r / m.evK : m.r }), { keep: true, home: { x: m.x, y: m.y }, sub: d.sub || MINI_LOOK[S.mini].sub, wakeR: 9.5 }); m.bname = d.name; gm = E.layer(X); ST.mini++; } catch (e) { if (typeof console !== 'undefined') console.warn('BAS_BROOD mini', e); return xm; }
        return Object.assign(xm, { update: (u0 => dt => { if (u0) u0(dt); gm.update(dt); })(xm.update), drawGround: (g0 => c => { if (g0) g0(c); gm.drawGround(c); })(xm.drawGround), drawOver: (o0 => c => { if (o0) o0(c); gm.drawOver(c); })(xm.drawOver) }); }; } } } catch (e) { /* (no rift) */ }

  /* ======================= warming on the loading screen, and letting go ======================= */
  const KEEP = new Set(TYPES);
  function preload(Pp) {
    try { CUR_BIO = Pp && Pp.F && Pp.F.biome || null; ACTT = -1e9; } catch (e) { CUR_BIO = null; }
    for (const t of TYPES) wrapType(t);
    if (!active() || HD9()) return [];
    ensureFaced();
    const want = new Map(), add = (t, rpx, col) => { if (!DEF[t] || !(rpx > 0) || !MON[t]) return; const key = t + '|' + Math.max(4, Math.round(rpx)) + '|' + (col || MON[t].color); if (!want.has(key)) want.set(key, [t, rpx, col || MON[t].color]); };
    for (const m of (Pp.mons || []).concat(Pp.reserve || [])) if (m && !m.dead && !m.boss && !m.fiend && DEF[m.type]) add(m.type, m.r * Pp.T * Pp.k, m.color);
    const S = Pp.S; if (S && S.kind !== 'boss' && typeof Pp.monPx === 'function') for (const t of TYPES) add(t, Pp.monPx(t));
    const jobs = [];
    jobs.push(() => { for (const t of new Set([...want.values()].map(w => w[0]))) DEF[t].G.on(); });
    for (const [t, rpx, col] of want.values()) { const D = DEF[t], nf = D.nf || 4; for (const md of D.modes) for (const lf of D.faced && md !== 'die' ? [false, true] : [false]) { const k = fewOf(D, md) || nf; jobs.push(() => { for (let f = 0; f < k; f++) DunArt.monSprite(t, rpx, (f * Math.floor(nf / k) + 0.5) / nf, col, lf ? md + '<' : md, false); }); } }
    // (the attacks' GPU kinds compiled with the rest: one quad of each, drawn off screen)
    jobs.push(() => { const F = FGX(); if (!F || typeof document === 'undefined') return; const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'); let Q = null; try { Q = F.begin(x, null); } catch (e) { Q = null; } if (!Q) return; for (let k = 770; k <= 776; k++) Q.quad(k, 32, 32, 20, 0, 0, 20, '#B85A16', 0.6, 0.5, 1, 2); try { F.flush(x); } catch (e) { /* */ } });
    return jobs;
  }
  try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.basilica; if (Rf) { const p0 = Rf.preload; Rf.preload = function (Pp) { let a = null; if (typeof p0 === 'function') { try { a = p0.apply(this, arguments); } catch (e) { a = null; } } let b = []; try { b = preload(Pp); } catch (e) { b = []; } return (Array.isArray(a) ? a : []).concat(b); }; } } catch (e) { /* (no rift) */ }
  /* (pictures held: each canvas counted once, though a still pose's frames share it) */
  function mem() { const MC = DunArt.monCache, by = {}, seen = new Set(); let px = 0, n = 0; if (MC) for (const [k, s] of MC) { const t = k.slice(0, k.indexOf('|')); if (!KEEP.has(t) || !s || !s.cv || seen.has(s.cv)) continue; seen.add(s.cv); const p = s.cv.width * s.cv.height; px += p; n++; by[t] = (by[t] || 0) + p; }
    const MB = {}; for (const t in by) MB[t] = +(by[t] * 4 / 1048576).toFixed(2); return { n, px, MB: +(px * 4 / 1048576).toFixed(2), by: MB }; }
  /* (a cap on the pictures held, as the other broods': past it the least recently used of ours are let go (rendered again when next
     drawn, within the budget). Checked once a second) */
  const CAP_PX = () => (lowFx() ? 2.4e6 : 4.4e6);   /* (~17 MB, ~9 MB under Fewer effects: a DPR-3 phone's full set of the three kinds at their usual size is ~13 MB) */
  let TRIM_T = -1e9, TRIMMED = 0;
  function trim() { const t = nowMs(); if (t - TRIM_T < 1000) return; TRIM_T = t; const MC = DunArt.monCache; if (!MC) return; let px = 0; const mine = [], seen = new Set();
    for (const [k, s] of MC) { const ty = k.slice(0, k.indexOf('|')); if (!KEEP.has(ty) || !s || !s.cv) continue; if (!seen.has(s.cv)) { seen.add(s.cv); px += s.cv.width * s.cv.height; } mine.push(k); }
    const cap = CAP_PX(); if (px <= cap) return; for (const k of mine) { if (px <= cap * 0.75) break; const s = MC.get(k); MC.delete(k); let shared = false; for (const s2 of MC.values()) if (s2 && s && s2.cv === s.cv) { shared = true; break; } if (s && s.cv && !shared) { px -= s.cv.width * s.cv.height; s.cv.width = 1; s.cv.height = 1; } TRIMMED++; } }
  function gpuBuffers() { let n = 0; for (const G of MODELS) if (G.MESH) for (const k in G.MESH) if (G.MESH[k] && G.MESH[k].gl) n++; return n; }
  let REL_N = 0;
  function release() { const MC = DunArt.monCache; if (MC) for (const k of [...MC.keys()]) { const t = k.slice(0, k.indexOf('|')); if (!KEEP.has(t)) continue; const s = MC.get(k); MC.delete(k); if (s && s.cv && s.cv.width > 1) { s.cv.width = 1; s.cv.height = 1; } }
    for (const G of MODELS) if (G.MESH && typeof GLM !== 'undefined' && GLM.free) for (const k in G.MESH) if (G.MESH[k]) GLM.free(G.MESH[k]);
    PROV.length = 0; if (PRAF && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(PRAF); PRAF = 0; CUR_BIO = null; ACT = null; ACTT = -1e9; REL_N++;
    LAY.g = null; LAY.live = false; LAY.L = null; LAY.foldT = null; LAY.tells.length = 0; LAY.bursts.length = 0; LAY.dash.clear(); LAY.drops.clear(); LAY.zones = null; LAY.C = null; LAY.alive.clear(); LAY.corpses.length = 0; }
  try { if (typeof BEL !== 'undefined' && BEL && Array.isArray(BEL.onRelease)) BEL.onRelease.push(release); } catch (e) { /* (no rift hook) */ }
  try { const GD = typeof GAMES !== 'undefined' && GAMES.dungeon; if (GD && GD.create && !GD.__basRel) { const c0 = GD.create; GD.__basRel = 1; GD.create = function () { const api = c0.apply(this, arguments); if (api && typeof api.destroy === 'function') { const d0 = api.destroy; api.destroy = function () { try { release(); } catch (e) { /* (nothing held) */ } return d0.apply(this, arguments); }; } return api; }; } } catch (e) { /* (no dungeon) */ }
  return { DRAWN, DEF, MINI_LOOK, miniSpec, TYPES, LIGHT, PAL, bake, preload, release, mem, active, fxOn, get why() { let ok = null; try { ok = typeof GLM !== 'undefined' && GLM.ok(); } catch (e) { ok = false; } return { nogl: NOGL, fails: FAILS, glmOk: ok, glm: typeof GLM !== 'undefined' ? GLM.stats : null, bio: bio() }; }, get gpuBuffers() { return gpuBuffers(); },
    get stats() { return Object.assign({ prov: PROV.length, models: MODELS.map(G => ({ name: G.name, tris: G.tris, meshMs: +G.meshMs.toFixed(1), passMs: +G.ms.toFixed(2), n: G.n })), released: REL_N, trimmed: TRIMMED, bio: bio(), tells: LAY.tells.length, bursts: LAY.bursts.length, dashes: LAY.dash.size, corpses: LAY.corpses.length, wrapped: Object.keys(ORIG) }, ST); },
    get bio() { return bio(); }, set bio(v) { CUR_BIO = v; ACTT = -1e9; }, env: () => ({ DunArt, MON, BIOMES }) };
})();
if (typeof window !== 'undefined') window.BAS_BROOD = BAS_BROOD;
