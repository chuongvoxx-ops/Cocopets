/* ---------- (v476 HB) MOON3: what the Hollow Moon's three bosses share on the GPU ----------
   On YUG3 (20z7a: the fight's own camera, a boss posed on the fight's own skeleton, its halos and helpers), AUR3 (20z4a: a model's GL
   state, its failures, its release with the stage; warnings marked for light) and GB_KIT (20x2: vectors). The Moon's lights are added
   to YUG3's by name: crater (the Great Crater: a hard white sun on pale regolith, Gaia's blue behind), hall (the Balance Hall: pale
   moonstone light, the indigo void's rim), heart (the Heart of the Moon: silver sea light under the black sun's pale gold corona).
   One pass a boss a frame as YUG3's, which also draws a merged mesh's stretch (first, cnt: one stone of the titan as it falls apart)
   and cuts everything under the floor (clip: a fist driven into the regolith). Materials GLM 1070..1109 (HB-MOON-MAT in 20k5uz),
   the floor's warnings and marks on the FGFX painter laid over the pale floors (kinds 730..749, HB-FX in 20k6h). Detail levels: 0 on
   High, 1 on Balanced, Performance and Fewer effects (and lowFx); window.__MB_LOD = 0 | 1 forces one. Without WebGL (or on a software
   rasteriser, unless window.__AUR_GL) or without the painter, each boss is drawn by its 2D art. */
const MOON3 = (() => {
  const Y = YUG3, A = AUR3, K = GB_KIT, { cl, vdot, vnrm, I3 } = K, lowFx = K.lowFx, nowMs = K.nowMs;
  Object.assign(Y.LIGHT, {
    crater: { lk: vnrm([-0.42, 0.4, 0.82]), ls: vnrm([0.2, 0.1, 0.97]), lr: vnrm([0.3, -0.86, 0.42]), key: [1.52, 1.54, 1.66], rim: [0.5, 0.86, 1.7] },
    hall: { lk: vnrm([-0.38, 0.45, 0.8]), ls: vnrm([0.15, 0.2, 0.97]), lr: vnrm([0.35, -0.85, 0.4]), key: [1.6, 1.68, 1.92], rim: [0.62, 0.62, 1.7] },
    heart: { lk: vnrm([-0.35, 0.5, 0.79]), ls: vnrm([0.1, 0.3, 0.95]), lr: vnrm([0.2, -0.9, 0.38]), key: [1.55, 1.7, 1.82], rim: [1.35, 1.12, 0.7] } });
  const lod = () => { const f = Y.win('__MB_LOD'); return f === 0 || f === 1 ? f : Y.lod(); };
  const PX = [1, 0, 0], PY = [0, 1, -1], PD = vnrm([0, 1, 1]), UPW = [0, 0, 1], ZS = Y.ZS, GLCAP = 1600, OUTC = [0.025, 0.03, 0.06], I3K = I3(), ONE = [1, 1, 1];
  const GI = [], SO = {}, OCC = new Float32Array(48);
  /* one GPU pass (YUG3's, with first/cnt and the floor's clip): items into the box round them at (X0, Y0) (the fight's point on the
     screen); o: { light, t, flash, occ, res, clip (metres: nothing drawn under it), outline } */
  function pass(c, X0, Y0, k, items, o, G, INFO) { const LT = Y.LIGHT[o.light] || Y.LIGHT.crater, CPY = o.cam ? o.cam.py : PY, CPD = o.cam ? o.cam.pd : PD; let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;   // (o.cam: another view, { py, pd }: the Selenarch's own)
    for (const it of items) { if (!it.mesh || !((it.al == null ? 1 : it.al) > 0.004)) { it.skip = true; continue; } const bs = Y.bsOf(it.mesh); if (!bs) { it.skip = true; continue; } it.skip = false; const R = it.R || I3K, sc = it.sc || ONE, s = Math.max(sc[0], sc[1], sc[2]), oo = it.o || [0, 0, 0];
      const w = [oo[0] + R.x[0] * bs[0][0] * sc[0] + R.y[0] * bs[0][1] * sc[1] + R.z[0] * bs[0][2] * sc[2], oo[1] + R.x[1] * bs[0][0] * sc[0] + R.y[1] * bs[0][1] * sc[1] + R.z[1] * bs[0][2] * sc[2], oo[2] + R.x[2] * bs[0][0] * sc[0] + R.y[2] * bs[0][1] * sc[1] + R.z[2] * bs[0][2] * sc[2]];
      const rr = bs[1] * s * k + 2, sx = X0 + w[0] * k, sy = Y0 + (w[1] * CPY[1] + w[2] * CPY[2]) * k;
      if (sx - rr < bx0) bx0 = sx - rr; if (sx + rr > bx1) bx1 = sx + rr; if (sy - rr * 1.42 < by0) by0 = sy - rr * 1.42; if (sy + rr * 1.42 > by1) by1 = sy + rr * 1.42; }
    if (!(bx1 > bx0)) return false;
    if (o.clip != null) by1 = Math.min(by1, Y0 + 9999);
    const m = c.getTransform ? c.getTransform() : null, soft = GLM.soft && !Y.win('__AUR_GLHQ'), dev = (m ? Math.max(0.25, Math.hypot(m.a, m.b)) : 1) * DRAWK.on(c) * (soft ? 0.45 : 1) * (o.res || (lowFx() ? 0.8 : 1)) * Y.gqK();
    if (m) { const inv = 1 / Math.max(1e-6, Math.hypot(m.a, m.b)), vx0 = -m.e * inv - 8, vy0 = -m.f * inv - 8, vx1 = vx0 + c.canvas.width * inv + 16, vy1 = vy0 + c.canvas.height * inv + 16; bx0 = Math.max(bx0, vx0); by0 = Math.max(by0, vy0); bx1 = Math.min(bx1, vx1); by1 = Math.min(by1, vy1); if (!(bx1 > bx0) || !(by1 > by0)) return true; }
    let W = Math.ceil((bx1 - bx0) * dev), H = Math.ceil((by1 - by0) * dev); const scl = Math.min(1, GLCAP / Math.max(W, H)); W = Math.max(2, Math.ceil(W * scl)); H = Math.max(2, Math.ceil(H * scl)); const bw = bx1 - bx0, bh = by1 - by0;
    let no = 0; if (o.occ && !lowFx()) for (const q of o.occ) { if (no >= 12) break; OCC[no * 4] = q[0] / ZS; OCC[no * 4 + 1] = q[1] / ZS; OCC[no * 4 + 2] = q[2] / ZS; OCC[no * 4 + 3] = q[3] / ZS; no++; }
    Object.assign(SO, { px: PX, py: CPY, pd: CPD, cl: [2 * k * ZS / bw, 2 * (X0 - bx0) / bw - 1, -2 * k * ZS / bh, 1 - 2 * (Y0 - by0) / bh], v: CPD, lk: LT.lk, ls: LT.ls, lr: LT.lr, up: UPW, low: lowFx(), rim: LT.rim, amb: LT.key, t: (o.t || 0) % 600,
      outline: o.outline === 0 ? 0 : Math.max(1, (o.ink || 1.05) * (W / bw)) /* (v482 KB: o.ink, the outline's width in CSS px) */, outlineCol: o.outlineCol || OUTC, outlineBias: o.outlineBias || 0, keep: 1, occ: no ? OCC : null, nocc: no, clip: o.clip != null ? [o.clip / ZS, 0.0001] : null });
    const L = []; let n = 0;
    for (const it of items) { if (!it.mesh || it.skip) continue; const al = it.al == null ? 1 : it.al; if (!(al > 0.004)) continue; const R = it.R || I3K, sc = it.sc || ONE, oo = it.o || [0, 0, 0];
      const g = GI[n] || (GI[n] = { R0: new Float32Array(3), R1: new Float32Array(3), R2: new Float32Array(3), T: new Float32Array(3) }); n++;
      for (let i = 0; i < 3; i++) { g.R0[i] = R.x[i] * sc[0] / ZS; g.R1[i] = R.y[i] * sc[1] / ZS; g.R2[i] = R.z[i] * sc[2] / ZS; g.T[i] = oo[i] / ZS; }
      g.mesh = it.mesh; g.alpha = al; g.glow = it.glow || 0; g.glow2 = it.glow2 || 0; g.spill = it.spill || 0; g.kind = it.kind || 0; g.wear = it.wear == null ? 0.5 : it.wear; g.fx = it.fx || 0; g.outline = it.outline; g.first = it.first || 0; g.cnt = it.cnt || 0; g.d = vdot(oo, CPD); L.push(g); }
    L.sort((p, q) => (p.alpha > 0.995 ? 0 : 1) - (q.alpha > 0.995 ? 0 : 1) || (p.alpha > 0.995 ? 0 : p.d - q.d));
    const t0 = nowMs(), cvs = GLM.render(W, H, SO, L); if (!cvs) return false;
    c.drawImage(cvs, 0, 0, W, H, bx0, by0, bw, bh); if (o.flash > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= Math.min(1, o.flash) * 0.3; c.drawImage(cvs, 0, 0, W, H, bx0, by0, bw, bh); c.restore(); }
    G.ms = G.ms * 0.9 + (nowMs() - t0) * 0.1; G.n++; G.box = [W, H]; try { const st = GLM.stats; G.calls = st.calls; G.drawTris = st.tris; if (INFO) Object.assign(INFO, { calls: st.calls, tris: st.tris, W, H, ms: +G.ms.toFixed(2) }); } catch (e) { /* (no stats) */ } return true; }
  // one pass, the canvas kept round it (alpha: the whole picture faded)
  function draw(c, X0, Y0, T, items, o, G, INFO) { const al = o.alpha == null ? 1 : o.alpha; if (al < 0.004) return true; if (al < 0.999) { c.save(); c.globalAlpha *= al; }
    try { return pass(c, X0, Y0, T, items, o, G, INFO); } finally { if (al < 0.999) c.restore(); } }
  function info(G, INFO, extra) { return Object.assign({ tris: G.tris, meshMs: Math.round(G.meshMs || 0) }, INFO, extra || {}); }
  const sq = x => x * x, sstep = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); };
  return { Y, A, K, lod, pass, draw, info, sq, sstep, PD };
})();

/* ---------- (v476 HB) THE MOON TITAN in three dimensions (Rift 08, the Hollow Moon's first boss: the Great Crater) ----------
   The fight of 20zk-rift-fiend-moon-1.js (its id kept, 'tsukimochi', so saves and progression hold) drawn as the Earth Titan: the SAME
   golem as the Titan Earth skill (20k2j's design: ~120 convex rock solids on its rig of hips, chest, head, clavicles, arms, hands with
   jointed fingers, legs and feet; its moss, ember fractures, the engraved Celestial markings, its white-green eyes under the heavy brow),
   built by the skill's own model builder (TITAN_GPU.copyOf, 20k2jz) into an independent copy: its own meshes, buffers and release with
   the stage, posed by its own transform at its own scale (SC: about 2.3 times the skill's golem) in the crater's light; the skill's
   tiers, caches, materials and GPU state are never touched (it reads the same GLM materials 140..146). The Celestial tier's stones.
   POSED from the fight's own state every frame on 20k2j's rig and key poses: at rest it breathes (the skill's idle); a crouch gathers
   its weight (the leap, the hops, every landing); in the air its legs tuck and its arms rise; it lands crushing, and STUCK its fists are
   driven into the regolith (cut at the floor) with the crescent carved in its brow glowing bared; reeling (its mortar cracked) it
   throws its arms out and rocks back; EXPOSED it slumps on its knees, head lolling; in the brood it curls into a boulder behind its
   arms, a moonstone sheen crawling over it; struck it rocks back. Its hands find the pestle wherever the fight puts it (two-bone IK
   on the rig's arms: the pestle side's fist on the grip, the other on the shaft above when it can reach), so the pestle (a great
   moonstone maul: a hewn octagonal shaft, a drum carved with bands of light and a crescent at each end) is exactly where the fight's
   pestle is, its drum the weak spot where the fight puts it; let go (stunned, curled) it stands planted in the floor beside it.
   The mortar (the weak point while it brews): a squat drum of moonstone with two carved bands of light, its bowl full of glowing elixir
   swelling into a dome as it brews; cracked, teal light seeps from the cracks. The moon boulders (the old mochi: Boulder Shake):
   rough regolith boulders with little craters, rolling down their lanes, squashing as they land. Death: the titan comes apart stone
   by stone (the skill's own crumble), the rubble settling into the crater.
   Its light: the fractures in gold as the skill lights them (shoulders, arms, fists in a swing; legs and chest gathering for a leap;
   a flash on every impact) with the skill's bloom; the crescent's light; the eyes; the elixir's glow; impacts throw real stone and
   dust (the skill's pooled 3D debris on Genbu's G3D painter). Its warnings and marks laid over the floor (HB-FX 730..736).
   LEVELS: the skill's Celestial meshes (lowFx: its own lighter build); the pass at the quality's resolution. GPU buffers freed with
   the stage. Without WebGL the Titan skill's own 2D golem painter (20k2j) on the same poses, with the 2D pestle and mortar. */
const MOONTITAN_GL = (() => {
  const MN = MOON3, Y = YUG3, A = AUR3, K = GB_KIT, GK = GeoKit, { TAU, cl, lerp, vadd, vsub, vmul, vdot, vlen, vnrm, vcross, M3, mv } = K, lowFx = K.lowFx, nowMs = K.nowMs, sstep = MN.sstep;
  const RIG = () => { try { return typeof FIEND_DEFS !== 'undefined' && FIEND_DEFS.tsukimochi ? FIEND_DEFS.tsukimochi.RIG : null; } catch (e) { return null; } };
  const LIB = () => { try { const t = ELEM_IMPL.earth.ult.titan; return t && t.lib && t.lib.KP ? t.lib : null; } catch (e) { return null; } };
  const TG = () => (typeof TITAN_GPU !== 'undefined' && TITAN_GPU.copyOf ? TITAN_GPU : null);
  const TIER = 3, SC = 0.145;   // (v621 FB: half the old 0.29, the user's ask: about 3.6 m tall now)   // the skill's Celestial golem; metres a model unit (the skill draws ~0.1 a tile a unit: ~2.8 times; about 7 m tall: imposing, its hit areas the fight's own)
  const M_MS = 1070, M_BAND = 1071, M_ELX = 1072, M_BLD = 1073, M_CRS = 1074;
  const GOLD = '#F2B73A', MOONL = '#E2EEFF', CRES = '#FFE39A', ELIX = '#8FF5DC', SEALC = '#CFE0FF', WHITE = '#FFFFFF';
  let DT = null;   // the copy's bones and stones
  const INFO = { calls: 0, tris: 0, W: 0, H: 0, ms: 0, poseMs: 0 };
  const G = A.model('MoonTitan', () => {
    const T0 = TG(), L = LIB(); if (!T0 || !L) throw new Error('no titan'); const D = T0.copyOf(TIER); if (!D) throw new Error('no titan copy'); DT = D; const out = {};
    D.bones.forEach((b, i) => { out['b' + i] = b.mesh; });
    // the crescent carved in its brow (where the fight puts its weak point: high on its head's front), found as the head's front-top
    // above the eyes (head bone frame, the head's offset already in its mesh); it faces forward and up
    { const hb = D.bones.find(b => b.b === 'head'), ez = D.eyesP && D.eyesP.length ? Math.max(D.eyesP[0][2], D.eyesP[1][2]) + T0.HO[2] : 0; let at = [3.4, 0, 1.6];
      if (hb) { const p = hb.mesh.pos; let best = -1e9; for (let i = 0; i < p.length; i += 3) { if (Math.abs(p[i + 1]) > 0.9 || p[i + 2] < ez + 0.45) continue; const sc = p[i] * 0.75 + p[i + 2] * 0.66; if (sc > best) { best = sc; at = [p[i], 0, p[i + 2]]; } } }
      D.cresAt = [at[0] + 0.1, 0, at[2] + 0.06]; const B = GLM.builder(1), pts = [], N = 22, R1 = 1.55, R2 = 1.2, OF = 0.6;
      for (let i = 0; i <= N; i++) { const a = -2.3 + 4.6 * i / N; pts.push([Math.cos(a) * R1, Math.sin(a) * R1]); }
      for (let i = N; i >= 0; i--) { const a = -1.75 + 3.5 * i / N; pts.push([Math.cos(a) * R2 + OF, Math.sin(a) * R2]); }
      B.push([0, 1, 0], [-0.62, 0, 0.78], [0.78, 0, 0.62], [0, 0, 0]); for (let i = 0; i + 1 < N; i++) { const q = [pts[i], pts[i + 1], pts[2 * N + 1 - i - 1], pts[2 * N + 1 - i]]; B.prism(q, -0.12, 0.16, M_CRS, { b: 0.04 }); } B.pop(); out.cres = B.done(); }
    out.pestle = pestleMesh(); out.mortar = mortarMesh(); out.elix = elixMesh(); out.bould = boulderMesh();
    return out; });
  const gpu = () => !!RIG() && !!LIB() && !!TG() && G.on() && !!A.fg();
  const PKs = () => { const R0 = RIG(); return R0 ? R0.PL / 3.9 : 1; }, MKs = () => { const R0 = RIG(); return R0 ? R0.MH / 1.45 : 1; }, ZK = SC / 0.29;   // (v621 FB: the pestle's, the mortar's and the body's scale against their designs)
  /* the pestle (local: x along it from the grip toward the drum 0..PL, the drum across y): a hewn octagonal shaft with a pommel, a drum
     of moonstone with two bands of light, a crescent cut in each end */
  function pestleMesh() { const PL = 3.9, BR = 0.6, BL = 2.0, B = GLM.builder(1);   // (v621 FB: its design size; drawn at the fight's (PKs))
    B.tube([-1.05, 0, 0], [PL - 0.2, 0, 0], 0.27, 0.22, M_MS + 0.2, { seg: 8, rings: 6, cap0: 'flat', cap1: 'flat', edge: 0.5 });
    B.at([-1.05, 0, 0]); B.ell([0, 0, 0], [0.22, 0.36, 0.36], M_MS, { seg: 10, rings: 6 }); B.pop();
    for (const x of [0.15, 0.9]) { B.at([x, 0, 0]); B.tube([-0.08, 0, 0], [0.08, 0, 0], 0.3, 0.3, M_BAND, { seg: 8, cap0: 'flat', cap1: 'flat' }); B.pop(); }
    B.push([0, 1, 0], [0, 0, 1], [1, 0, 0], [PL, 0, 0]);   // the drum: its axis along the pestle's y
    B.lathe([[-BL / 2, 0.0], [-BL / 2, BR * 0.78], [-BL / 2 + 0.06, BR * 0.97], [-BL / 2 + 0.16, BR], [-BL * 0.32, BR], [-BL * 0.3, BR * 1.03, M_BAND], [-BL * 0.2, BR * 1.03, M_BAND], [-BL * 0.18, BR], [BL * 0.18, BR], [BL * 0.2, BR * 1.03, M_BAND], [BL * 0.3, BR * 1.03, M_BAND], [BL * 0.32, BR], [BL / 2 - 0.16, BR], [BL / 2 - 0.06, BR * 0.97], [BL / 2, BR * 0.78], [BL / 2, 0.0]], M_MS, { seg: 16 });
    for (const sd of [-1, 1]) { const pts = [], N = 12; for (let i = 0; i <= N; i++) { const a = -2.2 + 4.4 * i / N; pts.push([Math.cos(a) * 0.36, Math.sin(a) * 0.36]); } for (let i = N; i >= 0; i--) { const a = -1.7 + 3.4 * i / N; pts.push([Math.cos(a) * 0.28 + 0.14, Math.sin(a) * 0.28]); }
      B.push([0, 1, 0], [0, 0, 1], [1, 0, 0], [sd * BL / 2, 0, 0]); if (sd < 0) B.push([0, -1, 0], [0, 0, 1], [-1, 0, 0], [0, 0, 0]);
      for (let i = 0; i < N; i++) B.prism([pts[i], pts[i + 1], pts[2 * N + 1 - i - 1], pts[2 * N + 1 - i]], -0.02, 0.025, M_BAND + 0.2, { b: 0.01 });
      if (sd < 0) B.pop(); B.pop(); }
    B.pop(); return B.done(); }
  // the mortar (local: z up from the floor): a squat drum, its rim and bowl, two carved bands of light
  function mortarMesh() { const MR = 1.4, MRB = 1.2, MH = 1.45, B = GLM.builder(1);   // (v621 FB: its design size; drawn at the fight's (MKs))
    B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0]); B.push([0, 0, 1], [0, 1, 0], [-1, 0, 0], [0, 0, 0]);   // (lathe about z: x the height)
    const lp = (z, f) => [z, MRB + (MR - MRB) * (z / MH) * f];
    B.lathe([[0.0, 0.0], [0.0, MRB * 0.98], [0.06, MRB * 1.03], lp(0.26, 1).concat([M_MS]), [0.27, lp(0.27, 1)[1] + 0.03, M_BAND], [0.36, lp(0.36, 1)[1] + 0.03, M_BAND], lp(0.37, 1), lp(MH - 0.48, 1), [MH - 0.47, lp(MH - 0.47, 1)[1] + 0.03, M_BAND], [MH - 0.38, lp(MH - 0.38, 1)[1] + 0.03, M_BAND], lp(MH - 0.37, 1), [MH - 0.08, MR * 1.02], [MH, MR * 0.98], [MH + 0.02, MR * 0.86], [MH - 0.04, MR * 0.78], [MH - 0.3, MR * 0.7], [MH - 0.62, MR * 0.45], [MH - 0.72, 0.0]], M_MS, { seg: 28 });
    B.pop(); B.pop(); return B.done(); }
  // the elixir: a lens of glowing liquid (scaled up into a dome as it swells), its own direction in its attributes
  function elixMesh() { const B = GLM.builder(1); B.ell([0, 0, 0], [1, 1, 1], M_ELX, { seg: 22, rings: 8, th1: Math.PI / 2 }); return B.done(); }
  // a moon boulder: a lumpy rock, its surface pushed in and out
  function boulderMesh() { const B = GLM.builder(1), h = (x, y, z) => Y.n3(x * 2.1 + 3, y * 2.1, z * 2.1) * 0.6 + Y.n3(x * 5 + 1, y * 5, z * 5) * 0.25;
    B.surf((u, v) => { const th = u * TAU, ph = v * Math.PI, x = Math.sin(ph) * Math.cos(th), y = Math.sin(ph) * Math.sin(th), z = Math.cos(ph), r = 0.82 + 0.3 * (h(x, y, z) - 0.45); return [x * r, y * r, z * r * 0.94]; }, 28, 16, () => M_BLD, { e: (u, v) => v, a: (u, v) => u });
    return B.done(); }

  /* ---------- the poses: 20k2j's key poses and rig, blended from the fight's state ---------- */
  let PS = null;
  function poses(L) { if (PS) return PS; const KP = L.KP, both = L.both, legs = L.legs, set = (o, kv) => { for (const k in kv) { if (k[0] === '*') both(o, k.slice(1), kv[k]); else if (k[0] === '~') legs(o, k.slice(1), kv[k]); else o[k] = kv[k]; } return o; };
    PS = {
      CROUCH: set(KP({}), { lean: 0.8, hipP: 0.24, hP: -0.66, '~sw': 0.64, '~kn': 1.32, '~ab': 0.2, '*sw': 0.5, '*ab': 0.38, '*el': 1.2, '*cu': 1 }),
      AIR: set(KP({}), { lean: 0.22, hipP: -0.05, hP: -0.6, '~sw': 0.78, '~kn': 1.5, '~ab': 0.16, '*sw': 2.3, '*ab': 0.32, '*el': 0.55, '*cu': 1 }),
      FALL: set(KP({}), { lean: 0.38, hipP: 0.05, hP: -0.5, '~sw': 0.35, '~kn': 0.55, '~ab': 0.22, '*sw': 2.6, '*ab': 0.25, '*el': 0.35, '*cu': 1 }),
      STUCK: set(KP({}), { lean: 0.55, hipP: 0.22, hP: 0.3, rz: -0.1, '~sw': 0.62, '~kn': 1.15, '~ab': 0.3, '*sw': 1.0, '*ab': 0.22, '*el': 0.2, '*cu': 1 }),   // (knelt deep, its chest and crescent to the front, the fists driven down before it)
      CURL: set(KP({}), { lean: 1.25, hipP: 0.5, hP: 0.5, rz: -0.4, '~sw': 1.02, '~kn': 1.85, '~ab': 0.3, '*sw': 2.15, '*ab': -0.28, '*el': 2.05, '*tw': 0.75, '*cu': 1 }),
      REEL: set(KP({}), { lean: 0.5, hipP: 0.14, hP: 0.36, rx: -0.32, lLsw: 0.12, lLkn: 0.75, lRsw: 0.5, lRkn: 0.95, '*sw': 0.45, '*ab': 0.7, '*el': 0.9, '*cu': 0.4 }),   // (staggered forward, its head hung and its brow to the front: the crescent where the fight strikes it)
      SLUMP: set(KP({}), { lean: 0.62, hipP: 0.2, hP: 0.32, rz: -0.15, '~sw': 0.55, '~kn': 1.0, '~ab': 0.26, '*sw': 0.12, '*ab': 0.52, '*el': 0.35, '*cu': 0.3 }),
      POUND: set(KP({}), { lean: 0.62, hipP: 0.16, hP: -0.35, '~sw': 0.3, '~kn': 0.6 }) };
    return PS; }
  const AK = ['sw', 'ab', 'tw', 'el', 'wp', 'wr', 'cu'];
  const angN = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
  /* two-bone IK for an arm: the fist (the wrist straight, the hand closed: its middle 3.8 units on along the forearm) on a target t
     (model space); the elbow's turn tw kept; the swing's two solutions, the nearer the last one's (prev) */
  function armIK(Q, D, chest, q, s, t, tw, prev) {
    const LU = D.LU, LF = D.LF + 3.8, C = chest.R, sh = vadd(chest.t, GK.mv(C, [D.SHX, q * D.SHY, D.SHZ])), dw = vsub(t, sh);
    let w = [C[0] * dw[0] + C[3] * dw[1] + C[6] * dw[2], C[1] * dw[0] + C[4] * dw[1] + C[7] * dw[2], C[2] * dw[0] + C[5] * dw[1] + C[8] * dw[2]];
    const d0 = vlen(w), d = Math.min(LU + LF - 0.05, Math.max(LF - LU + 0.3, d0)); if (d0 > 1e-6) w = vmul(w, d / d0); else w = [0, 0, -d];
    const ce = (LU * LU + LF * LF - d * d) / (2 * LU * LF), el = Math.PI - Math.acos(Math.max(-1, Math.min(1, ce)));
    const v = [LF * Math.sin(el), 0, -LU - LF * Math.cos(el)], ct = Math.cos(q * tw), st = Math.sin(q * tw), u = [ct * v[0] - st * v[1], st * v[0] + ct * v[1], v[2]];
    const rho = Math.hypot(u[0], u[2]) || 1e-6, phi = Math.atan2(u[2], u[0]), x = Math.max(-1, Math.min(1, w[0] / rho)), ac = Math.acos(x);
    let best = null; for (const a of [phi + ac, phi - ac]) { const sw = angN(-a), sc = Math.abs(angN(sw - prev)); if (!best || sc < best.sc) best = { a, sw, sc }; }
    const a = best.a, ca = Math.cos(a), sa = Math.sin(a), p = [ca * u[0] + sa * u[2], u[1], -sa * u[0] + ca * u[2]], b = angN(Math.atan2(w[2], w[1]) - Math.atan2(p[2], p[1]));
    Q['a' + s + 'sw'] = best.sw; Q['a' + s + 'ab'] = q * b; Q['a' + s + 'tw'] = tw; Q['a' + s + 'el'] = el; Q['a' + s + 'wp'] = 0; Q['a' + s + 'wr'] = 0; Q['a' + s + 'cu'] = 1;
    return d0 <= LU + LF + 0.6; }
  // world (fight) <-> model: the titan's base B (x, y, z) turned by yaw, SC metres a unit
  const toModel = (p, Bs, yaw) => { const dx = (p[0] - Bs[0]) / SC, dy = (p[1] - Bs[1]) / SC, dz = (p[2] - Bs[2]) / SC, c = Math.cos(yaw), s = Math.sin(yaw); return [c * dx + s * dy, -s * dx + c * dy, dz]; };
  const toWorld = (p, Bs, yaw) => { const c = Math.cos(yaw), s = Math.sin(yaw); return [Bs[0] + (c * p[0] - s * p[1]) * SC, Bs[1] + (s * p[0] + c * p[1]) * SC, Bs[2] + p[2] * SC]; };
  /* the whole pose from the fight: { Q (the rig's parameters), B (the bones), yaw, Bs (the base, world), P (the fight's pose), Pp (the
     pestle: grip, head, d, ax; world), held (0..1), glow, eye, cres } */
  function titanPose(FX, m, M) {
    const L = LIB(), R0 = RIG(), S = poses(L), D = L.D0, P = R0.pose(m, M), bt = M.bt || 0, stun = m.stunT > 0, kind = M.stunKind;
    const st = M.mt || (M.mt = { prev: { L: 0.5, R: 0.5 }, flash: 0, gather: 0, lastT: bt, last: {}, pound: 0 }), dt = Math.max(0, Math.min(0.1, bt - st.lastT)); st.lastT = bt;
    let Q = L.idlePose(bt * 1.05); const mix = (o, u) => { if (u > 0.004) Q = L.blendP(Q, o, Math.min(1, u)); };
    const alt = Math.max(0, M.alt || 0), air = sstep(0.25, 1.8, alt), fallK = (M.altV || 0) < -1 ? 1 : 0;
    mix(S.CROUCH, cl(M.crouch || 0));
    mix(fallK ? S.FALL : S.AIR, air);
    const es = cl(M.earStuck || 0), sk = cl(M.stagK || 0), cu = cl(M.curl || 0);
    mix(S.STUCK, es);
    if (kind === 'cracked') mix(S.REEL, sk * (stun ? 1 : 0.6));
    if (kind === 'exposed') mix(S.SLUMP, sk);
    mix(S.CURL, cu);
    if (m.act === 'brew' || m.act === 'mochi') mix(S.POUND, 0.5 * cl(M.ps || 0) + 0.2);
    const rc = M.recoil || 0, ln = M.lean || 0;
    Q.lean += ln * 0.55 - rc * 0.38; Q.hP += -rc * 0.32 - (M.ouch || 0) * 0.5; Q.rx -= rc * 1.1; Q.hipP -= rc * 0.08;
    // the head: it turns ahead of the body to the pet (the fight's look), a sly tilt; dizzy it lolls
    Q.hY += cl((M.look || 0) / 0.5 * 0.5 + 0.5) * 1.1 - 0.55; Q.roll += (M.tilt || 0) * 0.45;
    const dz = (M.dizzy || 0) * (stun ? 1 : 0); if (dz > 0.02) { Q.hY += 0.38 * Math.sin(bt * 2.2) * dz; Q.roll += 0.07 * Math.sin(bt * 2.2 + 1.2) * dz; Q.hP += 0.12 * dz; Q.tw += 0.08 * Math.sin(bt * 1.7) * dz; }
    // the lunge of a pestle slam: a stride
    const Sl = M.sl; if (Sl && Sl.lunge > 0 && (Sl.state === 'slam' || Sl.state === 'stuck' || Sl.state === 'pull')) { const k = Sl.state === 'pull' ? 1 - cl((Sl.age - Sl.t3) / 0.36) : Sl.state === 'slam' ? cl((Sl.age - Sl.t1) / 0.17) : 1, g = Math.min(1, Sl.lunge / 2) * k; Q.lLsw += 0.55 * g; Q.lLkn += 0.35 * g; Q.lRsw -= 0.35 * g; Q.lRkn += 0.2 * g; Q.hipP += 0.12 * g; }
    /* (v621 FB) the walk (the skill's walk cycle, made heavy: the body drops onto each footfall and rises between, leaning into its
       stride), the idle's slow weight shift from foot to foot, a turn's footwork (one foot lifts and swings round while the hips tilt off
       it; the weight landing on each footfall), the upper body twisted ahead of the feet toward its heading (hips, chest, then the head
       leading), leaning into the turn; the pestle's wind-up: rocked back on its loaded rear leg, coiled, then released in the strike */
    const hdB = M.hd == null ? Math.PI / 2 : M.hd, fyaw = M.fy == null ? hdB : M.fy, twk = angN(hdB - fyaw), wv = M.hdW || 0, wk = cl(M.wk || 0);
    if (wk > 0.004) { const ph = (((M.wph || 0) % 1) + 1) % 1, W = L.walkPose(ph, 1), ff = Math.pow(0.5 + 0.5 * Math.cos(TAU * 2 * (ph - 0.27)), 3);
      for (const k in W) if (k[0] === 'l' && (k[1] === 'L' || k[1] === 'R')) Q[k] += (W[k] - L.BASE[k]) * wk;
      for (const k of ['ry', 'hipR', 'roll', 'tw', 'hipY']) Q[k] += W[k] * wk * (k === 'ry' ? 0.5 : 1);
      Q.rz += wk * (0.35 - 0.9 * ff); Q.lean += wk * (0.1 + 0.05 * ff); Q.hP += wk * 0.1 * ff; Q.hipP += wk * 0.05; }
    { const id = 1 - wk, sw = Math.sin(bt * 0.55); Q.hipR += id * 0.035 * sw; Q.roll -= id * 0.03 * sw; Q.lLkn += id * 0.06 * Math.max(0, -sw); Q.lRkn += id * 0.06 * Math.max(0, sw); }
    const Sp = M.stp; if (Sp) { const u = cl(Sp.t / Math.max(0.05, Sp.dur)), lift = Math.sin(Math.PI * u), q = Sp.side, sd = q > 0 ? 'L' : 'R';
      Q['l' + sd + 'kn'] += 0.95 * lift; Q['l' + sd + 'sw'] += 0.28 * lift; Q['l' + sd + 'ab'] += 0.12 * lift; Q['l' + sd + 'fp'] -= 0.15 * lift;
      Q['l' + (q > 0 ? 'R' : 'L') + 'kn'] += 0.18 * lift; Q.hipR += q * 0.07 * lift; Q.roll -= q * 0.05 * lift; Q.lean += 0.05 * lift; }
    { const fl = M.fall || 0; Q.rz -= 0.7 * fl * fl; Q.lean += 0.05 * fl; Q.hP += 0.06 * fl; }
    Q.hipY += twk * 0.45; Q.tw += twk * 0.35; Q.hY += twk * 0.2 + Math.max(-0.25, Math.min(0.25, wv * 0.12)); Q.roll -= Math.max(-0.12, Math.min(0.12, wv * 0.05)); Q.lean += Math.min(0.08, Math.abs(wv) * 0.03);
    if (Sl && Sl.state === 'shown') { const k = sstep(0, 1, cl((M.pr || 0) * 1.1)); Q.lean -= 0.24 * k; Q.hipP -= 0.08 * k; Q.lLkn += 0.22 * k; Q.lRkn += 0.4 * k; Q.lRsw -= 0.18 * k; Q.tw += 0.2 * k * (R0.PSIDE || 1); Q.rz -= 0.4 * k; }
    if (Sl && Sl.state === 'slam') { const u = cl((Sl.age - Sl.t1) / (0.17 + (Sl.lunge || 0) * 0.03)); Q.tw -= 0.25 * u * (R0.PSIDE || 1); Q.rz -= 0.8 * u * u; }
    // its height: the fight's; nothing sinks below the floor but the fists
    /* (the golem leans: its chest and head well forward of its feet; its base set back BACK metres so its body stands over the fight's
       body and its brow near the fight's head: the hit areas stay the fight's own) */
    const yaw = fyaw, BACK = 1.25 * SC / 0.235, Bs = [P.B.x - Math.cos(hdB) * BACK, P.B.y - Math.sin(hdB) * BACK,   // (v621 FB: the model's root (its feet) turned to the feet's heading, set back along the body's)
      alt < 0.01 ? Math.min(0, M.alt || 0) * 0.6 : alt];
    // the hands: on the pestle (IK) unless stunned or curled up (then the pestle stands planted beside it), else the pose's own arms
    const free = Math.max(es, cu, sk * (stun ? 1 : 0)), held = 1 - cl(free * 1.25), Pp = R0.pestle(m, M, P);
    const B0 = L.rig(Q, D), ch = B0.chest;
    if (held > 0.01) { const Q2 = Object.assign({}, Q), tL = toModel(Pp.grip, Bs, yaw), tR = toModel(vadd(Pp.grip, vmul(Pp.d, 0.85)), Bs, yaw);
      armIK(Q2, D, ch, 1, 'L', tL, 0.25, st.prev.L); st.prev.L = Q2.aLsw;
      const reach = armIK(Q2, D, ch, -1, 'R', tR, 0.3, st.prev.R); if (reach) st.prev.R = Q2.aRsw; else for (const k of AK) Q2['aR' + k] = Q['aR' + k];
      for (const s of ['L', 'R']) for (const k of AK) { const a = Q['a' + s + k], b = Q2['a' + s + k]; Q['a' + s + k] = k === 'sw' || k === 'ab' || k === 'tw' ? a + angN(b - a) * held : a + (b - a) * held; } }
    // stuck: the fists driven into the regolith before it
    if (es > 0.01) { const Q2 = Object.assign({}, Q), cf = Math.cos(yaw), sf = Math.sin(yaw), at = (u, v, z) => [Bs[0] + cf * u - sf * v, Bs[1] + sf * u + cf * v, z];
      armIK(Q2, D, ch, 1, 'L', toModel(at(2.9 * ZK, 1.5 * ZK, -0.45 * ZK), Bs, yaw), 0.15, Q.aLsw); armIK(Q2, D, ch, -1, 'R', toModel(at(2.9 * ZK, -1.5 * ZK, -0.45 * ZK), Bs, yaw), 0.15, Q.aRsw);
      for (const s of ['L', 'R']) for (const k of AK) { const a = Q['a' + s + k], b = Q2['a' + s + k]; Q['a' + s + k] = k === 'sw' || k === 'ab' || k === 'tw' ? a + angN(b - a) * es : a + (b - a) * es; } }
    const B = L.rig(Q, D);
    /* stunned (stuck, reeling, exposed): the crescent on its brow laid exactly over the fight's weak point (where the pet strikes:
       the screen's x and y - z), the whole titan stepping there over ~0.25 s and back after; the weak point itself never moves */
    { const want = stun && kind ? 1 : 0; st.al = st.al == null || dt <= 0 ? want : st.al + (want - st.al) * Math.min(1, dt * (want ? 10 : 3));
      if (st.al > 0.001 && DT && DT.cresAt) { const b = B.head, w = GK.mv(GK.rz(yaw), vadd(b.t, GK.mv(b.R, DT.cresAt))), c = P.cres;
        const qx = Bs[0] + w[0] * SC, qy = Bs[1] + (w[1] - w[2]) * SC - Bs[2]; Bs[0] += (c[0] - qx) * st.al; Bs[1] += ((c[1] - c[2]) - qy) * st.al; } }
    // the light in its fractures: gathering for a leap, a swing's arms, a flash on every impact
    const lp = M.lp, S2 = M.sl, last = st.last;
    if (S2 && S2.state === 'stuck' && last.sl !== 'stuck') st.flash = 1; if (lp && lp.state === 'rise' && last.lp !== 'rise') st.flash = Math.max(st.flash, 0.6);
    if (!lp && last.lp === 'air') st.flash = 1; if (M.hop && M.hop.landed && !last.hopL) st.flash = Math.max(st.flash, 0.45);
    if (M.mc && M.mc.spawned && !last.mc1) st.flash = Math.max(st.flash, 0.8); if (M.mc && M.mc.two && !last.mc2) st.flash = Math.max(st.flash, 0.8);
    const bw = M.bw, cyc = bw && bw.last; if (bw && cyc !== last.cyc && cyc != null) st.pound = 1;
    last.sl = S2 && S2.state; last.lp = lp && lp.state; last.hopL = !!(M.hop && M.hop.landed); last.mc1 = !!(M.mc && M.mc.spawned); last.mc2 = !!(M.mc && M.mc.two); last.cyc = cyc;
    st.flash = Math.max(0, st.flash - dt * 1.6); st.pound = Math.max(0, st.pound - dt * 3.2);
    const gather = lp && lp.state === 'crouch' ? cl(lp.age / Math.max(0.1, lp.crouch)) : 0; st.gather += (gather - st.gather) * Math.min(1, dt * 8);
    const ev = M.evil || 0, swing = cl(M.pr || 0) * (m.act === 'pestle' ? 1 : 0.5), dim = stun ? 0.15 : 1, f = st.flash, base = 0.06 + 0.12 * ev;
    const glow = { chest: (base + 0.55 * st.gather + 0.6 * f) * dim, sh: (base + 0.5 * swing + 0.45 * f + 0.3 * st.pound) * dim, arm: (base + 0.75 * swing + 0.6 * f + 0.6 * st.pound) * dim, fist: (base + 0.8 * swing + 0.8 * f + 0.7 * st.pound) * dim, leg: (base * 0.6 + 0.7 * st.gather + 0.5 * f) * dim };
    const eye = stun ? 0.45 + 0.25 * Math.sin(bt * 9) * dz : 0.85 + 0.15 * ev;
    // the crescent: bared (the fight's weak point is on) it burns; a blow flares it
    const bare = stun && FX.S.weak && FX.S.weak.crescent && !FX.S.weak.crescent.dead ? 1 : 0;
    const cres = { k: 0.3 + 0.25 * ev + bare * (0.9 + 0.25 * Math.sin(bt * 5)) + (M.cresHit || 0) * 1.2 + 0.4 * f * (1 - bare), hit: M.cresHit || 0 };
    return { Q, B, yaw, Bs, P, Pp, held, glow, eye, cres, seal: M.seal || 0, curl: cu, stun, dz };
  }
  // the pestle's transform: held (the fight's) or planted upright in the floor at its side, between
  function pestleXf(T, M) { const R0 = RIG(), Pp = T.Pp, w = 1 - T.held; let o = Pp.grip, d = Pp.d, ax = Pp.ax;
    if (w > 0.01) { const cf = Math.cos(T.yaw), sf = Math.sin(T.yaw), side = R0.PSIDE || 1, gx = T.Bs[0] + (cf * 0.9 - sf * side * 2.7) * ZK, gy = T.Bs[1] + (sf * 0.9 + cf * side * 2.7) * ZK, dd = vnrm([0.12 * cf, 0.12 * sf, -1]), og = [gx - dd[0] * R0.PL, gy - dd[1] * R0.PL, R0.BR - dd[2] * R0.PL];   // (planted drum down, resting on the floor, its shaft up)
      const ag = vnrm(vcross(dd, [-sf, cf, 0])); o = K.vlerp ? K.vlerp(o, og, w) : vadd(vmul(o, 1 - w), vmul(og, w)); d = vnrm(vadd(vmul(d, 1 - w), vmul(dd, w))); ax = vnrm(vadd(vmul(ax, 1 - w), vmul(vlen(ag) > 0.5 ? ag : ax, w))); }
    const z = vnrm(vcross(d, ax)), y = vnrm(vcross(z, d)); return { R: M3(d, y, z), o }; }

  /* ---------- the items of a frame ---------- */
  const OCCL = [];
  function items(FX, m, M, T, o) { const D = DT, ME = G.MESH, ox = m.x, oy = m.y, Rh = GK.rz(T.yaw), list = [], occ = OCCL; occ.length = 0; const fl2 = o.flash ? 1 : 0;
    const W3 = p => { const w = GK.mv(Rh, p); return [T.Bs[0] - ox + w[0] * SC, T.Bs[1] - oy + w[1] * SC, T.Bs[2] + w[2] * SC]; };
    for (let i = 0; i < D.bones.length; i++) { const bn = D.bones[i], b = T.B[bn.b]; if (!b) continue; const Rw = GK.mm(Rh, b.R), gl = T.glow[bn.reg] || 0, g2 = bn.b === 'head' ? T.eye : 0;
      list.push({ mesh: ME['b' + i], R: M3([Rw[0], Rw[3], Rw[6]], [Rw[1], Rw[4], Rw[7]], [Rw[2], Rw[5], Rw[8]]), o: W3(b.t), sc: [SC, SC, SC], glow: gl, glow2: g2 + fl2 * 0.3, spill: T.glow.chest > 0.5 ? 1 : 0, wear: 1 }); }
    // the crescent on the chest
    { const b = T.B.head, Rw = GK.mm(Rh, b.R), p = vadd(b.t, GK.mv(b.R, D.cresAt)); list.push({ mesh: ME.cres, R: M3([Rw[0], Rw[3], Rw[6]], [Rw[1], Rw[4], Rw[7]], [Rw[2], Rw[5], Rw[8]]), o: W3(p), sc: [SC, SC, SC], glow: T.cres.k, glow2: Math.min(1, T.cres.hit + fl2 * 0.3), wear: 0.5, outline: false }); }
    // soft shadows and occlusion between its parts: the chest, the hips, the head, the fists
    const oc = (p, r) => { const w = W3(p); occ.push([w[0], w[1], w[2], r * SC]); };
    oc(vadd(T.B.chest.t, GK.mv(T.B.chest.R, [1.5, 0, 4.5])), 6.2); oc(T.B.hips.t, 4.6); oc(vadd(T.B.head.t, GK.mv(T.B.head.R, [1.5, 0, 0.35])), 2.6);
    for (const s of ['L', 'R']) { const h = T.B['hand' + s]; oc(vadd(h.t, GK.mv(h.R, [0, 0, -3.8])), 2.0); }
    // the pestle
    { const X = pestleXf(T, M); const pk = PKs(); list.push({ mesh: ME.pestle, R: X.R, o: [X.o[0] - ox, X.o[1] - oy, X.o[2]], sc: [pk, pk, pk], glow: 0.35 + 0.65 * (T.glow.fist || 0) + (M.mtPestHit || 0), glow2: fl2 * 0.2, wear: 0.3 }); }
    return list; }
  function mortarItems(FX, M, ox, oy, list) { const R0 = RIG(), mo = R0.mortarP(FX), sw = M.swell || 0, hitK = M.mortHit || 0, k = 1 + sw * 0.06 + hitK * 0.03, el = M.elix || 0, ME = G.MESH, I = K.I3(), mk = MKs();
    list.push({ mesh: ME.mortar, R: I, o: [mo.x - ox, mo.y - oy, 0], sc: [k * mk, k * mk, (1 + sw * 0.04) * mk], glow: 0.45 + 0.6 * el + hitK * 0.8, spill: cl(M.crack || 0), glow2: hitK * 0.5, wear: 0.62 });
    const lv = 0.25 + el * 0.75, er = R0.MR * 0.78 * k * (0.82 + el * 0.16), ez = R0.MH * (1 + sw * 0.04) + (-0.62 + 0.5 * lv) * mk, dome = 0.04 + sw * 0.75;
    list.push({ mesh: ME.elix, R: I, o: [mo.x - ox, mo.y - oy, ez], sc: [er, er, dome], glow: 0.9 + el * 1.1 + sw * 0.7, spill: sw, wear: 0.5, outline: false });
    return mo; }

  /* ---------- drawing ---------- */
  let LASTT = null;
  function draw(c, FX, m, X, Y0, T, t) { if (!gpu()) return false; const M = FX.mem; if (!M || !DT) return false; let TP, list;
    try { const t0 = nowMs(); TP = titanPose(FX, m, M); M.mtLast = TP; list = items(FX, m, M, TP, { flash: m.flash > 0 }); INFO.poseMs = +(INFO.poseMs * 0.9 + (nowMs() - t0) * 0.1).toFixed(2); } catch (e) { G.fail(); if (typeof console !== 'undefined') console.warn('MoonTitan: pose', e); return false; }
    const alt = TP.Bs[2], TN = RiftFiend.TN, ox = m.x, oy = m.y;
    // the mortar: with the titan when they are near, else a pass of its own
    const R0 = RIG(), mo = R0.mortarP(FX), near = Math.hypot(TP.Bs[0] - mo.x, TP.Bs[1] - mo.y) < 5.5 && alt < 3;   // (one pass for both, as before)
    let ok = false;
    try {
      if (TN && TN.groundShadow) { const g = [X + (TP.Bs[0] - ox) * T, Y0 + (TP.Bs[1] - oy) * T], sa = cl(1 - alt / 4); if (sa > 0.02) TN.groundShadow(c, g[0] + T * 0.15, g[1] + T * 0.2, T * 1.9, T * 1.1, alt, 0.5 * sa); TN.groundShadow(c, X + (mo.x - ox) * T + T * 0.12, Y0 + (mo.y - oy) * T + T * 0.18, T * 1.05, T * 0.62, 0, 0.45); }
      if (!near) { const L2 = []; mortarItems(FX, M, ox, oy, L2); MN.draw(c, X, Y0, T, L2, { light: 'crater', t: M.bt || t, clip: -0.02 }, G, null); } else mortarItems(FX, M, ox, oy, list);
      if (alt <= 26) ok = MN.draw(c, X, Y0, T, list, { light: 'crater', t: M.bt || t, flash: m.flash > 0 ? 1 : 0, occ: OCCL, clip: -0.03, outlineBias: 0.002 }, G, INFO); else ok = true;
    } catch (e) { G.fail(); if (typeof console !== 'undefined') console.warn('MoonTitan: draw', e); }
    if (!ok) return false;
    if (alt <= 26) glows(c, FX, m, M, TP, X, Y0, T, t);
    return true; }
  // its light on the painter: the fractures' bloom (the skill's), the crescent, the eyes, the elixir, the brood's moonstone sheen, the dizzy moons
  function glows(c, FX, m, M, TP, X, Y0, T, t) { const F = A.fg(), TGo = TG(); if (!F) return; const ox = m.x, oy = m.y, Rh = GK.rz(TP.yaw), bt = M.bt || t, D = DT;
    const scr = p => { const w = GK.mv(Rh, p); return [X + (TP.Bs[0] - ox + w[0] * SC) * T, Y0 + (TP.Bs[1] - oy + w[1] * SC - TP.Bs[2] - w[2] * SC) * T]; };
    const SG = [], PD = MN.PD;
    for (const bn of D.bones) { const g = TP.glow[bn.reg] || 0, sg = bn.sg; if (!sg || !sg.length || g < 0.04) continue; const b = TP.B[bn.b], Rw = GK.mm(Rh, b.R);
      for (let i = 0; i < sg.length; i += 11) { const kd = sg[i + 9], a0 = kd === 2 ? 0.2 + 0.8 * g : g, nx = sg[i + 6], ny = sg[i + 7], nz = sg[i + 8], fw = (Rw[3] * nx + Rw[4] * ny + Rw[5] * nz) * PD[1] + (Rw[6] * nx + Rw[7] * ny + Rw[8] * nz) * PD[2], f = sstep(-0.05, 0.35, fw); if (f * a0 < 0.03) continue;
        const p0 = scr(vadd(b.t, GK.mv(b.R, [sg[i], sg[i + 1], sg[i + 2]]))), p1 = scr(vadd(b.t, GK.mv(b.R, [sg[i + 3], sg[i + 4], sg[i + 5]]))); SG.push(p0[0], p0[1], p1[0], p1[1], a0 * f, kd, sg[i + 10]); } }
    const Q = F.begin(c, null);
    try {
      if (TGo && SG.length) TGo.bloom(Q, { seams: SG, unit: SC * T }, lowFx() ? 0.6 : 0.85, bt, TP.glow.chest > 0.5 ? 1 : 0);
      // the crescent's light
      { const b = TP.B.head, p = scr(vadd(b.t, GK.mv(b.R, D.cresAt))), k = TP.cres.k, fw = GK.mv(GK.mm(Rh, b.R), [0.78, 0, 0.62]), vis = sstep(-0.35, 0.25, fw[1] * PD[1] + fw[2] * PD[2]);
        if (k * vis > 0.03) { Q.glow(p[0], p[1], T * (0.9 + 0.6 * k) * 0.6, CRES, Math.min(0.9, 0.3 * k) * vis); Q.glow(p[0], p[1], T * 0.32, '#FFF8E0', Math.min(0.85, 0.32 * k) * vis);
          if (TP.stun && k > 0.9) { const pu = 0.5 + 0.5 * Math.sin(bt * 6); Q.ring(p[0], p[1], T * (0.75 + 0.2 * pu) * 0.6, CRES, 0.45 + 0.3 * pu, T * 0.08); } } }   // (bared: a pulsing ring of its light, the weak point read at a glance)
      // the eyes
      { const hd = TP.B.head, HO = TGo ? TGo.HO : [1.5, 0, 0.35], EX = TGo ? TGo.EYEX : 0.85; for (const e of DT.eyesP || []) { const p = scr(vadd(hd.t, GK.mv(hd.R, [e[0] + HO[0] + EX + 0.2, e[1] + HO[1], e[2] + HO[2]]))); Q.glow(p[0], p[1], T * 0.2, '#B4F2A6', 0.4 * TP.eye); } }
      // the elixir's glow over the mortar, swelling as it brews
      { const mo = RIG().mortarP(FX), el = M.elix || 0, sw = M.swell || 0, mx = X + (mo.x - ox) * T, my = Y0 + (mo.y - oy - RIG().MH) * T; Q.glow(mx, my, T * (0.8 + sw * 0.5), ELIX, 0.12 + el * 0.32 + sw * 0.18); if ((M.crack || 0) > 0.05) Q.glow(mx, my + T * 0.37, T * 1.0, ELIX, 0.3 * M.crack); }
      // the brood: a moonstone sheen crawling over the curled titan
      if (TP.seal > 0.02) { const q = scr(vadd(TP.B.chest.t, GK.mv(TP.B.chest.R, [1.5, 0, 4.0]))); Q.glow(q[0], q[1], T * 2.3, SEALC, TP.seal * (0.12 + 0.05 * Math.sin(bt * 3)));
        for (let i = 0; i < 6; i++) { const a = bt * 0.7 + i * 2.1, r = (0.4 + 0.5 * ((i * 0.37) % 1)) * T * 1.4; Q.star(q[0] + Math.cos(a) * r, q[1] + Math.sin(a * 1.3) * r * 0.7, T * (0.12 + 0.07 * Math.sin(bt * 5 + i)), TP.seal * (0.5 + 0.5 * Math.sin(bt * 7 + i)), WHITE); } }
      // dizzy: little moons and stars circling over its head
      if (TP.dz > 0.4 && m.stunT > 0) { const q = scr(vadd(TP.B.head.t, GK.mv(TP.B.head.R, [1.5, 0, 3.6]))); for (let i = 0; i < 4; i++) { const a = bt * 3.2 + i * TAU / 4, x = q[0] + Math.cos(a) * T * 0.85, y = q[1] + Math.sin(a) * T * 0.22; Q.glow(x, y, T * 0.22, i % 2 ? WHITE : CRES, 0.55); Q.star(x, y, T * 0.15, 0.95, i % 2 ? WHITE : '#FFF4C8'); } }
    } finally { F.flush(c); } }

  /* ---------- the fall: stone by stone (the skill's crumble), the rubble settling ---------- */
  function drawHusk(c, FX, p, X, Y0, T, t) { if (!gpu() || !p.TP) return false; const TP = p.TP, D = DT, ME = G.MESH, cr = Math.max(0, t - p.t0), Rh = GK.rz(TP.yaw), list = [], ox = p.x, oy = p.y;
    const sw = SC; for (let i = 0; i < D.bones.length; i++) { const bn = D.bones[i], b = TP.B[bn.b]; if (!b) continue; const Rw = GK.mm(Rh, b.R);
      for (const q of bn.parts) { const Pt = q.Pt, u = cl((cr - (Pt.cd || 0)) / 0.85), e = u * u, pm = vadd(b.t, GK.mv(b.R, q.c)), wc = GK.mv(Rh, pm); wc[2] += TP.Bs[2] / SC;
        const out = vnrm([wc[0] + 1e-3, wc[1], 0]), ex = 1 - Math.pow(1 - u, 2), rest = Math.max(0.4, Pt.rest || 1), lt = cr - (Pt.cd || 0) - 0.85, bnc = u >= 1 ? Math.sin(cl(lt / 0.3) * Math.PI) * 0.6 * (1 - cl(lt / 0.3)) : 0;
        const pz = lerp(wc[2], rest, e) + bnc - 3.2 * sstep(1.8, 3.4, cr), px = wc[0] + ((Pt.cdx || 0) * 0.45 + out[0] * 2.2) * ex, py = wc[1] + ((Pt.cdy || 0) * 0.45 + out[1] * 2.2) * ex;
        const Rc = GK.axisR(Pt.cax || [1, 0, 0], (Pt.cang || 0.5) * 1.7 * ex), Rw2 = GK.mm(Rc, Rw), off = GK.mv(Rw2, q.c);
        list.push({ mesh: ME['b' + i], R: M3([Rw2[0], Rw2[3], Rw2[6]], [Rw2[1], Rw2[4], Rw2[7]], [Rw2[2], Rw2[5], Rw2[8]]), o: [TP.Bs[0] - ox + (px - off[0]) * sw, TP.Bs[1] - oy + (py - off[1]) * sw, (pz - off[2]) * sw], sc: [sw, sw, sw], first: q.first, cnt: q.cnt, glow: 0.4 * (1 - u), glow2: q.eye ? Math.max(0, 1 - cr * 1.5) : 0, fx: sstep(2.4, 3.6, cr) * 0.6, wear: 1 }); } }
    { const X2 = pestleXf(Object.assign({}, TP, { held: 0 }), FX.mem || {}), pk = PKs(); list.push({ mesh: ME.pestle, R: X2.R, o: [X2.o[0] - ox, X2.o[1] - oy, X2.o[2] - 1.4 * pk * sstep(0.3, 1.2, cr)], sc: [pk, pk, pk], glow: 0.2, wear: 0.3 }); }
    const al = 1 - sstep(4.2, 5.4, cr); try { MN.draw(c, X, Y0, T, list, { light: 'crater', t: (FX.mem && FX.mem.bt) || t, clip: -0.02, alpha: al }, G, INFO); } catch (e) { G.fail(); return false; }
    const F = A.fg(); if (F && cr < 1.2) { const Q = F.begin(c, null); try { const q = [X + (TP.Bs[0] - ox) * T, Y0 + (TP.Bs[1] - oy - 1.6) * T]; Q.glow(q[0], q[1], T * 2.0, GOLD, 0.35 * (1 - cr / 1.2)); } finally { F.flush(c); } }
    return true; }
  function ending(FX, m) { if (!gpu()) return null; const M = FX.mem; let TP = M.mtLast; try { TP = TP || titanPose(FX, m, M); } catch (e) { return null; }
    const R0 = RIG(); FX.noParts && FX.noParts(); for (const k of ['crescent', 'mortar', 'pestle']) if (FX.S.weak[k]) FX.weak(k, 0, 0, 0, 0, false); FX.S.tele.forEach(s => { s.dmg = 0; s.fn = null; s.done = true; });
    const p = { kind: 'titanHusk', x: m.x, y: m.y + 0.05, TP: { yaw: TP.yaw, B: TP.B, Bs: TP.Bs.slice(), Pp: TP.Pp, held: 0 }, t0: null };   // (t0: its first frame drawn)
    FX.S.props.push(p); M.mtHusk = p; impact(FX, m.x, m.y, 1.8, 20, 1); void R0;
    return { title: 'THE MOON TITAN FALLS', sub: 'Its stones come apart and settle into the crater', col: CRES, delay: 4.8, bannerAt: 1.7, fanfareAt: 1.7, slow: 0.55 }; }
  function drawPropLive(c, FX, p, X, Y0, T, t) { if (p.kind !== 'titanHusk') return false; if (p.t0 == null) p.t0 = t; const ok = drawHusk(c, FX, p, X, Y0, T, t); return ok; }

  /* ---------- impacts: real stone and dust (the skill's pooled 3D debris on Genbu's G3D), sparks of moonlight ---------- */
  function pool(FX) { const M = FX.mem; if (!M) return null; if (!M.mtFx) { const T0 = TG(); if (!T0 || !T0.fxPool) return null; M.mtFx = T0.fxPool(); } return M.mtFx; }
  function g3() { try { const G3 = self.GENBU_MOVES && self.GENBU_MOVES.G3D; return G3 && G3.usable() ? G3 : null; } catch (e) { return null; } }
  function impact(FX, x, y, r, n, big) { if (!gpu() || !g3()) return false; const P = pool(FX); if (!P) return false; const lo = lowFx(), GR = ['#A6AAB8', '#8E93A4', '#B9BCC8', '#7E8294', '#9A9EAE'];
    const nr = Math.round(Math.min(lo ? 6 : 12, 2 + n * 0.35)), nd = Math.round(Math.min(lo ? 4 : 9, 2 + n * 0.25));
    for (let i = 0; i < nr; i++) { const a = Math.random() * TAU, sp = (1.5 + Math.random() * 3) * (0.6 + r * 0.25), s = 0.1 + Math.random() * 0.16 * (big ? 1.6 : 1); P.add(0, x + Math.cos(a) * r * 0.35, y + Math.sin(a) * r * 0.25, 0.15, Math.cos(a) * sp, Math.sin(a) * sp * 0.7, 3 + Math.random() * 4, 1.1 + Math.random() * 0.6, s, { col: GR[i % GR.length], heat: 0.1 }); }
    for (let i = 0; i < nd; i++) { const a = Math.random() * TAU, d = r * (0.3 + Math.random() * 0.6); P.add(1, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, 0.2, Math.cos(a) * (0.8 + r * 0.4), Math.sin(a) * (0.6 + r * 0.3), 0.6, 1.0 + Math.random() * 0.6, 0.35 + r * 0.12, { col: i % 2 ? '#B9BCC8' : '#9A9EAE', peak: 0.42 }); }
    if (big) for (let i = 0; i < (lo ? 2 : 5); i++) { const a = Math.random() * TAU; P.add(3, x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.4, 0.05, Math.cos(a) * 2.2, Math.sin(a) * 1.6, 4.5, 1.6, 0.3 + Math.random() * 0.2, { col: '#8C909E' }); }
    for (let i = 0; i < (lo ? 3 : 7); i++) { const a = Math.random() * TAU; P.add(2, x, y, 0.3, Math.cos(a) * 3.5, Math.sin(a) * 2.5, 2 + Math.random() * 2, 0.45, 0.1, { col: i % 2 ? MOONL : WHITE }); }
    return true; }
  function dust(FX, x, y, r, n) { return impact(FX, x, y, r, n, r > 2.6); }

  /* ---------- the floor: its craters and cracks, the leap's circle and shadow, the lanes, the cone, the shockwave rings (HB-FX, laid over) ---------- */
  const LEAPC = '#E89A5A', PESTC = '#D9607E', ELIXC = '#2FB39A', BOULC = '#D49A2A', WAVEC = '#B9C6E0', CRATC = '#8C90A2';
  function overlay(c, FX, t, T) { const M = FX.mem, m = FX.m; if (!M || !M.stat || !m) return false; const F = A.fg();
    if (!F || !G.on()) { M.mtGL = false; return false; }
    M.mtGL = true; const Q = F.begin(c, null), sx = FX.sx, sy = FX.sy;
    try {
      for (const k of M.craters) { const a = cl((k.life - k.t) / 2.5) * cl(k.t / 0.1), R = k.r * T * 1.05; if (a > 0.01) Q.quad(736, sx(k.x), sy(k.y), R, 0, 0, R, CRATC, a, cl(1 - k.t / 6) * 0.5 + 0.5, (k.seed % 97) * 0.37, 0); }
      for (const k of M.cracks) { const a = cl((k.life - k.t) / 1.5) * cl(k.t / 0.08); if (a <= 0.01) continue; const ca = Math.cos(k.a), sa = Math.sin(k.a), hl = k.len / 2 * T, hw = k.w * 0.6 * T; Q.quad(734, sx(k.x + ca * k.len / 2), sy(k.y + sa * k.len / 2), ca * hl, sa * hl, -sa * hw, ca * hw, CRATC, a, cl(k.t / k.life), (k.seed % 97) * 0.31, k.len / (k.w * 1.2)); }
      // Moon Leap: the circle it will land on (the fight's marked warning), its broad shadow growing in it
      const L = M.lp;
      for (const s of FX.S.tele) { if (!s.aur || s.geo !== 'circle') continue; const u = cl(s.age / s.t) * 0.999 + (s.done ? 1 : 0), R = s.r * T * 1.12, hd = M.hd == null ? 0 : M.hd, isLeap = L && L.tele === s;
        Q.quad(730, sx(s.x), sy(s.y), R, 0, 0, R, isLeap ? LEAPC : (s.col || LEAPC), 1, u, s.seed || 1, (isLeap ? 0 : 10) + 4 + ((hd % TAU) + TAU) % TAU - Math.PI); }
      // Pestle Slam: its lane, the way it falls, the ring where the drum lands
      const S = M.sl; if (S && S.d && (S.state === 'shown' || S.state === 'slam')) { const k = S.state === 'shown' ? cl((S.age - S.t0) / Math.max(0.1, S.wait)) : 1, ca = S.d[0], sa = S.d[1], hl = S.len / 2 * T, hw = S.w / 2 * T * 1.15;
        Q.quad(731, sx(S.ox + ca * S.len / 2), sy(S.oy + sa * S.len / 2), ca * hl, sa * hl, -sa * hw, ca * hw, PESTC, 1, S.state === 'slam' ? 1.02 : k * 0.999, 3.1, S.len / S.w);
        const R2 = T * 1.3; Q.quad(730, sx(S.bx), sy(S.by), R2, 0, 0, R2, PESTC, 0.9, k * 0.999, 2.3, 24); }
      // Elixir Brew: the cone it will splash, brighter as the elixir swells
      const W = M.bw; if (W && W.state === 'pound' && !W.done) { const u = cl(W.pAge / W.dur), R = W.len * T * 1.03, ca = Math.cos(W.a), sa = Math.sin(W.a); Q.quad(732, sx(W.ox), sy(W.oy), ca * R, sa * R, -sa * R, ca * R, ELIXC, 1, u, 1.7, W.spread); }
      // Boulder Shake: where each boulder drops, the lane it rolls down
      for (const R of M.mochi) { const sx0 = R.state === 'roll' ? R.x : R.S[0], sy0 = R.state === 'roll' ? R.y : R.S[1], len = Math.hypot(R.E[0] - sx0, R.E[1] - sy0); if (len < 0.3) continue; const ca = R.d[0], sa = R.d[1], hl = len / 2 * T, hw = R.r * T * 1.1, k = R.state === 'fall' ? cl(R.t / 0.3) : 1;
        Q.quad(731, sx(sx0 + ca * len / 2), sy(sy0 + sa * len / 2), ca * hl, sa * hl, -sa * hw, ca * hw, BOULC, k, R.state === 'fall' ? 0.35 + 0.6 * cl(R.t / R.fall) : 0.999, (R.seed % 50) * 0.1, len / (R.r * 2));
        if (R.state === 'fall') { const u = cl(R.t / R.fall), RR = (R.r + 0.6) * T * 1.12; Q.quad(730, sx(R.S[0]), sy(R.S[1]), RR, 0, 0, RR, BOULC, k, u * 0.999, (R.seed % 50) * 0.1, 14); } }
      // the shockwave rings, exactly as wide as they hurt
      for (const w of M.waves) { if (w.t < w.delay) continue; const f = cl((RIG().AR + 1.5 - w.r) / 2), R = (w.r + w.w * 1.6) * T, r0 = w.r / (w.r + w.w * 1.6), hw = w.w / 2 / (w.r + w.w * 1.6);
        Q.quad(735, sx(w.x), sy(w.y), R, 0, 0, R, WAVEC, f, r0 + 10 * Math.round(Math.min(0.99, hw * 1.15) * 100), 1.3, 1); }
    } finally { F.flush(c); }
    return true; }
  // the sticky elixir left by a splash (the fight's hazard): glossy pools in its cone
  function elixir(c, z, FX, T, t) { const F = A.fg(); if (!F || !G.on()) return false; const fade = Math.min(1, z.age / 0.25, (z.life - z.age) / 0.8); if (fade <= 0) return true;
    const Q = F.begin(c, null); try { const R = z.len * T * 1.04, ca = Math.cos(z.a), sa = Math.sin(z.a); Q.quad(733, FX.sx(z.x), FX.sy(z.y), ca * R, sa * R, -sa * R, ca * R, ELIXC, 1, Math.max(0, fade), (z.seed % 97) * 0.21, z.spread); } finally { F.flush(c); } return true; }

  /* ---------- in the air: the boulders (a pass of their own), the debris, the mortar's meter as beads of light ---------- */
  const BINFO = { calls: 0, tris: 0, W: 0, H: 0, ms: 0 }, GB = A.model('MoonBoulders', () => ({ b: boulderMesh() }));
  function drawFx(c, FX, T, t) { const M = FX.mem, m = FX.m; if (!m || !M || !M.stat) return false; if (!gpu()) { M.mtAir = false; return false; } M.mtAir = true; const C = FX.C, sx = FX.sx, sy = FX.sy;
    // the boulders
    if (M.mochi.length && GB.on()) { const list = [], ox = C.x, oy = C.y;
      for (const R of M.mochi) { const sq = R.sq || 0, ax = [R.e[0], R.e[1], 0], Rs = K.rotAxis(ax, -R.spin), Rr = K.mm(Rs, Y.along([R.d[0], R.d[1], 0], [0, 0, 1])), r = R.r, z = r * 0.95 * (1 - sq * 0.26) + R.z;
        list.push({ mesh: GB.MESH.b, R: Rr, o: [R.x - ox, R.y - oy, z], sc: [r * (1 + sq * 0.22), r * (1 + sq * 0.22), r * (1 - sq * 0.26)], wear: (R.seed % 13) / 13, glow: 0 }); }
      const TN = RiftFiend.TN; if (TN && TN.groundShadow) for (const R of M.mochi) if (R.state === 'roll' || R.z < 6) TN.groundShadow(c, sx(R.x), sy(R.y) + R.r * T * 0.3, R.r * T * 1.0, R.r * T * 0.45, R.z, 0.42);
      try { MN.draw(c, sx(ox), sy(oy), T, list, { light: 'crater', t: M.bt || t, clip: -0.05 }, GB, BINFO); } catch (e) { GB.fail(); } }
    // the debris (G3D) and its sparks (FGFX)
    const P = M.mtFx, G3 = g3(); if (P) { const dt = Math.max(0, Math.min(0.06, (M.bt || 0) - (M.mtFxT == null ? M.bt || 0 : M.mtFxT))); M.mtFxT = M.bt || 0; P.step(dt);
      if (P.count() && G3) { const me = FX.me, QG = G3.begin(c, FX, T, m.x, m.y, me ? [sx(me.x), sy(me.y) - T * 0.45, T * 0.85] : null); P.g3d(QG, null, false); G3.flush(c); } }
    const F = A.fg(); if (!F) return true; const Q = F.begin(c, null);
    try { if (P && P.count()) P.fg(Q, FX, T, T);
      const W = M.bw; if (W && W.state === 'pound' && !W.done && m.act === 'brew') { const mo = RIG().mortarP(FX), n = W.need, w = T * 0.42, x0 = sx(mo.x) - (n - 1) * w / 2, yy = sy(mo.y) + T * 0.85;
        for (let i = 0; i < n; i++) { const on = i < W.hits; Q.glow(x0 + i * w, yy, T * (on ? 0.3 : 0.2), on ? ELIX : '#5A6E8C', on ? 0.85 : 0.45); if (on) Q.star(x0 + i * w, yy, T * 0.16, 0.9, WHITE); } }
      if (m.stunT > 0 && M.stunMax && M.stunKind) { const R0 = RIG(), h = R0.pose(m, M).H0, z = h[2] + R0.HEAD.c + 2.35, R = T * 0.42; Q.quad(653, sx(h[0]), sy(h[1]) - z * T, R, 0, 0, R, '#FFF2C8', 0.95, cl(m.stunT / M.stunMax), 0); }   // (its stun's time: a ring draining over its label, never a number)
    } finally { F.flush(c); }
    return true; }
  function init(FX) { if (!gpu()) return; A.wrapFX(FX); }
  function preload(P) { if (!P || !P.gl) return []; return [() => { if (RIG() && LIB() && TG()) G.on(); }, () => { GB.on(); }]; }

  /* ---------- without WebGL: the Titan skill's own 2D golem painter on the same poses ---------- */
  function draw2D(c, FX, m, X, Y0, T, t) { const L = LIB(); if (!L || !L.draw2D || !RIG()) return false; const M = FX.mem; if (!M) return false; let TP;
    try { TP = titanPose(FX, m, M); M.mtLast = TP; } catch (e) { return false; }
    if (TP.Bs[2] > 26) return true;
    const gX = X + (TP.Bs[0] - m.x) * T, gY = Y0 + (TP.Bs[1] - m.y - TP.Bs[2]) * T;
    try { L.draw2D(c, gX, gY, T, SC, TP.yaw, TP.Q, { tier: TIER, glow: TP.glow, eye: TP.eye, t: (M.bt || t) }); } catch (e) { return false; }
    return true; }

  // (tests) where the carved crescent is in the fight's world, against where the fight puts its weak point
  function cresCheck(FX, m) { const M = FX.mem, TP = titanPose(FX, m, M), b = TP.B.head, Rh = GK.rz(TP.yaw), w = GK.mv(Rh, vadd(b.t, GK.mv(b.R, DT ? DT.cresAt : [3.4, 0, 1.6]))), q = [TP.Bs[0] + w[0] * SC, TP.Bs[1] + w[1] * SC, TP.Bs[2] + w[2] * SC], c = TP.P.cres;
    return { model: q.map(v => +v.toFixed(2)), fight: c.map(v => +v.toFixed(2)), screenOff: +Math.hypot(q[0] - c[0], (q[1] - q[2]) - (c[1] - c[2])).toFixed(2) }; }
  const info = () => MN.info(G, INFO, { boulders: BINFO, debris: 0 });
  return { G, GB, gpu, draw, draw2D, overlay, drawFx, elixir, init, preload, ending, drawPropLive, dust, impact, info, titanPose, cresCheck, SC, TIER, get kit() { return A; }, get y3() { return Y; } };
})();
