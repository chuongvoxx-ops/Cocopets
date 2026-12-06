/* ---------- (v482 KB) CHO3: what the Choir Before Creation's three bosses share on the GPU ----------
   On BAS3 (20zva: group meshes, one draw for many parts each placed per frame), MOON3 (20zka: one GPU pass a boss a frame in the
   fight's own camera) and AUR3 (20z4a: a model's GL state, its failures, its buffers freed with the stage). The Choir's lights added to
   YUG3's by name: drum (Tammor's Drum Chamber: a dim bone-white key over the pale drum floor, a coral rim from the pipes' mouths),
   bridge (Veyra's Pipe Bridge: darker, the horns' coral behind), bowl (the Heart's Resonating Bowl: the darkest, the coral from below).
   Materials GLM 1450..1459 (KB-CHO-MAT in 20k5uz, a standalone block): 1450 maroon shell, 1451 membranes, 1452 bone, 1453 gold,
   1454 coral, 1455 black (Veyra), 1456 husk (the Heart), 1457 light. Floor marks on the FGFX painter: KB-FX 930..932 (20k6h) and the
   kinds of Rifts 09 / 10 where they fit (787 a draining ring); in the fights they go into the rift's own ground / over pass (KE's
   CHO_PROPS queues: one pass for the whole floor), else a pass of their own. Detail levels: MOON3's (0 on High; 1 Balanced,
   Performance, Fewer effects). Without WebGL (or on a software rasteriser, unless window.__AUR_GL) each boss keeps its 2D drawing. */
const CHO3 = (() => {
  // (BAS3 is defined in 20zva, before this file; reached when first called)
  const S3 = {}; for (const k of ['group', 'gput', 'ghide', 'gdone']) S3[k] = (...a) => BAS3[k](...a);
  const MN = MOON3, Y = YUG3, A = AUR3, K = GB_KIT, { TAU, lerp, vadd, vsub, vmul, vlen, vnrm, vcross } = K, lowFx = K.lowFx, nowMs = K.nowMs;
  const cl = (x, a, b) => x < (a == null ? 0 : a) ? (a == null ? 0 : a) : x > (b == null ? 1 : b) ? (b == null ? 1 : b) : x, sm = u => { u = cl(u); return u * u * (3 - 2 * u); };
  Object.assign(Y.LIGHT, {
    drum: { lk: vnrm([-0.48, 0.36, 0.8]), ls: vnrm([0.12, 0.2, 0.97]), lr: vnrm([0.32, -0.88, 0.36]), key: [1.6, 1.48, 1.36], rim: [1.4, 0.64, 0.58] },
    bridge: { lk: vnrm([-0.42, 0.42, 0.8]), ls: vnrm([0.1, -0.3, 0.95]), lr: vnrm([0.2, -0.92, 0.34]), key: [1.44, 1.3, 1.34], rim: [1.65, 0.68, 0.6] },
    bowl: { lk: vnrm([-0.4, 0.45, 0.8]), ls: vnrm([0.1, 0.2, 0.97]), lr: vnrm([0.25, -0.9, 0.36]), key: [1.22, 1.1, 1.16], rim: [1.8, 0.74, 0.64] } });
  const MAT = { SHELL: 1450, MEMB: 1451, BONE: 1452, GOLD: 1453, CORAL: 1454, BLACK: 1455, HUSK: 1456, LIGHT: 1457, METAL: 1458, STEEL: 1458.1, BRASS: 1458.2, CABLE: 1458.3, CHROME: 1458.4 };
  const COL = { CORAL: '#DA8F86', CORAL_HI: '#F6BDB2', HOT: '#FFE6DC', BONE_HI: '#F4EBD3', GOLD_HI: '#F2E1A6', CREAM: '#FFF1D6', SAFE: '#9CFFD8', WARN: '#FF4D6D', DARK: '#12060E' };
  /* ---- meshes ---- */
  // a patch mesh: n grids of (nu + 1) x (nv + 1) points, rewritten every frame (one draw for them all); att(k, i, j) -> [material, edge, aux]
  function patches(n, nu, nv, att) { const n1 = nu + 1, per = n1 * (nv + 1), N = per * n, pos = new Float32Array(N * 3), nrm = new Float32Array(N * 3), at = new Float32Array(N * 3), idx = N > 65535 ? new Uint32Array(n * nu * nv * 6) : new Uint16Array(n * nu * nv * 6);
    let o = 0, q = 0; for (let k = 0; k < n; k++) for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = att(k, i, j); at[o] = a[0]; at[o + 1] = a[1]; at[o + 2] = a[2]; nrm[o + 2] = 1; o += 3; }
    for (let k = 0; k < n; k++) for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = k * per + j * n1 + i; idx[q++] = a; idx[q++] = a + 1; idx[q++] = a + n1 + 1; idx[q++] = a; idx[q++] = a + n1 + 1; idx[q++] = a + n1; }
    return { pos, nrm, att: at, idx, nv: N, ntri: n * nu * nv * 2, gl: null, dyn: true, n: 1, pn: n, pu: nu, pv: nv, per }; }
  // write patch k: f(i, j) -> [x, y, z] (wrapJ: j closes round, for its normals)
  function pset(M, k, f, wrapJ) { const nu = M.pu, nv = M.pv, n1 = nu + 1, P = M.pos, b = k * M.per * 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = f(i, j), o = b + (j * n1 + i) * 3; P[o] = p[0]; P[o + 1] = p[1]; P[o + 2] = p[2]; } pnorm(M, k, wrapJ); }
  function pnorm(M, k, wrapJ) { const nu = M.pu, nv = M.pv, n1 = nu + 1, P = M.pos, N = M.nrm, b = k * M.per * 3;
    for (let j = 0; j <= nv; j++) { const jp = j === nv ? (wrapJ ? 1 : nv) : j + 1, jm = j === 0 ? (wrapJ ? nv - 1 : 0) : j - 1;
      for (let i = 0; i <= nu; i++) { const ip = Math.min(nu, i + 1), im = Math.max(0, i - 1), a = b + (j * n1 + ip) * 3, c = b + (j * n1 + im) * 3, d = b + (jp * n1 + i) * 3, e = b + (jm * n1 + i) * 3, o = b + (j * n1 + i) * 3;
        const ux = P[a] - P[c], uy = P[a + 1] - P[c + 1], uz = P[a + 2] - P[c + 2], vx = P[d] - P[e], vy = P[d + 1] - P[e + 1], vz = P[d + 2] - P[e + 2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.sqrt(nx * nx + ny * ny + nz * nz); if (l > 1e-12) { N[o] = nx / l; N[o + 1] = ny / l; N[o + 2] = nz / l; } } } }
  function phide(M, k) { const b = k * M.per * 3; M.pos.fill(0, b, b + M.per * 3); }
  // a tube swept along control points K (a Catmull-Rom curve through them) into patch k: i along (nu + 1), j round (nv + 1); rad(u, th) its radius
  const TPB = [];
  function ptube(M, k, K0, rad) { const nu = M.pu, nv = M.pv, m = K0.length - 1, C = TPB; C.length = 0;
    for (let i = 0; i <= nu; i++) { const f = i / nu * m, q = Math.min(m - 1, Math.floor(f)), t = f - q, p0 = K0[Math.max(0, q - 1)], p1 = K0[q], p2 = K0[q + 1], p3 = K0[Math.min(m, q + 2)], t2 = t * t, t3 = t2 * t;
      C.push([0, 1, 2].map(a => 0.5 * (2 * p1[a] + (-p0[a] + p2[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 + (-p0[a] + 3 * p1[a] - 3 * p2[a] + p3[a]) * t3))); }
    let nn = null; const F = [];
    for (let i = 0; i <= nu; i++) { const tg = vnrm(vsub(C[Math.min(nu, i + 1)], C[Math.max(0, i - 1)])); if (!nn) nn = vnrm(vcross(tg, Math.abs(tg[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])); else { const d = nn[0] * tg[0] + nn[1] * tg[1] + nn[2] * tg[2]; nn = vnrm(vsub(nn, vmul(tg, d))); } F.push([nn, vcross(tg, nn)]); }
    pset(M, k, (i, j) => { const th = j / nv * TAU, r = rad(i / nu, th), f = F[i]; return vadd(C[i], vadd(vmul(f[0], Math.cos(th) * r), vmul(f[1], Math.sin(th) * r))); }, true); return C; }
  const pdone = M => K.commit(M);
  // a tapering horn / bone from a to b (radius r0 to r1 by pw), bent toward its z by bend; edge its place along (0 root .. 1 tip), aux round
  function horn(B, a, b, r0, r1, m, o) { o = o || {}; const d = vsub(b, a), L = vlen(d) || 1e-4, x = vmul(d, 1 / L), up = o.up || (Math.abs(x[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]), y = vnrm(vcross(up, x)), z = vcross(x, y), bend = o.bend || 0, pw = o.pw || 1, fl = o.flat || 1;
    B.surf((u, v) => { const r = lerp(r0, r1, Math.pow(u, pw)), th = v * TAU, c = vadd(vadd(a, vmul(x, u * L)), vmul(z, bend * L * u * u)); return vadd(c, vadd(vmul(y, Math.cos(th) * r), vmul(z, Math.sin(th) * r * fl))); }, o.nu || 6, o.seg || 8, () => m, { e: u => (o.e0 || 0) + u * (1 - (o.e0 || 0)), a: (u, v) => v }); return B; }
  // unit pieces for a group (edge along x 0..1, aux round): a segment of profile prof(u) (radius 1 at its widest), a ball (edge pole to pole)
  function useg(q, m, prof, sides, nu) { const B = GLM.builder(q); B.surf((u, v) => { const r = prof(u), th = v * TAU; return [u, Math.cos(th) * r, Math.sin(th) * r]; }, nu || 6, Math.max(5, Math.round(sides * q)), () => m, { e: u => u, a: (u, v) => v }); return B.done(); }
  function uball(q, m, seg) { const s = Math.max(6, Math.round(seg * q)), B = GLM.builder(1); B.surf((u, v) => { const th = u * Math.PI, ph = v * TAU; return [Math.cos(th), Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph)]; }, Math.max(4, s >> 1), s, () => m, { e: u => u, a: (u, v) => v }); return B.done(); }
  // (v482 KB rebuild) a unit gear (x its axle, thickness -0.5..0.5; teeth out to radius 1, the root at 0.8): a toothed rim, two dished faces with lightening holes' shadows, a brass hub
  function gear(q, teeth, m) { const B = GLM.builder(q), nt = Math.max(6, teeth | 0), ns = nt * 3, R = th => { const f = (th / TAU * nt) % 1; return 0.8 + 0.2 * sm((f < 0.5 ? f : 1 - f) * 4 - 0.5); };
    B.surf((u, v) => { const th = u * TAU, r = R(th); return [v - 0.5, Math.cos(th) * r, Math.sin(th) * r]; }, ns, 2, () => m, { e: (u, v) => 0.95, a: u => u });
    for (const sd of [-1, 1]) B.surf((u, v) => { const th = u * TAU, r = lerp(R(th), 0.22, v), x = sd * (0.5 - 0.22 * Math.sin(v * Math.PI) * (v > 0.2 && v < 0.85 ? 1 : 0.6)); return sd > 0 ? [x, Math.cos(th) * r, Math.sin(th) * r] : [x, Math.cos(-th) * r, Math.sin(-th) * r]; }, ns, 3, () => m, { e: (u, v) => 0.5 * (1 - v), a: u => u });
    horn(B, [-0.75, 0, 0], [0.75, 0, 0], 0.24, 0.24, MAT.BRASS, { seg: 10, nu: 1 }); return B.done(); }
  /* ---- the floor's marks and the light in the air: through the rift's own ground / over pass (KE's queues) when it runs for this stage, else a pass of our own ---- */
  const CP = () => { try { return typeof CHO_PROPS !== 'undefined' && CHO_PROPS && CHO_PROPS.onGround && CHO_PROPS.onOver ? CHO_PROPS : null; } catch (e) { return null; } };
  const rx = FX => { try { if (!FX || !FX.H || !FX.H.g || !FX.F || !FX.F.rift || typeof CHO === 'undefined') return null; const C = CHO.ctx({ g: FX.H.g }); return C && C.X ? C.X : null; } catch (e) { return null; } };
  const LIVE = {};
  function lay(c, id, which, FX, t, T, fn) { const P = CP(), X = P ? rx(FX) : null; let q = false; try { q = !!(X && P.live && P.live(X)); } catch (e) { q = false; }
    const key = id + which;
    if (q) { const L = LIVE[key] || (LIVE[key] = { on: false, S: null });
      if (!L.on) { L.on = true; (which === 'g' ? P.onGround : P.onOver).push(Q => { const S = L.S; if (!S || nowMs() - S.ms > 300) return 0; try { return fn(Q, S.FX, S.t, S.T) || 0; } catch (e) { return 0; } }); }
      L.S = { FX, t, T, ms: nowMs() }; return true; }
    if (LIVE[key]) LIVE[key].S = null;
    const F = A.fg(); if (!F) return false; const Q = F.begin(c, null); try { fn(Q, FX, t, T); } finally { F.flush(c); } return true; }
  // a ring that drains (the share left: a count told without numbers; Rift 09's 787)
  const ringLeft = (Q, X, Y0, R, left, col, al) => Q.quad(787, X, Y0, R, 0, 0, R * 0.62, col, al == null ? 1 : al, cl(left), 0, 0);
  // an annulus on the floor (KB-FX 930): r0 / r1 its radii in px; mode 0 safe, 1 dark (v its share), 2 a wave (v its place)
  const ann = (Q, X, Y0, r0, r1, col, al, md, v) => Q.quad(930, X, Y0, r1 / 0.95, 0, 0, r1 / 0.95, col, al, r0 / Math.max(1, r1), md, v || 0);
  // a rectangle on the floor (KB-FX 931) from (X0, Y0) (its uv.y -1 end) along angle a, L long and W wide (px)
  const rect = (Q, X0, Y0, a, L, W, col, al, md, sd, v) => { const ca = Math.cos(a), sa = Math.sin(a), hl = L / 2 / 0.9, hw = W / 2 / 0.9; Q.quad(931, X0 + ca * L / 2, Y0 + sa * L / 2, -sa * hw, ca * hw, ca * hl, sa * hl, col, al, md, sd || 0, v || 0); };
  // a soft halo picture laid additively after the pass (no blended GPU pass)
  function halo(c, X, Y0, r, col, a) { if (!(a > 0.01) || typeof glowSprite !== 'function') return; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= Math.min(1, a); blitSized(c, glowSprite(col), X - r, Y0 - r, r * 2, r * 2); c.restore(); }
  // an effective clock that stops while `still` (0..1): the bosses' breathing, sway and twitches all read it (M[key] its state)
  function clock(M, key, bt, still) { const S = M[key] || (M[key] = { t: bt, last: bt }); const d = Math.max(0, Math.min(0.25, bt - S.last)); S.last = bt; S.t += d * (1 - sm((still - 0.05) / 0.5)); return S.t; }
  // (what these files reach in the game's scope: a studio that reloads them hands it back to them)
  const env = () => ({ MOON3, YUG3, AUR3, GB_KIT, BAS3, GLM, FIEND_DEFS: typeof FIEND_DEFS !== 'undefined' ? FIEND_DEFS : null, CHO: typeof CHO !== 'undefined' ? CHO : null, CHO_PROPS: typeof CHO_PROPS !== 'undefined' ? CHO_PROPS : undefined, glowSprite: typeof glowSprite === 'function' ? glowSprite : null, blitSized: typeof blitSized === 'function' ? blitSized : null });
  return { S3, MN, Y, A, K, MAT, COL, patches, pset, phide, pdone, ptube, horn, useg, uball, gear, lay, rx, ringLeft, ann, rect, halo, clock, cl, sm, lowFx, nowMs, TAU, env };
})();

/* ---------- (v482 KB) TAMMOR THE LIVING DRUM in three dimensions (Rift 11's first boss: the Drum Chamber) ----------
   The 2D drum of 20zz1-rift-fiend-choir-1.js rebuilt as a sculpted, lit GPU model, posed every frame on the fight's own skeleton (its
   RIG: pose() for the body frame, legPose(), headPose(), feelerPose()), so every part lies where the 2D drew it; hit areas, timings and
   the fight untouched (everything below reads the fight's state, never writes it).
   THE DRUM (v482 KB rebuild: a mechanical drum): a low shell of machined segments of lacquered maroon metal in two courses, worn to
   bright metal at their bevels, a domed brass bolt in each corner; a thick rolled lip at its rim, the pale skin over its crown held by
   a thin gold flesh-hoop; brass tension rods from lugs on the upper segments hooked over the lip (a real drum's hardware), a brass
   counter-hoop round its belly; gears on the knees and hips and a piston across each knee; three heavy gold
   spikes rising from maroon sockets on the rim, worn bright at their tips. THE SKIN: a real surface rewritten every frame: fine radial
   fibres, tension rings, mottling, coral veins under it lit from within; it presses down into a bowl before every strike, radial folds
   drawn in toward its heart; on the strike it rebounds and rings; slack and wrinkled in death. THE HEAD: a small eyeless wedge under the
   lip's front, skin-covered hollows where eyes should be, a coral seam down its ridge and coral slits down its cheeks; two blunt bone
   feelers with coral bands and knobs. Six legs: maroon jointed chitin, coral knee skin in gold bands, gold ankle cuffs, bone hooves.
   ITS MOMENTS (visual only, from the fight's own clock): before each beat of a phrase it PLANTS its front legs (splayed out and forward,
   knees high, the front of the shell lowered) while the skin draws inward; on the frame a beat resolves (the fight's resolve() sets slam)
   the whole drum RECOILS: thrown up and back, the skin domes and rings, the spikes flash; in HOLD THE SILENCE it goes completely STILL
   (no breath, no sway, no twitch: its own clock stops while the membrane is exposed), the skin taut and lit steadily from inside; between
   phrases it taps the floor with one front leg (the 2D's taps). It dies with its skin slackening into wrinkles, its legs folding under
   it, the colour and the coral light going out of it, the rings falling dark one by one.
   Draws: the shell (one static mesh), the skin (one grid), the legs, head and feelers (one group of ~60 parts): 3. Its marks on the
   floor (the strikes' waves through their rings, the struck rings' quiet SAFE wash, the rings going dark, its shadow) and its light in
   the air (the skin's glow, the spikes' glints, the falter's stars and draining ring: no countdown numbers) on the FGFX painter. */
const TAMMOR_GL = (() => {
  const C3 = CHO3, S3 = C3.S3, MN = C3.MN, Y = C3.Y, A = C3.A, K = C3.K, { TAU, lerp, vadd, vsub, vmul, vnrm, vcross, vdot, vlen, M3 } = K, MAT = C3.MAT, COL = C3.COL, cl = C3.cl, sm = C3.sm, nowMs = K.nowMs;
  const RIG = () => { try { return typeof FIEND_DEFS !== 'undefined' && FIEND_DEFS.tammor ? FIEND_DEFS.tammor.RIG : null; } catch (e) { return null; } };
  const INFO = { calls: 0, tris: 0, W: 0, H: 0, ms: 0, poseMs: 0 }, SETS = [null, null];
  const CFG = [{ q: 1, pu: 7, mf: 16, ml: 9, mv: 72, sph: 14, s: 14 }, { q: 0.62, pu: 4, mf: 9, ml: 6, mv: 44, sph: 10, s: 8 }];
  const G = A.model('Tammor', () => ({}));
  const gpu = () => !!RIG() && G.on() && !!A.fg();
  const LIPC = [1.88, 1.4], LIPR = 0.235, SKIN = 0.014, MH = 1.47, MRI = LIPC[0] + Math.cos(160 / 180 * Math.PI) * (LIPR + SKIN), TH0 = 160 / 180 * Math.PI, TH1 = 112 / 180 * Math.PI, SOV = 0.3, HRIM = LIPC[1] + Math.sin(TH0) * (LIPR + SKIN);
  const at = (a, r, h) => [Math.cos(a) * r, Math.sin(a) * r, h];
  /* ---- the meshes ---- */
  // the drum (its body frame: u forward, v left, h up from the floor): the dark core, two courses of plates, the lip, the counter-hoop, the lacing, the spikes
  function bodyMesh(R0, C) { const B = GLM.builder(C.q), P = R0.PROF, N = R0.NSEG, rn = Y.rng(1111), bev = x => sm(x / 0.22) * sm((1 - x) / 0.22), ex = Math.max(2, C.pu);
    // the dark core under the plates and inside the hoop (the gaps between the plates show it)
    B.push([0, 0, 1], [1, 0, 0], [0, 1, 0], [0, 0, 0]); B.lathe([[0.2, 0], [0.2, 1.4], [0.24, P[0][0] - 0.05], [0.74, P[1][0] - 0.06], [1.36, P[2][0] - 0.06], [1.42, 1.7], [1.25, 1.55]], MAT.SHELL + 0.3, { seg: Math.round(N * 2 * C.q) + 8 }); B.pop();
    // the plates: two courses, each plate a lacquered bevelled panel bulging out of the shell's profile (edge: 1 at its rim, where it chips)
    for (let b = 0; b < 2; b++) for (let i = 0; i < N; i++) { const g = 0.014, a0 = i / N * TAU + g, a1 = (i + 1) / N * TAU - g, r0 = P[b][0], h0 = P[b][1], r1 = P[b + 1][0], h1 = P[b + 1][1], th = b ? 0.14 : 0.11, wob = (rn() - 0.5) * 0.025, tilt = (rn() - 0.5) * 0.02;
      // (v482 KB rebuild: each plate a machined segment of lacquered maroon metal, worn bright at its bevels, a domed bolt in each corner)
      const PS = (u, v) => { const a = lerp(a0, a1, u), h = lerp(h0 + 0.02, h1 - 0.02, v), rr = lerp(r0, r1, v) + Math.sin(v * Math.PI) * 0.06 + th * bev(u) * bev(v) + wob + tilt * (u - 0.5); return at(a, rr, h); };
      B.surf(PS, ex + 1, ex + 1, () => MAT.METAL, { e: (u, v) => 1 - Math.min(bev(u), bev(v)) });
      const pn = (u, v) => { const a = lerp(a0, a1, u), dr = r1 - r0, dh = h1 - h0, l = Math.hypot(dr, dh) || 1; return vnrm([Math.cos(a) * dh / l, Math.sin(a) * dh / l, -dr / l]); };
      if (C.q >= 1 || b) for (const [u, v] of [[0.12, 0.13], [0.88, 0.13], [0.12, 0.87], [0.88, 0.87]]) { const p = PS(u, v), n = pn(u, v); C3.horn(B, vsub(p, vmul(n, 0.02)), vadd(p, vmul(n, 0.045)), 0.05, 0.006, MAT.BRASS, { seg: 6, nu: 2, pw: 3 }); } }
    // the lip: a thick rolled hoop of maroon under the skin's edge
    B.tor([0, 0, LIPC[1]], LIPC[0], LIPR, MAT.METAL, { seg: Math.round(96 * C.q), rseg: 12 });
    // the counter-hoop: a brass band round the belly
    const HR = P[1][0] + 0.1, HZ = P[1][1] + 0.02; B.tor([0, 0, HZ], HR, 0.085, MAT.BRASS, { seg: Math.round(96 * C.q), rseg: 8 });
    // (v482 KB polish: the skin ends just inside the lip's crown, held by a thin gold flesh-hoop, so the maroon lip shows round it as in the 2D)
    { const th = TH1 - 0.06, rr = LIPR + SKIN + 0.012; B.tor([0, 0, LIPC[1] + Math.sin(th) * rr], LIPC[0] + Math.cos(th) * rr, 0.034, MAT.GOLD, { seg: Math.round(96 * C.q), rseg: 6 }); }
    // (v482 KB rebuild: a real drum's hardware in place of the cords: brass tension rods from lugs on the upper plates, hooked over the lip; a tension nut on each)
    for (let i = 0; i < N; i += 2) { const am = (i + 0.5) / N * TAU, rL = 2.27, lug = at(am, rL, 1.08), rad = [Math.cos(am), Math.sin(am), 0], tan = [-Math.sin(am), Math.cos(am), 0];
      B.push(rad, tan, [0, 0, 1], lug); B.ell([0, 0, 0], [0.075, 0.1, 0.19], MAT.BRASS, { seg: 10, rings: 6 }); B.ell([-0.02, 0, 0], [0.06, 0.13, 0.05], MAT.STEEL, { seg: 8, rings: 4 }); B.pop();
      const r0 = at(am, rL + 0.04, 1.24), r1 = at(am, 2.32, 1.5), r2 = at(am, 2.2, 1.64), r3 = at(am, 2.02, 1.64);
      C3.horn(B, r0, r1, 0.032, 0.032, MAT.BRASS, { seg: 7, nu: 3 }); C3.horn(B, r1, r2, 0.032, 0.034, MAT.BRASS, { seg: 7, nu: 2 }); C3.horn(B, r2, r3, 0.034, 0.03, MAT.BRASS, { seg: 7, nu: 2 });
      C3.horn(B, at(am, rL + 0.045, 1.22), at(am, rL + 0.045, 1.33), 0.06, 0.06, MAT.STEEL, { seg: 6, nu: 1 }); }
    // the spikes: heavy gold horns from maroon sockets on the rim, out and up, worn bright toward their tips
    for (const a of R0.SPIKES) { const base = at(a, 2.0, 1.26), out = [Math.cos(a), Math.sin(a), 0], d = vnrm(vadd(vmul(out, 0.78), [0, 0, 0.72]));
      C3.horn(B, vadd(base, vmul(d, -0.18)), vadd(base, vmul(d, 0.24)), 0.44, 0.34, MAT.METAL, { seg: 12, nu: 2, up: [0, 0, 1] });
      for (let k = 0; k < 6; k++) { const ph = k / 6 * TAU, s0 = vnrm(vcross(d, [0, 0, 1])), s1 = vcross(d, s0), rd = vadd(vmul(s0, Math.cos(ph)), vmul(s1, Math.sin(ph))), p = vadd(vadd(base, vmul(d, 0.04)), vmul(rd, 0.39)); C3.horn(B, vsub(p, vmul(rd, 0.02)), vadd(p, vmul(rd, 0.05)), 0.045, 0.006, MAT.BRASS, { seg: 6, nu: 2, pw: 3 }); }
      // (larger and worn: a thick gold horn, its tip blunted and chipped bright)
      C3.horn(B, base, vadd(base, vmul(d, 1.62)), 0.33, 0.04, MAT.GOLD + 0.1, { seg: 7, nu: 8, pw: 0.8, bend: -0.08, up: out });
      B.sph(vadd(base, vmul(d, 1.6)), 0.045, MAT.GOLD + 0.1, 5);
      for (let k = 0; k < 3; k++) { const p = vadd(base, vmul(d, 0.32 + k * 0.22)), ph = k * 2.1 + a; C3.horn(B, p, vadd(p, vadd(vmul(d, 0.2), vmul([Math.cos(ph) * 0.5, Math.sin(ph) * 0.5, 0.15], 0.34))), 0.06, 0.012, MAT.GOLD + 0.1, { seg: 4, nu: 2 }); } }
    return B.done(); }
  // the skin: a disc of nu rings out to the lip and over it, nv round; edge its radius share (over 1: over the lip), aux its angle
  const sOf = (C, i) => i <= C.mf ? i / C.mf : 1 + (i - C.mf) / C.ml * SOV;   // (the skin's rings: C.mf across the drum, C.ml over the lip)
  function skinMesh(C) { const M = C3.patches(1, C.mf + C.ml, C.mv, (k, i, j) => [MAT.MEMB, sOf(C, i), j / C.mv]); return M; }
  // the head (its own frame: x from the base's middle toward the snout, y left, z up; metres): an eyeless wedge, a ridge, hollows, a mouth seam
  function headMesh(C) { const B = GLM.builder(C.q), L = 1.02;
    const w = x => 0.47 * (1 - 0.5 * x) * (1 - 0.35 * Math.pow(x, 6)), top = x => 0.36 - 0.27 * x + 0.05 * Math.sin(x * Math.PI), bot = x => -0.36 + 0.15 * x, sock = (x, y) => { const d1 = Math.hypot((x - 0.42) / 0.11, (Math.abs(y) - 0.24) / 0.09); return Math.exp(-d1 * d1) * 0.05; };
    B.surf((u, v) => { const x = u, th = v * TAU, c = Math.cos(th), s = Math.sin(th), e = 2.6, cx = Math.sign(c) * Math.pow(Math.abs(c), 2 / e), sx = Math.sign(s) * Math.pow(Math.abs(s), 2 / e), hh = (top(x) - bot(x)) / 2, hc = (top(x) + bot(x)) / 2;
      let y = cx * w(x), z = hc + sx * hh; z += sx > 0 ? 0.06 * Math.pow(Math.max(0, 1 - Math.abs(cx) * 2.2), 2) : 0;   // (the ridge)
      const k = sx > 0 ? sock(x, y) : 0; z -= k; y -= Math.sign(y) * k * 0.6; return [x * L, y, z]; }, Math.round(12 * C.q) + 4, Math.round(22 * C.q) + 6, () => MAT.SHELL + 0.2, { e: u => u, a: (u, v) => v });
    // the snout's blunt cap
    B.ell([L, 0, 0.03], [0.12, w(1), (top(1) - bot(1)) / 2], MAT.SHELL + 0.2, { seg: 12, rings: 6 });
    // the coral seam down its ridge, coral slits down its cheeks, a coral mouth seam under the snout
    const ridge = x => [x * L, 0, top(x) + 0.055]; for (let i = 0; i < 5; i++) C3.horn(B, ridge(0.06 + i * 0.17), ridge(0.06 + (i + 1) * 0.17), 0.03, 0.03, MAT.CORAL, { seg: 5, nu: 1 });
    for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) { const x = 0.28 + k * 0.17, y = sd * w(x) * 0.97, z = lerp(bot(x), top(x), 0.42); B.ell([x * L, y, z], [0.07, 0.022, 0.1 - k * 0.012], MAT.CORAL + 0.3, { seg: 7, rings: 4 }); }
    C3.horn(B, [0.35 * L, 0, bot(0.35) + 0.01], [0.98 * L, 0, bot(0.98) + 0.03], 0.025, 0.015, MAT.CORAL + 0.3, { seg: 5, nu: 2 });
    return B.done(); }
  const gearMesh = C => C3.gear(C.q, 12, MAT.STEEL);
  const SL = {}; let NSL = 0;
  function set(L) { if (SETS[L] && G.MESH && G.MESH['grp' + L]) return SETS[L]; const t0 = nowMs(), C = CFG[L], R0 = RIG(), out = {}, q = C.q;
    out['body' + L] = bodyMesh(R0, C); out['skin' + L] = skinMesh(C);
    const thigh = C3.useg(q, MAT.METAL, u => 1 - 0.18 * u + 0.08 * Math.sin(u * Math.PI) - 0.06 * Math.exp(-Math.pow((u - 0.5) / 0.04, 2)), C.s + 2, 8), shin = C3.useg(q, MAT.METAL, u => 1 - 0.3 * u + 0.1 * Math.exp(-u * 8) - 0.05 * Math.exp(-Math.pow((u - 0.45) / 0.04, 2)), C.s + 2, 8), gear = gearMesh(C), sleeve = C3.useg(q, MAT.STEEL, u => 1, C.s - 4, 2), prod = C3.useg(q, MAT.CHROME, u => 1, C.s - 6, 2), cuff = C3.useg(q, MAT.GOLD + 0.1, u => 1 + 0.12 * Math.sin(u * Math.PI), C.s), band = C3.useg(q, MAT.GOLD, u => 1, C.s, 2);
    const ball = C3.uball(q, MAT.CORAL, C.sph), hoof = C3.uball(q, MAT.BONE + 0.1, C.sph), spur = C3.useg(q, MAT.BONE + 0.1, u => Math.max(0.02, 1 - u), 5, 3), fseg = C3.useg(q, MAT.BONE, u => 1, C.s - 2, 2), fband = C3.useg(q, MAT.CORAL, u => 1 - 0.3 * Math.pow(Math.abs(u - 0.5) * 2, 2), C.s - 2, 3), knob = C3.uball(q, MAT.CORAL, C.sph), head = headMesh(C);
    const list = []; NSL = 0; const add = (nm, mesh) => { SL[nm] = NSL++; list.push(mesh); };
    for (const sd of ['L', 'R']) for (let k = 0; k < 3; k++) { const s = k + sd; add('th' + s, thigh); add('kn' + s, ball); add('kb' + s, band); add('sh' + s, shin); add('sp' + s, spur); add('cf' + s, cuff); add('hf' + s, hoof); add('gk' + s, gear); add('ps' + s, sleeve); add('pr' + s, prod); add('gh' + s, gear); }
    add('head', head);
    for (const sd of ['L', 'R']) { for (let i = 0; i < 4; i++) add('f' + i + sd, fseg); add('fb0' + sd, fband); add('fb1' + sd, fband); add('fk' + sd, knob); }
    out['grp' + L] = S3.group(list);
    Object.assign(G.MESH, out); SETS[L] = { C, ms: nowMs() - t0 }; return SETS[L]; }

  /* ---------- posing on the fight's skeleton ---------- */
  // the fight's state as this model shows it (visual only): its clock stopped in the silence, the front legs planted in a phrase's wind-up
  function viewMem(M, m) { const bt = M.bt || 0, hush = M.hush || 0, still = (M.end ? 0 : 1) * cl((hush - 0.15) / 0.35), ck = C3.clock(M, 'kbClk', bt, still), gk = C3.clock(M, 'kbGait', M.gait || 0, still);
    const lift = Math.max(M.liftL || 0, M.liftR || 0), wind = (M.dent || 0) > 0.02 ? lift : 0, base = M.ph && !M.exposed && !M.end ? 0.3 : 0;
    const S = M.kbPl || (M.kbPl = { v: 0, last: bt }), dt = Math.max(0, Math.min(0.1, bt - S.last)); S.last = bt; const want = Math.max(wind, base); S.v += (want - S.v) * Math.min(1, dt * (want > S.v ? 9 : 5)); if (!(dt > 0)) S.v = want;
    const pl = S.v, plR = wind > 0 ? (M.liftR || 0) / Math.max(0.01, lift) : 1;
    if (still > 0.5) { if (!M.kbFeel) M.kbFeel = (M.feel || [0, 0]).slice(); } else M.kbFeel = null;
    const V = Object.assign({}, M, { bt: ck, gait: gk, liftL: wind > 0 ? 0 : M.liftL, liftR: wind > 0 ? 0 : M.liftR, rear: (M.rear || 0) - pl * 0.42 * (1 - (M.rear || 0)), feel: M.kbFeel || M.feel });
    V.kbPlant = [pl, pl * plR]; V.kbStill = still; return V; }
  // a leg, the 2D's or planted: a planted front leg is splayed out and forward, its knee high, its hoof pressed to the floor
  function legOf(R0, P, V, sd, k) { const L = R0.legPose(P, V, sd, k); if (k !== 0) return L; const pl = sd > 0 ? V.kbPlant[0] : V.kbPlant[1]; if (!(pl > 0.01)) return L;
    const a0 = sd * R0.LEGA[0], aF = sd * lerp(R0.LEGA[0], 0.42, pl), tuck = (1 - P.rise) * 0.8 + P.fold, ring = (a, r, h) => P.W0(Math.cos(a) * r, Math.sin(a) * r, h);
    const knee = ring(lerp(a0, aF, 0.55), 2.78 + 0.32 * pl - tuck * 0.35, 1.3 + 0.62 * pl - tuck * 0.72), foot = ring(aF, 3.3 + 0.62 * pl - tuck * 0.95, 0);
    return { hip: L.hip, knee: K.vlerp(L.knee, knee, pl), foot: [lerp(L.foot[0], foot[0], pl), lerp(L.foot[1], foot[1], pl), L.foot[2] * (1 - pl)] }; }
  function pose(FX, m, o) { const R0 = RIG(), L = MN.lod(); set(L); const ME = G.MESH, M0 = FX.mem || {}, V = viewMem(M0, m), C = SETS[L].C;
    // the recoil: on the frame a beat resolves (slam = 1) the drum is thrown up and back, then settles
    const sl = cl(M0.slam || 0), rc = sl * sl, ox = m.x, oy = m.y;
    const P0 = R0.pose(m, V), fw = P0.fw;
    const P = rc > 0.002 ? Object.assign({}, P0, { W0: (u, v, h) => { const p = P0.W0(u, v, h), lift = rc * (0.16 + 0.07 * (u * 0.5)), back = rc * 0.2; return [p[0] - fw[0] * back, p[1] - fw[1] * back, p[2] + lift + rc * 0.06 * u]; } }) : P0;
    const Rb = A.frameOf(P.W0, 1), O = P.W0(0, 0, 0), rel = p => [p[0] - ox, p[1] - oy, p[2]], items = [], halo = [], occ = [], fl2 = o.flash ? 1 : 0, dim = M0.dim || 0, bt = V.bt;
    // the shell
    items.push({ mesh: ME['body' + L], R: Rb, o: rel(O), glow2: fl2 * 0.5, fx: dim, wear: 0.5 });
    occ.push([...rel(P.W0(0, 0, 0.85)), 1.95]);
    // the skin: the bowl before a strike (radial folds drawn in), the rebound after, breath, slack wrinkles in death
    { const SK = ME['skin' + L], dent = (V.dent || 0) * 0.78 + (V.slack || 0) * 0.26, rip = V.ripple || 0, slack = V.slack || 0, taut = V.taut == null ? 1 : V.taut, mv = C.mv, br = Math.sin(bt * 1.4) * 0.012 * (1 - (V.kbStill || 0));
      const dome = rc > 0.002 ? 0.26 * sl * Math.cos((1 - sl) * 9) : 0;
      C3.pset(SK, 0, (i, j) => { const s = sOf(C, i), a = j / mv * TAU;
        if (s <= 1) { const r = s * MRI, u = s, f = 1 - u * u, sag = dent * Math.pow(f, 1.15) + (1 - taut) * 0.09 * f, fold = (V.dent || 0) * 0.05 * Math.sin(a * 24) * Math.sin(u * Math.PI), w = slack * 0.05 * Math.sin(a * 5 + r * 4 + bt * 0.6) * u + rip * 0.05 * Math.sin(r * 9 - bt * 18) * (1 - u);
          return at(a, r, MH - sag + fold + w + dome * f + br * f + (s > 0.92 ? (s - 0.92) / 0.08 * (HRIM - MH) : 0)); }
        const th = lerp(TH0, TH1, (s - 1) / SOV), rr = LIPR + SKIN; return at(a, LIPC[0] + Math.cos(th) * rr, LIPC[1] + Math.sin(th) * rr); }, true);
      C3.pdone(SK);
      const glow = M0.end ? Math.max(0, (M0.glow || 0) * (1 - dim)) : (M0.glow || 0), hush = M0.hush || 0;
      items.push({ mesh: SK, R: Rb, o: rel(O), glow: glow, glow2: fl2 * 0.4, spill: slack, wear: hush * (1 - dim), fx: dim, outline: false });
      const mc = P.W0(0, 0, MH - dent * 0.6); halo.push([mc, 2.4, hush > 0.3 ? '#FFD8C8' : COL.CORAL_HI, cl(glow * 0.3 + hush * 0.3 + rip * 0.15 - dim, 0, 0.7)]); }
    // the spikes' glints on a strike
    if (rc > 0.02) for (const a of R0.SPIKES) { const base = [Math.cos(a) * 2.0, Math.sin(a) * 2.0, 1.26], d = vnrm([Math.cos(a) * 0.78, Math.sin(a) * 0.78, 0.72]), tp = vadd(base, vmul(d, 1.2)); halo.push([P.W0(tp[0], tp[1], tp[2]), 0.9, COL.GOLD_HI, rc * 0.9]); }
    // the legs, the head, the feelers: the group
    const GR = ME['grp' + L], put = (nm, R, p, sc) => S3.gput(GR, SL[nm], R, rel(p), sc), hideS = nm => S3.ghide(GR, SL[nm]);
    const seg = (nm, a, b, r) => { const d = vsub(b, a), Lq = vlen(d); if (Lq < 1e-3 || r < 1e-3) { hideS(nm); return; } S3.gput(GR, SL[nm], Y.along(d), rel(a), [Lq, r, r]); };
    const ballP = (nm, p, r) => put(nm, K.I3(), p, [r, r, r]);
    for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) { const s = k + (sd > 0 ? 'L' : 'R'), Lg = legOf(R0, P, V, sd, k), wk = k === 0 ? 1.15 : 1, an = K.vlerp(Lg.knee, Lg.foot, 0.78);
      seg('th' + s, Lg.hip, Lg.knee, 0.22 * wk); ballP('kn' + s, Lg.knee, 0.19 * wk);
      { const d = vnrm(vsub(Lg.foot, Lg.hip)); seg('kb' + s, vadd(Lg.knee, vmul(d, -0.1)), vadd(Lg.knee, vmul(d, 0.1)), 0.215 * wk); }
      seg('sh' + s, Lg.knee, an, 0.17 * wk); seg('cf' + s, an, vadd(Lg.foot, [0, 0, 0.12]), 0.12 * wk);
      { const mid = K.vlerp(Lg.knee, an, 0.45), dn = vnrm(vsub(an, Lg.knee)), outv = vnrm(vsub([mid[0], mid[1], 0], [P.B.x, P.B.y, 0])), sp = vadd(mid, vadd(vmul(outv, 0.36 * wk), vmul(dn, -0.16))); seg('sp' + s, vadd(mid, vmul(outv, 0.1 * wk)), sp, 0.06 * wk); }
      put('hf' + s, Y.along([fw[0], fw[1], 0], [0, 0, 1]), vadd(Lg.foot, [0, 0, 0.09]), [0.3 * wk, 0.26 * wk, 0.15 * wk]);
      // (v482 KB rebuild: the joints' machinery: a gear on the outer face of the knee and of the hip, a piston across the knee that telescopes as it bends)
      { const d1 = vsub(Lg.knee, Lg.hip), d2 = vsub(an, Lg.knee); let ax = vcross(d1, d2); if (vlen(ax) < 1e-4) ax = vcross(d1, [0, 0, 1]); ax = vnrm(ax); const ctr = [P.B.x, P.B.y, 0.8]; if (vdot(ax, vsub(Lg.knee, ctr)) < 0) ax = vmul(ax, -1);
        const e1 = vnrm(vcross(ax, Math.abs(ax[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), e2 = vcross(ax, e1), spin = bt * 0.0 + vlen(d2) * 0.0, gR = M3(ax, e1, e2);
        put('gk' + s, gR, vadd(Lg.knee, vmul(ax, 0.2 * wk)), [0.07 * wk, 0.25 * wk, 0.25 * wk]);
        const hx = vnrm(vsub(Lg.hip, ctr)), hax = vnrm([hx[0], hx[1], 0]), he1 = vnrm(vcross(hax, [0, 0, 1])), he2 = vcross(hax, he1); put('gh' + s, M3(hax, he1, he2), vadd(Lg.hip, vmul(hax, 0.05)), [0.08 * wk, 0.27 * wk, 0.27 * wk]);
        const pA = vadd(K.vlerp(Lg.hip, Lg.knee, 0.4), vmul(ax, 0.17 * wk)), pB = vadd(K.vlerp(Lg.knee, an, 0.55), vmul(ax, 0.17 * wk)), pd = vsub(pB, pA), pl = vlen(pd); if (pl > 0.05) { const pu = vmul(pd, 1 / pl), sL = Math.min(pl * 0.75, 0.62 * wk); seg('ps' + s, pA, vadd(pA, vmul(pu, sL)), 0.065 * wk); seg('pr' + s, vadd(pA, vmul(pu, sL * 0.6)), pB, 0.034 * wk); } else { hideS('ps' + s); hideS('pr' + s); } }
      if (k === 0) occ.push([...rel(Lg.knee), 0.34]); }
    // the head
    const H = R0.headPose(P, V), hb = K.vlerp(K.vlerp(H.BTL, H.BTR, 0.5), K.vlerp(H.BBL, H.BBR, 0.5), 0.5), tip = K.vlerp(H.TT, H.TB, 0.5), hx = vnrm(vsub(tip, hb)), hyR = vsub(H.BTL, H.BTR), hy = vnrm(vsub(hyR, vmul(hx, vdot(hyR, hx)))), hz = vcross(hx, hy);
    put('head', M3(hx, hy, hz), hb, [vlen(vsub(tip, hb)) / 0.95, 1, 1]); occ.push([...rel(K.vlerp(hb, tip, 0.4)), 0.5]);
    // the feelers
    for (const sd of [1, -1]) { const s = sd > 0 ? 'L' : 'R', F = R0.feelerPose(P, V, H, sd), pts = F.pts;
      for (let i = 0; i < 4; i++) seg('f' + i + s, pts[i], pts[i + 1], 0.085 - i * 0.012);
      const bandAt = (u, nm) => { const f = u * 4, i = Math.min(3, Math.floor(f)), a = K.vlerp(pts[i], pts[i + 1], f - i), d = vnrm(vsub(pts[i + 1], pts[i])); seg(nm, vsub(a, vmul(d, 0.07)), vadd(a, vmul(d, 0.07)), 0.11 - u * 0.03); };
      bandAt(0.35, 'fb0' + s); bandAt(0.6, 'fb1' + s); ballP('fk' + s, F.tip, 0.2); halo.push([F.tip, 0.8, COL.CORAL_HI, 0.18 * (1 - dim) * (1 - (V.kbStill || 0) * 0.5)]); }
    S3.gdone(GR);
    items.push({ mesh: GR, kind: 2, glow2: fl2 * 0.5, fx: dim, wear: 0.5 });
    INFO.lod = L; return { items, halo, occ, P, V, rc, dim }; }

  function draw(c, FX, m, X, Y0, T, t) { if (!gpu()) return false; const M = FX.mem || {}; let R;
    try { const t0 = nowMs(); R = pose(FX, m, { flash: m.flash > 0 }); INFO.poseMs = +(INFO.poseMs * 0.9 + (nowMs() - t0) * 0.1).toFixed(2); } catch (e) { G.fail(); if (typeof console !== 'undefined') console.warn('Tammor: pose', e); return false; }
    let ok = false; try { ok = MN.draw(c, X, Y0, T, R.items, { light: 'drum', t: M.bt || t, flash: 0, clip: 0, occ: R.occ, outlineCol: [0.05, 0.02, 0.04], ink: 1.7 }, G, INFO); } catch (e) { G.fail(); if (typeof console !== 'undefined') console.warn('Tammor: draw', e); }
    if (ok) { for (const h of R.halo) C3.halo(c, X + (h[0][0] - m.x) * T, Y0 + (h[0][1] - m.y - h[0][2]) * T, h[1] * T, h[2], h[3]); draw.last = R; }
    return ok; }

  /* ---------- on the floor: its shadow, the strikes' waves, the struck rings' SAFE wash, the rings falling dark ---------- */
  function ground(Q, FX, t, T) { const M = FX.mem, m = FX.m; if (!M || !M.stat || !m) return 0; const R0 = RIG(), sx = FX.sx, sy = FX.sy; let n = 0;
    { const P = draw.last && draw.last.P ? draw.last.P : R0.pose(m, M), k = 1 - (M.fold || 0) * 0.2; Q.sshadow(sx(P.B.x) + T * 0.25, sy(P.B.y + 0.3) + T * 0.15, T * 3.9 * k, T * 2.6 * k, 0.44, '#1A0C16'); n++; }
    const mod = M.mod; if (mod && mod.rings) { const C = mod.C, X0 = sx(C.x), Y0 = sy(C.y), rings = mod.rings;
      for (const w of M.waves) { const Rg = rings[w.ring]; if (!Rg) continue; const u = cl(w.t / w.life); C3.ann(Q, X0, Y0, Rg.r0 * T, Rg.r1 * T, COL.CORAL_HI, (1 - u) * 0.95, 2, sm(u)); n++; }
      const Ph = M.ph; if (Ph && !m.dead) for (const s of Ph.slots) if (s.kind === 'ring' && s.fired) { const Rg = rings[s.ring]; C3.ann(Q, X0, Y0, Rg.r0 * T, Rg.r1 * T, COL.SAFE, 1, 0); n++; }
      for (let i = 0; i < 3; i++) { const k = (M.darkR || [])[i] || 0; if (k < 0.01 || !rings[i]) continue; C3.ann(Q, X0, Y0, rings[i].r0 * T, rings[i].r1 * T, COL.DARK, 1, 1, k); n++; } }
    return n; }
  function overlay(c, FX, t, T) { const M = FX.mem, m = FX.m; if (!M || !M.stat || !m) return false; if (!G.on() || !RIG() || !A.fg()) { M.kbGL = false; return false; }
    M.kbGL = true; C3.lay(c, 'tammor', 'g', FX, t, T, ground); return true; }

  /* ---------- in the air: the skin's glow is in the halos; the falter's stars and draining ring; its death ---------- */
  function air(Q, FX, t, T) { const M = FX.mem, m = FX.m; if (!M || !M.stat || !m) return 0; const sx = FX.sx, sy = FX.sy; let n = 0; const R = draw.last;
    if (R && (M.reel || 0) > 0.4 && m.stunT > 0 && !m.dead) { const p = R.P.W0(0, 0, 2.5), X = sx(p[0]), Y0 = sy(p[1]) - p[2] * T, bt = M.bt || t; for (let i = 0; i < 5; i++) { const a = bt * 3.2 + i * TAU / 5; Q.star(X + Math.cos(a) * T * 1.4, Y0 + Math.sin(a) * T * 0.35, T * (i % 2 ? 0.5 : 0.36), 0.95, i % 2 ? '#FFFFFF' : COL.CORAL_HI); n++; } }
    if (m.stunT > 0 && M.stunKind === 'falter' && !m.dead) { M.kbStun = Math.max(M.kbStun || 0, m.stunT); C3.ringLeft(Q, sx(m.x), sy(m.y) - T * 3.6, T * 1.0, m.stunT / M.kbStun, COL.CORAL_HI, 0.9); n++; } else M.kbStun = 0;
    // the strike: a burst of light off the skin on the frame it resolves
    if (R && R.rc > 0.05 && !m.dead) { const p = R.P.W0(0, 0, MH), X = sx(p[0]), Y0 = sy(p[1]) - p[2] * T; Q.glow(X, Y0, T * 2.6, COL.HOT, R.rc * 0.5); Q.ring(X, Y0, T * (1.6 + (1 - R.rc) * 2.2), COL.CORAL_HI, R.rc * 0.6, T * 0.25); n += 2; }
    // its death: the last light leaving the skin
    if (M.end && M.end.t < 3.2) { const k = cl(M.end.t / 3.2), p = R ? R.P.W0(0, 0, MH) : [m.x, m.y, MH]; Q.glow(sx(p[0]), sy(p[1]) - p[2] * T, T * 3.2, COL.CORAL, 0.4 * Math.sin(k * Math.PI)); n++; }
    return n; }
  function drawFx(c, FX, T, t) { const M = FX.mem, m = FX.m; if (!m || !M || !M.stat) return false; if (!G.on() || !RIG() || !A.fg()) { M.kbAir = false; return false; }
    M.kbAir = true; const R0 = RIG();
    if (m.dead && M.end && !draw(c, FX, m, FX.sx(m.x), FX.sy(m.y), T, t)) { M.kbAir = false; return false; }
    C3.lay(c, 'tammor', 'o', FX, t, T, air); R0.airLabels(c, FX, T, t, true); return true; }
  function preload(Pp) { if (!Pp || !Pp.gl) return []; return [() => { if (G.on() && RIG()) set(MN.lod()); }]; }
  const info = () => MN.info(G, INFO);
  return { G, gpu, draw, overlay, drawFx, preload, info, get kit() { return A; }, get kit3() { return C3; } };
})();
