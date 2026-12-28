/* ---------- (v482 KM) CHO_BROOD: Rift 11's brood in three dimensions, its attacks on the GPU, its mini bosses as giant evil Cocopets ----------
   The user (2026-12-06): "Keep ordinary monsters inexpensive. Use shared meshes and materials, batch repeated enemies and scenery, and pool
   temporary effects. Give each species one clear animation that communicates its behaviour. A bell mite's shell widens before it pulses.
   A pipe eel's three mouth lights count out its shots. A hush moth's wings frame the pad it is silencing."

   THE BROOD (20zy2's MON; the trials' foes in 20zy; the bosses' summons: Veyra's and the Heart's hush moths). Each is its 2D drawing made
   a model, in the Choir's own matter: maroon lacquer, worn gold, polished bone and ivory, black velvet, coral soft tissue.
   The bell mite: a round maroon shell (a bell's dome with a flared lip, hammered and lacquered, a raised ring and three gold studs, a gold
   crown knob) on three jointed gold legs (one behind, two in front, knees raised like a spider's), a bone clapper on a cord under it. It
   walks on a tripod gait, its clapper swinging. Widening ('w1'..'w4', the 0.8 s before its pulse) the shell spreads and flattens, its
   legs splay and brace, its rim band turns from gold to coral and coral light wells up under it, the clapper swinging harder; pulsing
   ('ring') the shell at its widest, the clapper flung against the rim; struck ('hit') it rocks back on its legs; dying ('die') the shell
   cracks (coral light in the cracks, fading) and it tips onto its side, legs folding.
   The pipe eel: a thin ivory tube bent into an S, rising from a gold tail cap on the floor, gold bands at its joints, a flared bone
   trumpet at its head (a thin lip, a dark throat), three mouth lights round the upper rim. Idle it sways. Counting ('l1'..'l3') each
   light kindles in turn and the S draws in, the head pulled back; firing ('fire') all three lit, the bell flared, coral light in its
   throat, the head thrust forward; struck it jerks its head away; dying the S slumps to the floor, the bell tipping over.
   The hush moth: a black oval furred body, a coral throat sac on its chest, glossy black eyes, two antennae, two broad cape-like wings of
   black velvet with coral veins and a pale bone eyespot near each top corner; it hovers with slow wingbeats. Hushing ('hush') it settles
   low over the pad and spreads its wings wide and down round it, so the wings FRAME THE PAD it silences, its throat glowing; struck its
   wings jerk up; dying its wings crumple and it falls, fading to ash.
   GLM models (rigid parts built once, all opaque; materials 1430..1433 in the KM-CHO-MAT block of 20k5uz; occluder spheres for soft
   occlusion and key shadows between parts), never drawn live: every frame the game needs is rendered ONCE into the monster sprite cache
   the 2D art already uses (DunArt.monSprite: type x size x frame x colour x mode), as Rifts 06..10's broods are (20u6f, 20zb5, 20zi5,
   20zt5, 20zo5). Its painter (MP[type]) is wrapped: where the GPU can be used it renders the model posed for that frame and mode into the
   sprite (its contact shadow and soft lights laid in 2D once, inside the picture), else it paints the 2D art exactly as before. A crowd
   costs what the 2D crowd cost: one drawImage a monster a frame, no GL per monster per frame. Baked once and mirrored (as the 2D is).
   Still poses (the widening steps, the lights' count, the hush) share pictures across a mode's frames. Frames are rendered on the
   loading screen (Rf.preload); anything first seen in play within a budget (two pictures or 4 ms in any 14 ms), the rest painted in 2D
   for a moment and rendered again later. A cap on the pictures held (least recently used let go). Pictures and meshes' GPU buffers are
   let go when a stage closes.
   HIT AND DEATH: a struck monster shows its hit pose for 0.22 s (picked at draw time from its health falling; an attack pose wins); a
   slain one leaves its death frames on the floor for 0.6 s (four baked frames, then a fade) over a GPU burst of its own matter (maroon
   chips and gold glints, ivory splinters and coral breath, black scales). The simulation never sees either.
   THEIR ATTACKS ON THE GPU (FGFX kinds 920..925, KM-FX in 20k6h, laid over, feathered, glow only; no GPU pass of their own: every quad
   is queued into the environment's one ground pass a frame (20zy3 CHO_PROPS.onGround); a pass of this layer's own only where that pass
   is not running and something of this layer shows): the bell mite's pulse (its true circle: the shell's hum as ripples running out and
   quickening, a ring closing in; then the shock ring), the pipe eel's line (its true lane: three beat marks across it kindling with its
   three mouth lights; then the volley's line fading), the notes they fire (the eels' coral notes, the moths' dusky notes, Cadence's
   gold notes: each a shot that paints itself on the engine's own GPU pass), the hush moth's tether to the pad it silences (a coral
   thread, scales drifting into it) and the shade of its spread wings on that pad, the bursts of the slain. Their numbers, timings and
   areas are untouched: the AI is wrapped only to tag what it makes; every mark is drawn exactly on its zone's own circle or line.
   Where FGFX is not usable the engine draws them in 2D as before.
   THE MINI BOSSES (Cadence, Bellows, Hush): giant evil Cocopets like every other rift's (EVIL_MINI, 20zz9: PetGL, its poses baked),
   themed for the Choir by MINI_LOOK: Cadence a pale bone coat with curled bone horns and a ribbon tail; Bellows a riveted maroon hide
   with leathery bat wings like bellows' folds; Hush a black velvet coat with moth-like feather wings and antennae ears, a coral glow;
   armoured, their own moves (20zy2's DunAI.boss), health and blows kept (EVIL_MINI.arm with keep; the hit size kept). Before, they
   were random Rift-touched pets. Their numbered beats are the environment's (CHO.beat, drawn by 20zy3b); their notes are painted here.
   Without WebGL, on a software rasteriser (unless window.__CHO_GL = 1, tests), with window.__CHO_GL = 0 or after three failures in 20 s,
   the 2D art is drawn exactly as before. window.__CHO_GLHQ = 1: full resolution on a software rasteriser (tests); window.__CHO_FX = 0:
   the attacks' GPU layer off; window.__CHO_NOBUDGET = 1: no baking budget in play (tests). */
const CHO_BROOD = (() => {
  const TAU = Math.PI * 2, GY = 0.72, ZK = 0.695, CW = [0, 0.6945, 0.7195], nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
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
  const LANDS = { scorehall: 1, breathworks: 1, resonance: 1 };
  const CC = typeof CHO !== 'undefined' ? CHO : { MAROON: '#341C2F', BONE: '#D9C9A5', GOLD: '#A58A4E', GOLD_HI: '#D4B978', CORAL: '#DA8F86', CORAL_HI: '#F6BDB2' };
  const CORAL = CC.CORAL || '#DA8F86', CORAL_HI = CC.CORAL_HI || '#F6BDB2', GOLD_HI = CC.GOLD_HI || '#D4B978', BONE = CC.BONE || '#D9C9A5', MAROON = CC.MAROON || '#341C2F';
  /* the lights (world: x east, y south toward the viewer, z up): each land's key colour (uAmb) and rim (uRim): the Silent Score's warm lamp
     light off its pale bone plates with a coral rim, the Breathworks' amber and the pipes' coral breath, the Depths' dim gold and a strong
     coral-gold rim (so a black moth and a maroon shell part from the near-black floor) */
  const LIGHT = {
    scorehall: { lk: vnrm([-0.5, 0.42, 0.78]), ls: vnrm([0.3, 0.25, 0.92]), lr: vnrm([0.55, -0.75, 0.38]), key: [1.42, 1.33, 1.2], rim: [1.25, 0.82, 0.76] },
    breathworks: { lk: vnrm([-0.45, 0.4, 0.82]), ls: vnrm([0.25, 0.3, 0.92]), lr: vnrm([-0.5, -0.78, 0.38]), key: [1.36, 1.16, 0.98], rim: [1.45, 0.78, 0.66] },
    resonance: { lk: vnrm([-0.42, 0.45, 0.8]), ls: vnrm([0.3, 0.25, 0.9]), lr: vnrm([0.5, -0.75, 0.42]), key: [1.16, 1.04, 0.9], rim: [1.6, 0.98, 0.7] } };
  const OUTC = [0.07, 0.025, 0.055], UPW = [0, 0, 1], GLCAP = 1400, GLI = [], GLJ = [], OCC = new Float32Array(48);
  /* the materials (KM-CHO-MAT, 20k5uz) */
  const SHELL = 1430, GOLD = 1430.1, BONEM = 1430.2, MOUTH = 1430.3, RIM = 1430.4, IVORY = 1431, BAND = 1431.1, THROAT = 1431.2, LAMP = 1431.3, LIP = 1431.4;
  const WING = 1432, FUR = 1432.1, SAC = 1432.2, DBONE = 1432.3, EYE = 1432.4, LIT = 1433, CRACK = 1433.1;
  /* ---- a model's GL state: meshes built once on first use (lowFx: fewer segments), failures counted ---- */
  let FAILS = 0, FAILT = 0, NOGL = false;
  function failed() { const t = nowMs(); if (t - FAILT > 20000) FAILS = 0; FAILT = t; if (++FAILS >= 3) NOGL = true; }
  /* the GPU usable in principle but not this moment (its context lost and being restored, or its program still compiling) */
  function glWait() { if (NOGL || win('__CHO_GL') === 0 || typeof GLM === 'undefined') return false; try { if (GLM.soft && win('__CHO_GL') !== 1) return false; const S = GLM.stats; return !(S && S.failed) && !GLM.ok(); } catch (e) { return false; } }
  function glBase() { if (NOGL || win('__CHO_GL') === 0 || typeof GLM === 'undefined') return false; try { if (!GLM.ok()) return false; if (GLM.soft && win('__CHO_GL') !== 1) return false; } catch (e) { return false; } return true; }
  const MODELS = [];
  function model(name, build) {
    const G = { name, MESH: null, PB: {}, ms: 0, n: 0, meshMs: 0,
      on() { if (!glBase()) return false; if (!G.MESH) { try { const t0 = nowMs(); G.MESH = build(lowFx() ? 0.65 : 1); G.meshMs = nowMs() - t0; } catch (e) { NOGL = true; if (typeof console !== 'undefined') console.warn('CHO_BROOD ' + name + ': meshes', e); return false; } } return true; },
      bounds(part) { let b = G.PB[part]; if (b) return b; const M = G.MESH && G.MESH[part]; if (!M) return [[-1, -1, -1], [1, 1, 1]]; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; const p = M.pos;
        for (let i = 0; i < p.length; i += 3) { if (p[i] < x0) x0 = p[i]; if (p[i] > x1) x1 = p[i]; if (p[i + 1] < y0) y0 = p[i + 1]; if (p[i + 1] > y1) y1 = p[i + 1]; if (p[i + 2] < z0) z0 = p[i + 2]; if (p[i + 2] > z1) z1 = p[i + 2]; }
        return (G.PB[part] = [[x0, y0, z0], [x1, y1, z1]]); },
      get tris() { return G.MESH ? Object.values(G.MESH).reduce((a, m) => a + (m ? m.ntri : 0), 0) : 0; } };
    MODELS.push(G); return G; }
  /* ---- one GPU pass (20zo5's): parts ({ part, R, o, s, sc, glow, glow2, kind, fx, wear, spill, outline }) in model units, the view
     V { k (px a unit), Rh (the heading), X0, Y0 (where the model's origin falls) } on c; o: { light, t, outline, res, occ: [[x, y, z, r]...]
     occluder spheres in model units (soft occlusion and key shadows between parts) }. Every item opaque (one pipeline state) ---- */
  function glPass(c, V, list, o, G) {
    const k = V.k, PX = [1, 0, 0], PY = [0, GY, -ZK], PD = CW, LT = LIGHT[o.light] || LIGHT.scorehall;
    let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
    for (const it of list) { if (!G.MESH[it.part]) continue; const [lo, hi] = G.bounds(it.part), sc = it.sc || [1, 1, 1], s = it.s || 1;
      for (let q = 0; q < 8; q++) { const lc = [(q & 1 ? hi[0] : lo[0]) * sc[0] * s, (q & 2 ? hi[1] : lo[1]) * sc[1] * s, (q & 4 ? hi[2] : lo[2]) * sc[2] * s], w = mv(V.Rh, vadd(it.o, mv(it.R, lc))), sx = V.X0 + w[0] * k, sy = V.Y0 + (w[1] * GY - w[2] * ZK) * k;
        if (sx < bx0) bx0 = sx; if (sx > bx1) bx1 = sx; if (sy < by0) by0 = sy; if (sy > by1) by1 = sy; } }
    { const pad = 2 + k * 0.03; bx0 -= pad; by0 -= pad; bx1 += pad; by1 += pad; }
    if (!(bx1 > bx0)) return false;
    const m = c.getTransform ? c.getTransform() : null, soft = GLM.soft && !win('__CHO_GLHQ'), dev = (m ? Math.max(0.25, Math.hypot(m.a, m.b)) : 1) * DRAWK.on(c) * (soft ? 0.5 : 1) * (o.res || 1);
    let W = Math.ceil((bx1 - bx0) * dev), H = Math.ceil((by1 - by0) * dev); const scl = Math.min(1, GLCAP / Math.max(W, H)); W = Math.max(2, Math.ceil(W * scl)); H = Math.max(2, Math.ceil(H * scl));
    const bw = bx1 - bx0, bh = by1 - by0;
    const S = { px: PX, py: PY, pd: PD, cl: [2 * k / bw, 2 * (V.X0 - bx0) / bw - 1, -2 * k / bh, 1 - 2 * (V.Y0 - by0) / bh], v: PD, lk: LT.lk, ls: LT.ls, lr: LT.lr, up: UPW, low: lowFx(), rim: LT.rim, amb: LT.key, t: (o.t || 0) % 600,
      outline: o.outline === 0 ? 0 : Math.max(1, (o.outline || 1.1) * (W / bw)), outlineCol: OUTC, keep: 1 };
    if (o.occ && o.occ.length && !lowFx()) { let j = 0; for (const q of o.occ) { if (j >= 12) break; const w = mv(V.Rh, [q[0], q[1], q[2]]); OCC[j * 4] = w[0]; OCC[j * 4 + 1] = w[1]; OCC[j * 4 + 2] = w[2]; OCC[j * 4 + 3] = q[3]; j++; } S.occ = OCC; S.nocc = j; }
    let n = 0; const items = GLJ; items.length = 0;
    for (const it of list) { const mesh = G.MESH[it.part]; if (!mesh) continue; const Rw = mm(V.Rh, it.R), s2 = it.s || 1, sc = it.sc || [1, 1, 1], Tt = mv(V.Rh, it.o);
      const g = GLI[n] || (GLI[n] = { R0: new Float32Array(3), R1: new Float32Array(3), R2: new Float32Array(3), T: new Float32Array(3) }); n++;
      g.mesh = mesh; for (let i = 0; i < 3; i++) { g.R0[i] = Rw.x[i] * s2 * sc[0]; g.R1[i] = Rw.y[i] * s2 * sc[1]; g.R2[i] = Rw.z[i] * s2 * sc[2]; g.T[i] = Tt[i]; }
      g.alpha = 1; g.glow = it.glow || 0; g.glow2 = it.glow2 || 0; g.spill = it.spill || 0; g.kind = it.kind || 0; g.wear = it.wear == null ? 0.37 : it.wear; g.fx = it.fx || 0; g.outline = it.outline; g.first = 0; g.cnt = 0; g.d = vdot(Tt, PD); items.push(g); }
    const t0 = nowMs(), cvs = GLM.render(W, H, S, items); if (!cvs) return false;
    c.drawImage(cvs, 0, 0, W, H, bx0, by0, bw, bh); G.box = [bx0, by0, bx1, by1];
    G.ms = G.ms * 0.9 + (nowMs() - t0) * 0.1; G.n++; return true;
  }
  /* ---- pose helpers (model units: the monster's radius is 1; z up, the model's front +x) ---- */
  const P = (part, o, R, ex) => Object.assign({ part, o, R: R || I3() }, ex || {});
  const bone = (part, a, b, ex, up) => P(part, a, frameXZ(vsub(b, a), up || [0, 0, 1]), ex);
  const rz = rotZ, ry = rotY, rx = rotX;
  const proj = (V, p) => { const w = mv(V.Rh, p); return [V.X0 + w[0] * V.k, V.Y0 + (w[1] * GY - w[2] * ZK) * V.k]; };
  function halos(c, V, list) { if (!list || !list.length || typeof glowSprite !== 'function') return; c.save(); c.globalCompositeOperation = 'lighter';
    for (const [p, r, col, a] of list) { if (!(a > 0.01)) continue; const [x, y] = proj(V, p), R = r * V.k; c.globalAlpha = Math.min(1, a); c.drawImage(glowSprite(col), x - R, y - R, R * 2, R * 2); } c.restore(); }
  let BLOB = null;
  function blob(c, x, y, rx2, ry2, a) { if (!BLOB) { BLOB = document.createElement('canvas'); BLOB.width = BLOB.height = 64; const g = BLOB.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(14,4,10,1)'); gr.addColorStop(0.5, 'rgba(14,4,10,.6)'); gr.addColorStop(1, 'rgba(14,4,10,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
    c.save(); c.globalAlpha = a; c.drawImage(BLOB, x - rx2, y - ry2, rx2 * 2, ry2 * 2); c.restore(); }
  /* a two-point leg: hip to foot with the knee lifted toward `out` (a unit vector), lengths l1, l2 */
  function knee(h, f, l1, l2, out) { const d = vsub(f, h), L = Math.min(l1 + l2 - 1e-3, Math.max(1e-3, vlen(d))), u = vnrm(d), a = (l1 * l1 - l2 * l2 + L * L) / (2 * L), hh = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    let w = vsub(out, vmul(u, vdot(out, u))); w = vlen(w) < 1e-5 ? [0, 0, 1] : vnrm(w); return vadd(vadd(h, vmul(u, a)), vmul(w, hh)); }
  const NS = (n, q) => Math.max(4, Math.round(n * q));
  function arcTube(B, pts, r, m, seg) { for (let i = 1; i < pts.length; i++) B.tube(pts[i - 1], pts[i], r, r, m, { seg: seg || 5, cap0: i === 1 ? 'round' : false, cap1: i === pts.length - 1 ? 'round' : false }); return B; }
  /* Catmull-Rom through points (2D or 3D), t 0..1 over the whole polyline */
  function crPt(pts, t) { const n = pts.length - 1, f = clamp(t, 0, 1) * n, i = Math.min(n - 1, Math.floor(f)), u = f - i, p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n, i + 2)], u2 = u * u, u3 = u2 * u;
    return p1.map((_, k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u3)); }
  const ZUP = B => B.push([0, 0, 1], [0, 1, 0], [-1, 0, 0]);   /* (a lathe round z: its axis x turned up) */

  /* ======================= the models ======================= */
  const DEF = {};
  /* ---- the bell mite: a round maroon shell (a bell's dome with a flared lip) on three jointed gold legs, a bone clapper on a cord under it.
     'w1'..'w4' (the 0.8 s before its pulse) the shell spreading and flattening, legs splayed and braced, the rim band gold to coral, coral
     light welling under it; 'ring' (the pulse) at its widest, the clapper flung against the rim; 'hit' rocked back; 'die' cracked, tipped
     onto its side, legs folding ---- */
  const BM_PROF = [[0.0, 0.97], [0.05, 0.99], [0.12, 0.95], [0.32, 0.91], [0.62, 0.84], [0.92, 0.68], [1.16, 0.46], [1.32, 0.22], [1.38, 0.0]];
  const bmR = z => { for (let i = 1; i < BM_PROF.length; i++) if (z <= BM_PROF[i][0]) { const [a, ra] = BM_PROF[i - 1], [b, rb] = BM_PROF[i]; return ra + (rb - ra) * (z - a) / (b - a); } return 0; };
  const bmOn = (a, z, d) => { const r = bmR(z) + (d || 0.012); return [Math.cos(a) * r, Math.sin(a) * r, z]; };
  const BM_LEGS = [-Math.PI / 2, 0.55, Math.PI - 0.55];   /* (one behind, two in front splayed to the sides: the 2D's) */
  DEF.bellmite = { ext: 2.6, nf: 6, yaw: 0, k: 0.88, modes: ['', 'w1', 'w2', 'w3', 'w4', 'ring', 'hit', 'die'], few: { w1: 1, w2: 1, w3: 1, w4: 2, ring: 2, hit: 1 }, foot: 0.62, ink: 1.9,
    G: model('bellmite', q => { const out = {}, Bd = () => GLM.builder(q);
      out.shell = (() => { const B = Bd(); ZUP(B);
        B.lathe(BM_PROF, SHELL, { seg: 30, edge: j => (j < 2 ? 1 : j < 3 ? 0.5 : 0) });
        // (the dark mouth inside it)
        B.lathe([[0.0, 0.94], [0.22, 0.87], [0.62, 0.7], [0.95, 0.42], [1.1, 0.0]], MOUTH, { seg: 24 });
        B.pop();
        B.tor([0, 0, 0.045], 0.985, 0.052, RIM, { seg: 34, rseg: 6 });
        // (a raised ring round the dome, three gold studs on its front, the crown knob)
        B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0.6]); B.tor([0, 0, 0], bmR(0.6), 0.028, SHELL, { seg: 30, rseg: 5 }); B.pop();
        for (let i = 0; i < 3; i++) { const a = -0.55 + i * 0.55; B.sph(bmOn(a, 0.86, 0.01), 0.056, GOLD, 8); }
        B.tube([0, 0, 1.32], [0, 0, 1.42], 0.12, 0.1, GOLD, { seg: 10, cap0: false, cap1: 'round' });
        B.torX([0, 0, 1.5], 0.09, 0.03, GOLD, { seg: 14, rseg: 5 });
        return B.done(); })();
      // (its cracks: shown dying)
      out.cracks = (() => { const B = Bd(), rows = [[0.3, [[0.3, 1.1], [0.5, 0.85], [0.42, 0.6], [0.62, 0.35], [0.55, 0.12]]], [-0.6, [[-0.5, 1.2], [-0.7, 0.9], [-0.62, 0.62], [-0.85, 0.3]]], [1.6, [[1.4, 1.0], [1.65, 0.7], [1.55, 0.4], [1.75, 0.1]]]];
        for (const [, pts] of rows) arcTube(B, pts.map(([a, z]) => bmOn(a, z, 0.02)), 0.026, CRACK, 4);
        return B.done(); })();
      out.thigh = Bd().tube([0, 0, 0], [1, 0, 0], 0.085, 0.068, GOLD, { seg: 8 }).done();
      out.shin = Bd().tube([0, 0, 0], [1, 0, 0], 0.068, 0.014, GOLD, { seg: 8, cap1: false }).done();
      out.knee = Bd().sph([0, 0, 0], 0.1, GOLD, 10).done();
      out.hip = Bd().ell([0, 0, 0], [0.13, 0.13, 0.08], GOLD, { seg: 10, rings: 5 }).done();
      out.cord = Bd().tube([0, 0, 0], [1, 0, 0], 0.022, 0.022, CRACK, { seg: 5 }).done();
      out.ball = (() => { const B = Bd(); B.ell([0, 0, 0], [1, 1, 1.12], BONEM, { seg: 14, rings: 8 }); B.torZ([0, 0, 0.55], 0.62, 0.12, GOLD, { seg: 16, rseg: 5 }); return B.done(); })();
      return out; }),
    pose(ph, md) { const wi = md[0] === 'w' ? clamp(+md.slice(1) / 4, 0, 1) : md === 'ring' ? 1.15 : 0, ring = md === 'ring' ? 1 : 0, hit = md === 'hit' ? 1 : 0, die = md === 'die', kd = die ? clamp(ph * 1.25, 0, 1) : 0, run = ph * TAU, L = [], hz = [];
      const sx = 1 + wi * 0.3, sz = 1 - wi * 0.11, crouch = wi * 0.17, walk = wi || hit || die ? 0 : 1, bob = walk * 0.035 * Math.abs(Math.sin(run * 1.5)), z0 = 1.22 - crouch + bob, fx = kd * 0.8;
      const B0 = [], gl = wi * 1.25 + ring * 0.6;
      B0.push(P('shell', [0, 0, z0], I3(), { sc: [sx, sx, sz], glow: gl * (1 - kd), glow2: hit * 0.4 + ring * 0.25, wear: 0.4, fx }));
      if (die) B0.push(P('cracks', [0, 0, z0], I3(), { sc: [sx, sx, sz], glow: 1.4 * (1 - kd), wear: 0.5, fx: fx * 0.6, outline: false }));
      // the clapper: hanging under the dome, swinging as it walks, harder as it widens; flung against the rim as it pulses
      const top = [0, 0, z0 + 0.95 * sz], sw = Math.sin(run * 2) * (0.08 + wi * 0.18), ball = ring ? [0.62 * sx, 0.3, z0 - 0.12] : hit ? [-0.3, 0.2, z0 - 0.7] : [sw, 0.3 + 0.05 * Math.cos(run * 2), z0 - 0.88 + wi * 0.12];
      B0.push(bone('cord', top, ball, { sc: [vlen(vsub(ball, top)), 1, 1], wear: 0.3, fx }), P('ball', ball, I3(), { s: 0.16, wear: 0.6, fx, glow2: ring * 0.3 }));
      // three legs: a tripod gait walking; splayed and braced as it widens; bunched as it rocks back; folding as it dies
      BM_LEGS.forEach((a, i) => { const u = run * 1.5 + i * TAU / 3, ca = Math.cos(a), sa = Math.sin(a), hip = [ca * 0.6 * sx, sa * 0.6 * sx, z0 + 0.06];
        const lift = walk * Math.max(0, Math.sin(u)) * 0.14, step = walk * Math.cos(u) * 0.12, rr = (1.08 + wi * 0.3 - hit * 0.1);
        let foot = [ca * rr + step, sa * rr, lift];
        if (die) foot = vlerp(foot, [ca * 0.6, sa * 0.6, z0 - 0.35], kd * 0.85);
        const kn = knee(hip, foot, 0.85, 0.82, vnrm([ca, sa, 0.55]));
        B0.push(P('hip', hip, I3(), { wear: 0.5 + i * 0.1, fx }), bone('thigh', hip, kn, { sc: [vlen(vsub(kn, hip)), 1, 1], wear: 0.4 + i * 0.1, fx }), P('knee', kn, I3(), { wear: 0.6, fx }), bone('shin', kn, foot, { sc: [vlen(vsub(foot, kn)), 1, 1], wear: 0.5 + i * 0.1, fx })); });
      let GR = I3(), GO = [0, 0, 0];
      if (die) { const roll = 1.45 * sstep(0, 0.7, kd), c0 = [0, 0.1, 0.1]; GR = mm(rz(0.25 * kd), rx(roll)); for (const p of B0) { p.o = vadd(vadd(c0, mv(GR, vsub(p.o, c0))), [0, 0.15 * kd, Math.sin(kd * Math.PI) * 0.25 - kd * 0.55]); p.R = mm(GR, p.R); } }
      else if (hit) { GR = ry(-0.22); GO = [-0.08, 0, 0.04]; for (const p of B0) { p.o = vadd(GO, mv(GR, p.o)); p.R = mm(GR, p.R); } }
      for (const p of B0) L.push(p);
      const sc0 = mv(GR, [0, 0, z0 + 0.62]);
      if (wi > 0 && !die) hz.push([vadd(GO, mv(GR, [0, 0, z0 - 0.05])), 1.25 * sx, CORAL_HI, 0.16 + 0.32 * Math.min(1, wi)], [vadd(GO, mv(GR, [0, 0, z0 - 0.2])), 0.6 * sx, '#FFE3C8', 0.12 + 0.3 * wi * ring]);
      if (die) hz.push([vadd(sc0, [0, 0, -0.3]), 1.1, CORAL_HI, 0.3 * (1 - kd)]);
      return { parts: L, halos: hz, occ: die ? [] : [[sc0[0] + GO[0], sc0[1] + GO[1], sc0[2] + GO[2], 0.82 * sx], [ball[0], ball[1], ball[2], 0.16]], shadow: die ? [1.1, 0.42, 0.26] : [1.18 * (1 + wi * 0.3), 0.42, 0.36] }; } };

  /* ---- the pipe eel: a thin ivory tube bent into an S, rising from a gold tail cap on the floor, gold bands at its joints, a flared bone
     trumpet at its head (a thin lip, a dark throat), three mouth lights round its upper rim. 'l1'..'l3' the lights kindling in turn, the
     S drawing in; 'fire' all three lit, the bell flared, coral light in its throat, the head thrust forward; 'hit' its head jerked away;
     'die' the S slumping to the floor, the bell tipping over ---- */
  const PE_N = 12, PE_BANDS = { 3: 1, 6: 1, 9: 1 };
  DEF.pipeeel = { ext: 2.8, nf: 6, yaw: 0.06, k: 0.9, modes: ['', 'l1', 'l2', 'l3', 'fire', 'hit', 'die'], few: { l1: 1, l2: 1, l3: 1, fire: 2, hit: 1 }, foot: 0.72, ink: 2.0,
    G: model('pipeeel', q => { const out = {}, Bd = () => GLM.builder(q);
      // (a segment of the tube: radius 1, length 1 along x; vA.y its length 0..1, for the growth rings)
      out.seg = (() => { const B = Bd(); B.surf((u, v) => [u, Math.cos(v * TAU), Math.sin(v * TAU)], NS(4, q), NS(12, q), () => IVORY, { flip: true, e: u => u }); return B.done(); })();
      out.joint = Bd().sph([0, 0, 0], 1, IVORY, 12).done();
      out.band = (() => { const B = Bd(); B.tube([-0.36, 0, 0], [0.36, 0, 0], 1.16, 1.16, BAND, { seg: 16, cap0: 'flat', cap1: 'flat' }); B.torX([0, 0, 0], 1.16, 0.1, BAND, { seg: 16, rseg: 4 }); return B.done(); })();
      out.bell = (() => { const B = Bd();
        B.lathe([[0, 0.15], [0.18, 0.165], [0.32, 0.21], [0.44, 0.3], [0.52, 0.41], [0.565, 0.48], [0.565, 0.48, LIP], [0.6, 0.505, LIP], [0.615, 0.48, LIP], [0.6, 0.455, LIP], [0.6, 0.455, THROAT], [0.5, 0.36, THROAT], [0.36, 0.22, THROAT], [0.16, 0.11, THROAT], [0.05, 0.0, THROAT]], IVORY, { seg: 22 });
        B.torX([0.03, 0, 0], 0.165, 0.035, BAND, { seg: 16, rseg: 5 });
        return B.done(); })();
      out.lamp = (() => { const B = Bd(); B.sph([0, 0, 0], 1, LAMP, 10); return B.done(); })();
      out.socket = Bd().torZ([0, 0, 0], 1, 0.35, BAND, { seg: 12, rseg: 4 }).done();
      out.cap = (() => { const B = Bd(); B.ell([0, 0, 0], [1, 1, 0.8], BAND, { seg: 12, rings: 6 }); B.tor([0, 0, 0.2], 0.9, 0.12, BAND, { seg: 14, rseg: 4 }); return B.done(); })();
      return out; }),
    pose(ph, md) { const lights = md[0] === 'l' ? clamp(+md.slice(1), 0, 3) : md === 'fire' ? 3 : 0, fire = md === 'fire' ? 1 : 0, hit = md === 'hit' ? 1 : 0, die = md === 'die', kd = die ? clamp(ph * 1.25, 0, 1) : 0, L = [], hz = [];
      const s = Math.sin(ph * TAU) * 0.12 * (lights || hit || die ? 0.3 : 1), draw = lights * 0.045 * (1 - fire), thrust = fire * (0.1 + 0.06 * Math.sin(ph * TAU * 2)), fx = kd * 0.8;
      // the centre line: the 2D's S (screen x, the height from the floor) made a curve in x-z with a little depth
      const C = u => { const x = -0.5 + u * 0.95 + Math.sin(u * TAU + 0.2) * 0.52 * (1 - u * 0.25) + s * u * 0.6 - draw * u * u * 2.2 + thrust * u * u * 1.4 - hit * 0.25 * u * u, zr = 0.16 + u * 2.7 * (1 - lights * 0.035) - hit * 0.1 * u, y = 0.12 * Math.sin(u * Math.PI * 2) * (1 - u * 0.4);
        if (!die) return [x, y, zr]; const lay = sstep(0, 0.8, kd); return [x * (1 - lay * 0.15) + lay * u * 0.6 - lay * 0.2, y + lay * 0.25 * Math.sin(u * 5), zr * (1 - lay) + lay * (0.12 + 0.06 * Math.sin(u * 7))]; };
      const rad = u => 0.105 + 0.075 * sstep(0, 0.35, u);
      const pts = []; for (let i = 0; i <= PE_N; i++) pts.push(C(i / PE_N));
      for (let i = 0; i < PE_N; i++) { const a = pts[i], b = pts[i + 1], r0 = rad((i + 0.5) / PE_N);
        L.push(bone('seg', a, b, { s: r0, sc: [vlen(vsub(b, a)) / r0, 1, 1], wear: 0.3 + i * 0.09, fx, glow2: hit * 0.35 })); if (i > 0) L.push(P('joint', a, I3(), { s: rad(i / PE_N) * 0.99, wear: 0.4 + i * 0.07, fx, glow2: hit * 0.35 })); }
      L.push(P('joint', pts[PE_N], I3(), { s: rad(1) * 0.99, wear: 0.9, fx, glow2: hit * 0.35 }));
      for (let i = 1; i < PE_N; i++) if (PE_BANDS[i]) { const tg = vsub(pts[i + 1], pts[i - 1]); L.push(P('band', pts[i], frameXZ(tg, [0, 0, 1]), { s: rad(i / PE_N), wear: 0.2 + i * 0.1, fx })); }
      { const tg = vsub(pts[1], pts[0]); L.push(P('cap', vsub(pts[0], vmul(vnrm(tg), 0.05)), frameXZ(vmul(tg, -1), [0, 0, 1]), { s: 0.13, sc: [1.25, 1, 1], wear: 0.6, fx })); }
      // the bell: at the head, turned toward you (the 2D's trumpet), flared as it fires; dying it tips over
      const tEnd = vnrm(vsub(pts[PE_N], pts[PE_N - 1])), bdir0 = vnrm(vlerp(tEnd, vnrm([1, 0.32, hit ? 0.75 : 0.15 + draw * 0.8]), 0.75)), bdir = die ? vnrm(vlerp(bdir0, [0.6, 0.5, -0.65], sstep(0.1, 0.8, kd))) : bdir0;
      const BR = frameXZ(bdir, [0, 0, 1]), bs = fire ? 1.12 : 1, bo = vsub(pts[PE_N], vmul(bdir, 0.03)), tgl = (lights * 0.25 + fire * 1.7) * (1 - kd);
      L.push(P('bell', bo, BR, { s: bs, glow: tgl, glow2: hit * 0.4, wear: 0.5, fx }));
      // the three mouth lights round the bell's upper rim, kindled one by one
      for (let i = 0; i < 3; i++) { const th = 0.3 + i * 1.27, lp = vadd(bo, mv(BR, [0.6 * bs, 0.53 * bs * Math.sin(th), 0.53 * bs * Math.cos(th)])), on = i < lights;
        L.push(P('socket', lp, frameXZ(mv(BR, [1, 0, 0]), mv(BR, [0, Math.sin(th), Math.cos(th)])), { s: 0.085, wear: 0.3 + i * 0.2, fx }), P('lamp', vadd(lp, mv(BR, [0, Math.sin(th) * 0.03, Math.cos(th) * 0.03])), I3(), { s: 0.07 * (on ? 1.15 : 1), glow: on ? 1.6 : 0, wear: 0.2 + i * 0.3, fx, outline: false }));
        if (on && !die) hz.push([lp, 0.32 + fire * 0.06, '#FFE0A8', 0.55], [lp, 0.7, CORAL_HI, 0.18]); }
      if (fire && !die) { const mp = vadd(bo, mv(BR, [0.62 * bs, 0, 0])); hz.push([mp, 1.05, CORAL_HI, 0.45], [mp, 0.45, '#FFF0D8', 0.5]); }
      const occ = []; for (let i = 1; i < PE_N; i += 2) occ.push([pts[i][0], pts[i][1], pts[i][2], rad(i / PE_N) * 1.1]); occ.push([bo[0] + bdir[0] * 0.3, bo[1] + bdir[1] * 0.3, bo[2] + bdir[2] * 0.3, 0.3]);
      return { parts: L, halos: hz, occ: die ? [] : occ, shadow: die ? [1.15, 0.38, 0.28] : [0.95, 0.3, 0.3] }; } };

  /* ---- the hush moth: a black oval furred body, a coral throat sac on its chest, glossy black eyes, two antennae, two broad cape-like
     wings of black velvet (coral veins, a pale bone eyespot near each top corner); it hovers with slow wingbeats, facing you as the 2D
     shows it. 'hush' settled low over its pad, the wings spread wide and down round it (framing the pad), the throat glowing; 'hit' the
     wings jerked up; 'die' the wings crumpling as it falls ---- */
  /* a wing's outline (x out from the body, z up; side +1), from the 2D's cape: the root along the body's side, the edge round from the
     bottom near the body, out past the bottom corner, up the outer edge to the top corner and back to the shoulder */
  const HM_EDGE = [[0.26, -1.18], [0.45, -1.4], [0.74, -1.38], [1.06, -1.08], [1.3, -0.48], [1.36, 0.1], [1.3, 0.6], [1.17, 0.95], [0.86, 1.04], [0.5, 0.9], [0.2, 0.56]];
  const hmWing = side => (u, v) => { const R = [0.06, -0.45 + 0.95 * v], E = crPt(HM_EDGE, v), x = R[0] + (E[0] - R[0]) * u, z = R[1] + (E[1] - R[1]) * u, cup = -0.2 * u * u - 0.05 * Math.sin(v * Math.PI) * u, wave = 0.03 * Math.sin(u * 5 + v * 7) * u;
    return [side * x, cup + wave, z]; };
  DEF.hushmoth = { ext: 3.0, nf: 6, yaw: 0, modes: ['', 'hush', 'hit', 'die'], few: { hush: 2, hit: 1 }, foot: 0.95, ink: 1.6,
    G: model('hushmoth', q => { const out = {}, Bd = () => GLM.builder(q);
      for (const [nm, side] of [['wingR', 1], ['wingL', -1]]) { const B = Bd(); B.surf(hmWing(side), NS(9, q), NS(20, q), () => WING, { flip: side < 0, e: u => u, a: (u, v) => v }); out[nm] = B.done(); }
      out.body = (() => { const B = Bd();
        B.ell([0, -0.02, -0.12], [0.32, 0.27, 0.5], FUR, { seg: 18, rings: 10 });
        B.ell([0, 0.02, 0.34], [0.3, 0.26, 0.26], FUR, { seg: 16, rings: 8 });
        for (let i = 0; i < 4; i++) { B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, -0.02, -0.3 + i * 0.13]); B.tor([0, 0, 0], 0.29 - Math.abs(i - 1.2) * 0.035, 0.035, FUR, { seg: 16, rseg: 4 }); B.pop(); }
        B.ell([0, 0.2, 0.2], [0.19, 0.085, 0.27], SAC, { seg: 14, rings: 8 });
        B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0.02, 0.55]); B.tor([0, 0, 0], 0.17, 0.075, FUR, { seg: 16, rseg: 5 }); B.pop();
        B.ell([0, 0.06, 0.7], [0.17, 0.16, 0.15], FUR, { seg: 14, rings: 8 });
        for (const sx of [1, -1]) B.ell([sx * 0.1, 0.17, 0.72], [0.065, 0.05, 0.07], EYE, { seg: 10, rings: 6 });
        return B.done(); })();
      out.ant = Bd().tube([0, 0, 0], [1, 0, 0], 0.022, 0.014, DBONE, { seg: 5 }).done();
      out.antTip = (() => { const B = Bd(); B.ell([0.5, 0, 0], [0.5, 0.06, 0.22], DBONE, { seg: 10, rings: 5 }); return B.done(); })();
      out.leg = Bd().tube([0, 0, 0], [1, 0, 0], 0.03, 0.012, DBONE, { seg: 5, cap1: false }).done();
      return out; }),
    pose(ph, md) { const hush = md === 'hush' ? 1 : 0, hit = md === 'hit' ? 1 : 0, die = md === 'die', kd = die ? clamp(ph * 1.25, 0, 1) : 0, L = [], hz = [];
      const fl = hush ? 0.3 + Math.sin(ph * TAU) * 0.1 : Math.sin(ph * TAU), bob = hush ? Math.sin(ph * TAU) * 0.02 : Math.sin(ph * TAU) * 0.08, fx = kd * 0.85;
      const z0 = die ? 1.85 * (1 - sstep(0, 0.75, kd)) + 0.32 * sstep(0, 0.75, kd) : hush ? 1.3 + bob : 1.85 + bob, B0 = [], tg = hush ? 1.5 + 0.3 * Math.sin(ph * TAU * 2) : 0.15;
      B0.push(P('body', [0, 0, 0], I3(), { glow: tg * (1 - kd), glow2: hit * 0.4, wear: 0.4, fx }));
      // the wings: a cape behind it, beating; hushing spread wide and down round the pad; struck jerked up; dying crumpled
      for (const side of [1, -1]) { const sweep = hush ? -0.35 : hit ? 0.8 : die ? 0.9 + 0.5 * kd : 0.15 + 0.32 * fl, dih = hush ? 0.3 : hit ? -0.45 : die ? 0.9 * kd : -0.08 * fl, sp = hush ? [1.35, 1, 0.56] : die ? [0.72 - 0.25 * kd, 1, 0.62 - 0.22 * kd] : [0.74, 1, 0.64];
        B0.push(P(side > 0 ? 'wingR' : 'wingL', [side * 0.17, -0.1, 0.22], mm(rx(hush ? 0.35 : 0.78), mm(rz(-side * sweep), ry(side * dih))), { sc: sp, glow: hush ? 0.9 : 0.15, glow2: hit * 0.12, wear: 0.35 + side * 0.1, fx })); }
      // the antennae: up and out from its head, feathered tips
      for (const sx of [1, -1]) { const a0 = [sx * 0.06, 0.12, 0.82], a1 = [sx * (0.22 + 0.03 * fl), 0.08, 1.08 - hit * 0.1], a2 = [sx * 0.42, 0.02, 1.18 - hit * 0.12 + 0.03 * fl];
        B0.push(bone('ant', a0, a1, { sc: [vlen(vsub(a1, a0)), 1, 1], fx, wear: 0.4 }), bone('ant', a1, a2, { sc: [vlen(vsub(a2, a1)), 1, 1], fx, wear: 0.5 }), bone('antTip', a2, vadd(a2, [sx * 0.2, -0.02, 0.06]), { s: 0.42, fx, wear: 0.6 })); }
      // six thin legs under it, reaching down to the pad as it hushes
      for (let i = 0; i < 3; i++) for (const sx of [1, -1]) { const h0 = [sx * 0.15, 0.1, 0.2 - i * 0.16], ft = hush ? [sx * (0.35 + i * 0.12), 0.25, -0.65 - i * 0.05] : [sx * (0.3 + i * 0.05), 0.18, -0.25 - i * 0.12];
        B0.push(bone('leg', h0, ft, { sc: [vlen(vsub(ft, h0)), 1, 1], fx, wear: 0.3 + i * 0.2 })); }
      let GR = rx(-0.12);
      if (hit) GR = mm(rx(0.12), ry(0.1)); if (die) GR = mm(rx(-0.12 + 1.1 * sstep(0.3, 1, kd)), ry(0.35 * kd));
      for (const p of B0) { p.o = vadd([0, 0, z0], mv(GR, p.o)); p.R = mm(GR, p.R); L.push(p); }
      const th = vadd([0, 0, z0], mv(GR, [0, 0.24, 0.25]));
      if (!die) hz.push([th, hush ? 0.85 : 0.45, CORAL_HI, hush ? 0.42 + 0.1 * Math.sin(ph * TAU * 2) : 0.14]); else hz.push([th, 0.6, CORAL_HI, 0.25 * (1 - kd)]);
      return { parts: L, halos: hz, occ: die ? [] : [[0, 0, z0 + 0.05, 0.36]], shadow: hush ? [1.9, 0.55, 0.3] : die ? [0.9, 0.3, 0.22] : [0.82, 0.2, 0.22] }; } };
  const TYPES = Object.keys(DEF);

  /* ======================= baking a sprite frame ======================= */
  let CUR_BIO = null, ACT = null, ACTT = -1e9;
  const gameDbg = () => { try { const D = typeof arc !== 'undefined' && arc && arc.game && arc.game._dbg; return D || null; } catch (e) { return null; } };
  const gameBio = () => { const D = gameDbg(); try { return D && D.F ? D.F.biome : null; } catch (e) { return null; } };
  const bio = () => CUR_BIO || gameBio() || 'scorehall';
  function active() { const t = nowMs(); if (t - ACTT < 250 && ACT != null) return ACT; ACTT = t; const b = CUR_BIO || gameBio(); ACT = (!b || !!LANDS[b]) && glBase(); return ACT; }
  const ST = { baked: 0, ms: 0, prov: 0, waitGL: 0, over: {}, lazy: 0, lazyK: [], hits: 0, deaths: 0, fx: { passes: 0, folded: 0, quads: 0, tells: 0, strikes: 0, notes: 0, tethers: 0, bursts: 0, corpses: 0, ms: 0 }, mini: 0 };
  const BW = { t: -1e9, n: 0, ms: 0 }, PROV = [];
  const playing = () => typeof arc !== 'undefined' && arc && arc.state === 'play';
  function budget() { const t = nowMs(); if (t - BW.t > 14) { BW.t = t; BW.n = 0; BW.ms = 0; flushProv(); } return !playing() || win('__CHO_NOBUDGET') === 1 || (BW.n < 2 && BW.ms < 4); }
  let PRAF = 0;
  function provTick() { if (PRAF || typeof requestAnimationFrame !== 'function') return; const f = () => { PRAF = 0; if (!PROV.length) return; if (nowMs() - BW.t > 14) { BW.t = nowMs(); BW.n = 0; BW.ms = 0; flushProv(); } if (PROV.length) PRAF = requestAnimationFrame(f); }; PRAF = requestAnimationFrame(f); }
  function flushProv() { if (glWait()) return; const MC = DunArt.monCache; for (let i = 0; i < 2 && PROV.length; i++) { const k = PROV.shift(); if (MC) { MC.delete(k); MC.delete(k + '|f'); } } }
  const fewOf = (D, md) => !D.few ? 0 : D.few[md] || 0;
  function bake(c, type, r, ph, o) {
    const D = DEF[type], md0 = (o && o.mode) || '', left = md0.charCodeAt(md0.length - 1) === 60, md1 = left ? md0.slice(0, -1) : md0, md = D && D.modes.includes(md1) ? md1 : '';
    if (D && glWait() && LANDS[bio()]) { ST.waitGL++; provTick(); if (PROV.length < 64) PROV.push(type + '|' + Math.max(4, Math.round(r)) + '|' + Math.floor(((ph % 1) + 1) % 1 * ((DunArt.NF && DunArt.NF[type]) || 4)) + '|' + (o && o.color) + '|' + md0); return false; }   /* (the GPU's context lost or still compiling: painted in 2D for now, rendered again once it is back) */
    if (!D || !active() || !D.G.on()) return false;
    if (!budget()) { ST.prov++; provTick(); PROV.push(type + '|' + Math.max(4, Math.round(r)) + '|' + Math.floor(((ph % 1) + 1) % 1 * ((DunArt.NF && DunArt.NF[type]) || 4)) + '|' + (o && o.color) + '|' + md0); return false; }
    const t0 = nowMs(); let ok = false;
    try { const Ps = D.pose(((ph % 1) + 1) % 1, md), V = { k: r * (D.k || 1), Rh: rz(D.yaw || 0), X0: 0, Y0: D.foot * r }, sh = Ps.shadow;   /* (none of these is baked facing each way: the engine mirrors the picture) */
      if (sh) blob(c, 0, V.Y0, sh[0] * r * 1.05, sh[1] * r * 1.05, sh[2]);
      ok = glPass(c, V, Ps.parts, { light: LANDS[bio()] ? bio() : 'scorehall', t: ph * 10, res: lowFx() ? 0.8 : 1, outline: D.ink || 1.8, occ: Ps.occ }, D.G);
      if (ok) { halos(c, V, Ps.halos); const half = c.canvas ? c.canvas.width / 2 : 0, b = D.G.box; if (half && b) { const ov = Math.max(-b[0], b[2], -b[1], b[3]) / half; if (ov > (ST.over[type] || 0)) ST.over[type] = +ov.toFixed(2); } }
    } catch (e) { failed(); if (typeof console !== 'undefined') console.warn('CHO_BROOD bake ' + type, e); ok = false; }
    const dt = nowMs() - t0; BW.n++; BW.ms += dt; ST.ms += dt; if (ok) { ST.baked++; if (playing()) { ST.lazy++; if (ST.lazyK.length < 24) ST.lazyK.push(type + '|' + Math.round(r) + '|' + md0); } }
    return ok;
  }
  /* the painters wrapped; the sprites' room (EXT) and frame counts (NF) the models' own while the GPU is used (the 2D art's otherwise) */
  const DA = typeof DunArt !== 'undefined' ? DunArt : null, MP = DA ? DA.MP : {}, EXT = DA ? DA.EXT : {}, NF = DA ? DA.NF : {}, ORIG = {};
  function wrapType(t) { if (ORIG[t]) return true; const p0 = MP[t]; if (typeof p0 !== 'function') return false; const e0 = EXT[t] || 1.6; ORIG[t] = { p0, e0 };
    MP[t] = function (c, r, ph, o) { if (bake(c, t, r, ph, o)) return; const md = (o && o.mode) || '';
      if (md.charCodeAt(md.length - 1) === 60) { c.save(); c.scale(-1, 1); p0(c, r, ph, Object.assign({}, o, { mode: md.slice(0, -1) })); c.restore(); return; }
      return p0(c, r, ph, o); };
    try { Object.defineProperty(EXT, t, { get: () => (active() ? DEF[t].ext : ORIG[t].e0), set: v => { ORIG[t].e0 = v; }, configurable: true, enumerable: true }); } catch (e) { /* (kept as it was) */ }
    const n0 = NF[t] || 4; ORIG[t].n0 = n0; if (DEF[t].nf && DEF[t].nf !== n0) { try { Object.defineProperty(NF, t, { get: () => (active() ? DEF[t].nf : ORIG[t].n0), set: v => { ORIG[t].n0 = v; }, configurable: true, enumerable: true }); } catch (e) { NF[t] = DEF[t].nf; } }
    return true; }
  if (DA) { for (const t of TYPES) wrapType(t);
    /* (the sprite cache's door: a still pose's frames asked under one frame's name, so they share its picture) */
    const MS0 = DunArt.monSprite; if (typeof MS0 === 'function' && !MS0.__chob) { const ms = function (type, rpx, ph, color, mode, flash) { const D = DEF[type];
        if (D && D.few && active()) { const m0 = mode || '', md = m0.charCodeAt(m0.length - 1) === 60 ? m0.slice(0, -1) : m0, k = fewOf(D, md); if (k) { const nf = D.nf || 4, fi = Math.floor(((ph % 1) + 1) % 1 * nf), per = Math.max(1, Math.floor(nf / k)); ph = (Math.min(k - 1, Math.floor(fi / per)) * per + 0.5) / nf; } }
        return MS0.call(this, type, rpx, ph, color, mode, flash); }; ms.__chob = 1; DunArt.monSprite = ms; } }

  /* ======================= in play: the hit poses, the corpses ======================= */
  const SKf = () => Math.min((typeof arc !== 'undefined' && arc && arc.dpr) || 1, 2);
  const ATTACK = { w1: 1, w2: 1, w3: 1, w4: 1, ring: 1, l1: 1, l2: 1, l3: 1, fire: 1, hush: 1 };
  /* the picture each of ours shows this frame (set just before the monsters are drawn; the simulation never reads m.mode) */
  function showModes(X) { const t = X.g.t;
    for (const m of X.mons) { const D = DEF[m.type]; if (!D || m.dead || m.boss) continue;
      if (m.kmHp == null) m.kmHp = m.hp; if (m.hp < m.kmHp - 1e-6) { m.kmHitT = t; ST.hits++; } m.kmHp = m.hp;
      const struck = m.kmHitT != null && t - m.kmHitT < 0.22 && t >= m.kmHitT;
      if (struck && !(typeof m.mode === 'string' && ATTACK[m.mode])) m.mode = 'hit';
      else if (m.mode === 'hit' && !struck) m.mode = null; } }
  /* the slain: their death frames left on the floor for 0.6 s, a burst of their matter under them */
  const CORPSE_T = 0.6, DIEFX = { bellmite: 0, pipeeel: 1, hushmoth: 2 };
  function watchDeaths(X, LAY, dt) { const seen = LAY.seen2; seen.clear();
    for (const m of X.mons) { if (!DEF[m.type] || m.boss) continue; seen.add(m); if (!LAY.alive.has(m)) LAY.alive.set(m, 1); }
    for (const m of LAY.alive.keys()) { const gone = !seen.has(m) || m.dead || m.hp <= 0; if (!gone) continue; LAY.alive.delete(m);
      if ((m.dead || m.hp <= 0) && m.falling == null && LAY.corpses.length < 40) { LAY.corpses.push({ type: m.type, x: m.x, y: m.y, r: m.r, color: m.color, face: m.face || 1, t: 0 }); ST.deaths++;
        if (!calm()) burst(m.x, m.y, m.r * (m.type === 'hushmoth' ? 3.2 : 2.7), DIEFX[m.type] || 0, pal().burst, 0.6); } }
    for (let i = LAY.corpses.length - 1; i >= 0; i--) { const q = LAY.corpses[i]; q.t += dt; if (q.t >= CORPSE_T) LAY.corpses.splice(i, 1); } }
  function drawCorpses(c, X, LAY) { if (!LAY.corpses.length || !active()) return; const T = X.Tz(), zoom = (X.g && X.g.zoom) || 1, TS = T / zoom, SK = SKf(), k2 = zoom / SK, VW = X.W ? X.W() : 1e5, VH = X.H ? X.H() : 1e5;
    for (const q of LAY.corpses) { const D = DEF[q.type]; if (!D) continue; const Xs = X.sx(q.x), Ys = X.sy(q.y); if (Xs < -T * 3 || Xs > VW + T * 3 || Ys < -T * 3 || Ys > VH + T * 3) continue;
      const u = q.t / CORPSE_T, fi = Math.min(3, Math.floor(u / 0.62 * 4)), left = q.face < 0, nf = D.nf || 4, s = DunArt.monSprite(q.type, q.r * TS * SK, (Math.floor(fi * nf / 4) + 0.5) / nf, q.color, 'die', false);
      c.save(); c.globalAlpha = u < 0.75 ? 1 : 1 - (u - 0.75) / 0.25; c.translate(Xs, Ys); if (left) c.scale(-1, 1);   /* (death frames baked facing right only, mirrored: they last 0.6 s) */ c.drawImage(s.cv, -s.half * k2, -s.half * k2, s.half * 2 * k2, s.half * 2 * k2); c.restore(); ST.fx.corpses++; } }

  /* ======================= their attacks on the GPU (FGFX kinds 920..925, laid over) ======================= */
  const FGX = () => { try { const F = self.NIDHOGG_MOVES && self.NIDHOGG_MOVES.FGFX; return F && F.usable() ? F : null; } catch (e) { return null; } };
  const fxOn = () => win('__CHO_FX') !== 0 && win('__DUN_GL') !== 0 && !!FGX();
  /* each land's colours for them: deep on the Silent Score's pale bone (a tell must read on a pale floor; a deep plum, never the warning
     red), bright coral and gold on the maroon plates and the dark */
  const PAL = { scorehall: { pulse: '#7A2E62', line: '#8A5418', note: '#C8504E', hush: '#8A3A5A', tether: '#9C3A5C', burst: '#7A2E52', deep: 1 },
    breathworks: { pulse: '#FFC090', line: '#FFC67E', note: '#FF9E8C', hush: '#FFB0A0', tether: '#FFA898', burst: '#FFB4A4', deep: 0 },
    resonance: { pulse: '#FFCB94', line: '#FFD488', note: '#FFA690', hush: '#FFB8A8', tether: '#FFB0A0', burst: '#FFC0B0', deep: 0 } };
  const pal = () => PAL[bio()] || PAL.scorehall;
  const LAY = { g: null, ft: -1e9, live: false, zones: null, tells: [], bursts: [], alive: new Map(), seen2: new Set(), corpses: [], seen: new WeakSet(), X: null };
  const DRAWN = () => !!LAY.g && LAY.live && Math.abs(LAY.ft - LAY.g.t) < 0.3;
  const burst = (x, y, R, mode, col, max) => { if (LAY.bursts.length < 48) LAY.bursts.push({ x, y, R, mode, col, t: 0, max: max || 0.5, sd: Math.random() * 40 }); };
  const MINE = { bellmite: 1, pipeeel: 1, hushmoth: 1, cadencepet: 2, bellowspet: 2, hushpet: 2 };
  const srcType = s => (s && ((s.bk && s.bk.id) || s.type)) || '';
  /* a tell of theirs: the bell mite's circle (920), the pipe eel's line (921) */
  function tagZone(z) { if (!z || LAY.seen.has(z)) return; LAY.seen.add(z);
    const ty = srcType(z.src); if (z.kind !== 'warn' || z.own === 'pet' || z.drawn || !(ty === 'bellmite' || ty === 'pipeeel')) return;
    if (ty === 'bellmite' && z.shape) return; if (ty === 'pipeeel' && z.shape !== 'line') return;
    z.drawn = DRAWN; z.kmSd = Math.random() * 40; z.kmBy = ty; LAY.tells.push(z); }
  /* a note of theirs, on the engine's own GPU pass (an eel's, a moth's, Cadence's) */
  function paintNote(Q, X, Y, r, T, b) { ST.fx.notes++; const sd = (b.kmSd = b.kmSd || Math.random() * 40), a = Math.atan2(b.vy || 0, b.vx || 1), R = r * 3.0, ca = Math.cos(a), sa = Math.sin(a);
    Q.quad(922, X, Y, ca * R, sa * R, -sa * R * 0.7, ca * R * 0.7, b.kmCol, 1, 0, sd + CALM(), b.kmMode || 0); return true; }
  function tagShot(b) { if (!b || b.paint || b.mine || b.kmk) return; const ty = srcType(b.src); if (!MINE[ty]) return; b.kmk = 1;
    const md = ty === 'hushmoth' ? 1 : MINE[ty] === 2 ? 2 : 0, p = pal(); b.kmMode = md; b.kmCol = md === 1 ? p.hush : md === 2 ? (p.deep ? '#8A5418' : '#FFD08A') : p.note; b.paint = paintNote; }
  function tagNew(X, E, ne, Z, nz) {
    if (E && E.length > ne) for (let i = ne; i < E.length; i++) tagShot(E[i]);
    if (Z) { LAY.zones = Z; if (Z.length > nz) for (let i = nz; i < Z.length; i++) tagZone(Z[i]); } }
  if (typeof DunAI !== 'undefined') { const { mon, boss } = DunAI;
    const wrapAI = (tab, t) => { const f0 = tab[t]; if (typeof f0 !== 'function' || f0.__chob) return;
      const w = function (m, A, X) { const E = X && X.eshots, Z = X && X.zones, ne = E ? E.length : 0, nz = Z ? Z.length : 0;
        const r = f0.apply(this, arguments);
        try { if (LAY.live) tagNew(X, E, ne, Z, nz); } catch (e) { /* (only the pictures) */ }
        return r; };
      w.__chob = 1; w.toString = () => String(f0); for (const k in f0) { try { w[k] = f0[k]; } catch (e) { /* */ } } tab[t] = w; };
    LAY.wrap = () => { for (const t of ['bellmite', 'pipeeel', 'hushmoth']) wrapAI(mon, t); for (const t of ['cadencepet', 'bellowspet', 'hushpet']) wrapAI(boss, t); };
    LAY.wrap(); }
  /* the environment's ground pass (20zy3 CHO_PROPS): my quads are laid by a hook it calls inside its pass (onGround); my own pass is the fallback */
  const CP = () => { try { return typeof CHO_PROPS !== 'undefined' ? CHO_PROPS : null; } catch (e) { return null; } };
  const ceLive = X => { try { const C = CP(); return !!(C && typeof C.live === 'function' && C.live(X)) && win('__CHO_FOLD') !== 0; } catch (e) { return false; } };
  let HOOKED = false;
  function hookCE() { if (HOOKED) return; const C = CP(); if (!C || !Array.isArray(C.onGround)) return; HOOKED = true;
    C.onGround.push(function kmGround(Q, X) { try { const L = LAY.L; if (!L || !LAY.live || !active() || !fxOn() || win('__CHO_FOLD') === 0) return 0; return L.fold(Q, X); } catch (e) { return 0; } });
    // (the corpses' pictures on the floor before that pass, so every tell lies over them)
    if (Array.isArray(C.beforeGround)) C.beforeGround.push(function kmCorpses(c, X) { try { const L = LAY.L; if (!L || !LAY.live || !LAY.g) return; drawCorpses(c, LAY.X, LAY); LAY.corpT = LAY.g.t; } catch (e) { /* */ } }); }
  const padsOf = X => { try { return typeof CHO !== 'undefined' && CHO.pads ? CHO.pads(X) : []; } catch (e) { return []; } };
  const silenced = p => { try { return typeof CHO !== 'undefined' && CHO.silenced ? CHO.silenced(p) : false; } catch (e) { return false; } };
  /* the layer: its quads in the environment's pass (or one of its own, made only when something shows) */
  function fxLayer(X) {
    LAY.g = X.g; LAY.X = X; LAY.ft = -1e9; LAY.live = true; LAY.tells.length = 0; LAY.bursts.length = 0; LAY.zones = null; LAY.alive.clear(); LAY.corpses.length = 0; LAY.foldT = null; LAY.hush = new Map();
    hookCE(); for (const t of TYPES) wrapType(t); if (LAY.wrap) LAY.wrap();
    const live = z => z.life > 0 && (!LAY.zones || LAY.zones.indexOf(z) >= 0);
    const API = {
      update(dt) { const on = fxOn(), t = X.g.t; try { trim(); } catch (e) { /* */ } hookCE();
        if (!LAY.zones && X.zones) LAY.zones = X.zones;
        // (anything of theirs the wraps missed (a wrap laid over mine later): tagged here, before it is drawn)
        if (X.zones) for (const z of X.zones) if (!LAY.seen.has(z)) tagZone(z);
        if (X.eshots) for (const b of X.eshots) if (!b.kmk && !b.paint) tagShot(b);
        // (the bursts aged first, so a strike born this frame is drawn at least once however long the frame)
        for (let i = LAY.bursts.length - 1; i >= 0; i--) { const b = LAY.bursts[i]; b.t += dt; if (b.t >= b.max) LAY.bursts.splice(i, 1); }
        // (a tell that ran out: its strike)
        for (let i = LAY.tells.length - 1; i >= 0; i--) { const z = LAY.tells[i]; if (live(z)) continue; LAY.tells.splice(i, 1);
          const src = z.src, ok = z.kmBy === 'bellmite' ? !!(src && !src.dead && src.pulses) : !!(src && !src.dead);
          if (on && ok && LAY.bursts.length < 48) LAY.bursts.push({ strike: 1, x: z.x, y: z.y, a: z.a || 0, len: z.len || 0, w: z.w || 0, r: z.r || 0, shape: z.shape || 'circle', by: z.kmBy, t: 0, max: z.shape === 'line' ? 0.4 : 0.45, sd: z.kmSd || 0 }); }
        // (the hush moths on their pads: how long each has held one, for its shade's fade)
        for (const p of padsOf(X)) { const m = p.silencer; if (m && silenced(p)) LAY.hush.set(p, Math.min(1, (LAY.hush.get(p) || 0) + dt * 3)); else if (LAY.hush.has(p)) { const k = LAY.hush.get(p) - dt * 4; if (k <= 0) LAY.hush.delete(p); else LAY.hush.set(p, k); } }
        try { watchDeaths(X, LAY, dt); } catch (e) { /* (only pictures) */ } },
      /* every quad of this layer laid through Q (anything with .quad(...)): the environment's ground pass, or a pass of its own */
      emit(Q) { const T = X.Tz(), p = pal(), K = CALM(), VW = X.W ? X.W() : 1e5, VH = X.H ? X.H() : 1e5, vis = (x, y, R) => x + R > -40 && x - R < VW + 40 && y + R > -40 && y - R < VH + 40; let n = 0;
        const lane = (ax, ay, a, len, w, col, q0, sd, lit) => { const dx = Math.cos(a), dy = Math.sin(a), L2 = len * T / 2, W2 = Math.max(0.4, w) * T * 0.62; Q.quad(921, ax + dx * L2, ay + dy * L2, dx * L2, dy * L2, -dy * W2, dx * W2, col, TELL_K, q0, sd + 100 * (lit || 0) + K, len / Math.max(0.3, w)); n++; };
        const disc = (ax, ay, r, col, q0, sd) => { const R = r * T; Q.quad(920, ax, ay, R / 0.88, 0, 0, R / 0.88, col, TELL_K, q0, sd + K, 0); n++; };   /* v621 FH: the tells and their strikes red, at 0.6 (12b) */
        // the shade of a hushing moth's spread wings on its pad, and the tether from the pad up into the moth
        for (const [pd, k] of LAY.hush) { const Xs = X.sx(pd.x), Ys = X.sy(pd.y), R = pd.r * T * 0.82 / 0.8 * 1.12; if (!vis(Xs, Ys, R)) continue;
          Q.quad(925, Xs, Ys, R, 0, 0, R, p.tether, 1, k, pd.x * 3.7 % 40 + K, 0); n++;
          const m = pd.silencer; if (!m || !silenced(pd)) continue; const ax = Xs, ay = Ys, bx = X.sx(m.x), by = X.sy(m.y) - T * 0.6, hx = (bx - ax) / 2, hy = (by - ay) / 2, l = Math.hypot(hx, hy) || 1, w = T * 0.36;
          Q.quad(924, ax + hx, ay + hy, hx, hy, -hy / l * w, hx / l * w, p.tether, 1, k, m.x * 3.1 % 40 + K, l / w); n++; ST.fx.tethers++; }
        // the tells: each on its zone's own circle or line, filling to its own time
        for (const z of LAY.tells) { if (!live(z)) continue; const u = z.max ? clamp(1 - z.life / z.max, 0, 1) : 0.5, Xs = X.sx(z.x), Ys = X.sy(z.y); if (!vis(Xs, Ys, (z.len || z.r || 1) * T * 1.2)) continue; ST.fx.tells++;
          if (z.shape === 'line') { const m = z.src, lit = m && !m.dead ? (m.fireN > 0 ? 3 : clamp(m.lights || 0, 0, 3)) : 0; lane(Xs, Ys, z.a, z.len, z.w, TELL_RED, u, z.kmSd, lit); }
          else disc(Xs, Ys, z.r, TELL_RED, u, z.kmSd); }
        // the strikes and bursts: the pulse's shock ring, the volley's line fading, the matter of the slain
        for (const b of LAY.bursts) { const k = Math.min(1, b.t / b.max), Xs = X.sx(b.x), Ys = X.sy(b.y); if (!vis(Xs, Ys, (b.len || b.r || b.R || 1) * T * 1.2)) continue;
          if (b.strike) { ST.fx.strikes++; if (b.shape === 'line') lane(Xs, Ys, b.a, b.len, b.w, TELL_RED, 1 + k, b.sd, 3); else disc(Xs, Ys, b.r, TELL_RED, 1 + k, b.sd); }
          else { ST.fx.bursts++; const R = b.R * T; Q.quad(923, Xs, Ys - (b.mode === 2 ? T * 0.4 : T * 0.15), R, 0, 0, R * 0.8, b.col, 1, k, b.sd + K, b.mode || 0); n++; } }
        ST.fx.quads += n; return n; },
      /* (from the environment's pass: CHO_PROPS.onGround) every quad folded into it: no pass of this layer's own */
      fold(Q) { const g = X.g; LAY.ft = g.t; LAY.foldT = g.t; let n = 0; try { n = this.emit(Q); } catch (e) { /* */ } ST.fx.folded++; return n; },
      drawGround(c) { const g = X.g; if (!active()) return;
        try { showModes(X); } catch (e) { /* */ } if (LAY.corpT !== g.t) try { drawCorpses(c, X, LAY); } catch (e) { /* */ }
        if (!fxOn()) return; if (LAY.foldT === g.t) return;   /* (already laid in the environment's pass this frame) */
        if (ceLive(X) && HOOKED && LAY.foldT != null && g.t - LAY.foldT < 0.2 && g.t >= LAY.foldT) { LAY.ft = g.t; return; }   /* (the environment's pass lays them, later in this frame: it has been) */
        LAY.ft = g.t;
        if (!LAY.tells.length && !LAY.bursts.length && !LAY.hush.size) return;   /* (nothing to draw: no pass) */
        // (the fallback: the environment's pass not running here) one pass of its own
        const F = FGX(); if (!F) return; let Q = null; try { Q = F.begin(c, null); } catch (e) { Q = null; } if (!Q) return; const tq = nowMs();
        try { this.emit(Q); } catch (e) { /* (the pass still closes) */ } ST.fx.passes++;
        try { F.flush(c); } catch (e) { /* */ } ST.fx.ms += nowMs() - tq; } };
    LAY.L = API; return API;
  }
  const RF = () => { try { return typeof RIFT_BY_ID !== 'undefined' ? RIFT_BY_ID.choir : null; } catch (e) { return null; } };
  try { const Rf = RF(); if (Rf && !Rf.__chobES) { Rf.__chobES = 1; const es0 = Rf.everyStage;
    Rf.everyStage = function (X, self2, H) { const a = (typeof es0 === 'function' ? es0.apply(this, arguments) : null) || {}; let L = null; try { L = fxLayer(X); } catch (e) { L = null; } if (!L) return a;
      return Object.assign({}, a, { update(dt) { if (a.update) a.update(dt); L.update(dt); }, drawGround(c) { if (a.drawGround) a.drawGround(c); L.drawGround(c); }, drawOver(c) { if (a.drawOver) a.drawOver(c); } }); }; } } catch (e) { /* (no rift) */ }

  /* ======================= the mini bosses: giant evil Cocopets, themed for the Choir ======================= *
     (v469..v481's way, 20s7 / 20u6f / 20zb5 / 20zi5 / 20zt5 / 20zo5): riftFight (20m) takes the mini's look from Rf.miniEvil instead of a
     random Rift-touched pet, and its stage arms it as the far gate's guardian (EVIL_MINI.arm, keep: its own moves (20zy2), health and
     blows, its hit size), drawn, woken and felled by EVIL_MINI's layer on the GPU (PetGL, its poses baked). */
  const MINI_LOOK = {
    cadencepet: { name: 'Cadence the Unbroken Beat', short: 'Cadence', el: 'crystal', seed: 9811, sub: 'A Rift-touched Cocopet keeps the Silent Score\'s time', hint: { fur: 'stone', horns: 'ram', tail: 'ribbon', ears: 'feather', armor: true },
      palette: { tint: '#D9C9A5', tintK: 0.82, pal: { sec: '#A58A4E', cheek: '#5C3550' }, col: '#F2E8CF', glow: '#F6BDB2', core: '#FFFFFF' } },
    bellowspet: { name: 'Bellows the Drawn Breath', short: 'Bellows', el: 'fire', seed: 9839, sub: 'A Rift-touched Cocopet heaves in the Breathworks', hint: { fur: 'scaly', horns: 'devil', wings: 'bat', tail: 'spade', armor: true },
      palette: { tint: '#5C3550', tintK: 0.86, pal: { sec: '#D4B978', cheek: '#1D0E1A' }, col: '#DA8F86', glow: '#F6BDB2', core: '#FFE3C8' } },
    hushpet: { name: 'Hush the Closed Mouth', short: 'Hush', el: 'dark', seed: 9871, sub: 'A Rift-touched Cocopet silences the Resonating Depths', hint: { fur: 'feather', wings: 'feather', ears: 'feather', tail: 'feather', armor: true },
      palette: { tint: '#1E141C', tintK: 0.9, pal: { sec: '#DA8F86', cheek: '#341C2F' }, col: '#D4B978', glow: '#D4B978', core: '#F6BDB2' } } };
  const EMI = () => { try { return (typeof self !== 'undefined' && self.EVIL_MINI) || null; } catch (e) { return null; } };
  const SPECS = {};
  function miniSpec(id, B) { if (SPECS[id]) return SPECS[id]; const E = EMI(), L = MINI_LOOK[id]; if (!E || !E.specOf || !L) return null;
    return (SPECS[id] = E.specOf(Object.assign({}, L, { hp: (B && B.hp) || 1, dmg: (B && B.dmg) || 1, r: (B && B.r) || 1.4, spd: (B && B.spd) || 1.8 }))); }
  try { const Rf = RF(); if (Rf && !Rf.__chobMini) { Rf.__chobMini = 1;
    const me0 = Rf.miniEvil; Rf.miniEvil = id => { if (MINI_LOOK[id]) { try { const E = EMI(), d = miniSpec(id, BOSSES.find(b => b.id === id)); if (E && d) return E.evilOf(d); } catch (e) { /* (a random one) */ } } return me0 ? me0(id) : null; };
    for (const S of Rf.stages) { if (S.kind !== 'fight' || !MINI_LOOK[S.mini] || S.__chobArm) continue; S.__chobArm = 1; const ex0 = S.extra;
      S.extra = (X, self2, H) => { const xm = (ex0 ? ex0(X, self2, H) : null) || {};
        const E = EMI(); if (!E || !E.arm || !E.layer) return xm;
        const m = X.mons.find(q => q && q.boss && q.lesser && !q.dead && q.bk && q.bk.id === S.mini && !q.calMini), d = m && miniSpec(S.mini, m.bk); if (!m || !d) return xm;
        let gm = null; try { E.arm(X, m, Object.assign({}, d, { r: m.evK ? m.r / m.evK : m.r }), { keep: true, home: { x: m.x, y: m.y }, sub: d.sub || MINI_LOOK[S.mini].sub, wakeR: 9.5 }); m.bname = d.name; gm = E.layer(X); ST.mini++; } catch (e) { if (typeof console !== 'undefined') console.warn('CHO_BROOD mini', e); return xm; }
        return Object.assign(xm, { update: (u0 => dt => { if (u0) u0(dt); gm.update(dt); })(xm.update), drawGround: (g0 => c => { if (g0) g0(c); gm.drawGround(c); })(xm.drawGround), drawOver: (o0 => c => { if (o0) o0(c); gm.drawOver(c); })(xm.drawOver) }); }; } } } catch (e) { /* (no rift) */ }

  /* ======================= warming on the loading screen, and letting go ======================= */
  const KEEP = new Set(TYPES);
  /* the summons a boss fight brings */
  const BOSS_BROOD = { veyra: ['hushmoth'], heart: ['hushmoth'] };
  function preload(Pp) {
    try { CUR_BIO = Pp && Pp.F && Pp.F.biome || null; ACTT = -1e9; } catch (e) { CUR_BIO = null; }
    if (!DA) return []; for (const t of TYPES) wrapType(t);
    if (!active()) return [];
    const want = new Map(), add = (t, rpx) => { if (!DEF[t] || !(rpx > 0) || typeof MON === 'undefined' || !MON[t]) return; const key = t + '|' + Math.max(4, Math.round(rpx)); if (!want.has(key)) want.set(key, [t, rpx, MON[t].color]); };
    for (const m of (Pp.mons || []).concat(Pp.reserve || [])) if (m && !m.dead && !m.boss && !m.fiend && DEF[m.type]) add(m.type, m.r * Pp.T * Pp.k);
    const S = Pp.S, mp = t => (typeof Pp.monPx === 'function' ? Pp.monPx(t) : 0);
    if (S && S.kind !== 'boss') for (const t of TYPES) if (MON[t] && MON[t].bio && MON[t].bio.includes(Pp.F && Pp.F.biome)) add(t, mp(t));
    const fid = Pp.F && Pp.F.fiend && Pp.F.fiend.id; if (fid && BOSS_BROOD[fid]) for (const t of BOSS_BROOD[fid]) add(t, mp(t));
    const jobs = [];
    jobs.push(() => { for (const t of new Set([...want.values()].map(w => w[0]))) DEF[t].G.on(); });
    for (const [t, rpx, col] of want.values()) { const D = DEF[t], nf = D.nf || 4; for (const md of D.modes) { const k = fewOf(D, md) || (md === 'die' ? 4 : nf); jobs.push(() => { for (let f = 0; f < k; f++) DunArt.monSprite(t, rpx, md === 'die' ? (Math.floor(f * nf / 4) + 0.5) / nf : (f * Math.floor(nf / k) + 0.5) / nf, col, md, false); }); } }
    // (the attacks' GPU kinds compiled with the rest: one quad of each, drawn off screen)
    jobs.push(() => { const F = FGX(); if (!F || typeof document === 'undefined') return; const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'); let Q = null; try { Q = F.begin(x, null); } catch (e) { Q = null; } if (!Q) return; for (let k = 920; k <= 925; k++) Q.quad(k, 32, 32, 20, 0, 0, 20, '#FF9E8C', 0.6, 0.5, 1, 2); try { F.flush(x); } catch (e) { /* */ } });
    return jobs;
  }
  try { const Rf = RF(); if (Rf && !Rf.__chobPre) { Rf.__chobPre = 1; const p0 = Rf.preload; Rf.preload = function (Pp) { let a = null; if (typeof p0 === 'function') { try { a = p0.apply(this, arguments); } catch (e) { a = null; } } let b = []; try { b = preload(Pp); } catch (e) { b = []; } return (Array.isArray(a) ? a : []).concat(b); }; } } catch (e) { /* (no rift) */ }
  /* (pictures held: each canvas counted once, though a still pose's frames share it) */
  function mem() { const MC = DA && DunArt.monCache, by = {}, seen = new Set(); let px = 0, n = 0; if (MC) for (const [k, s] of MC) { const t = k.slice(0, k.indexOf('|')); if (!KEEP.has(t) || !s || !s.cv || seen.has(s.cv)) continue; seen.add(s.cv); const p = s.cv.width * s.cv.height; px += p; n++; by[t] = (by[t] || 0) + p; }
    const MB = {}; for (const t in by) MB[t] = +(by[t] * 4 / 1048576).toFixed(2); return { n, px, MB: +(px * 4 / 1048576).toFixed(2), by: MB }; }
  /* (a cap on the pictures held, as the other broods': past it the least recently used of ours are let go. Checked once a second) */
  const CAP_PX = () => (lowFx() ? 2.4e6 : 5.2e6);
  let TRIM_T = -1e9, TRIMMED = 0;
  function trim() { const t = nowMs(); if (t - TRIM_T < 1000) return; TRIM_T = t; const MC = DA && DunArt.monCache; if (!MC) return; let px = 0; const mine = [], seen = new Set();
    for (const [k, s] of MC) { const ty = k.slice(0, k.indexOf('|')); if (!KEEP.has(ty) || !s || !s.cv) continue; if (!seen.has(s.cv)) { seen.add(s.cv); px += s.cv.width * s.cv.height; } mine.push(k); }
    const cap = CAP_PX(); if (px <= cap) return; for (const k of mine) { if (px <= cap * 0.75) break; const s = MC.get(k); MC.delete(k); let shared = false; for (const s2 of MC.values()) if (s2 && s && s2.cv === s.cv) { shared = true; break; } if (s && s.cv && !shared) { px -= s.cv.width * s.cv.height; s.cv.width = 1; s.cv.height = 1; } TRIMMED++; } }
  function gpuBuffers() { let n = 0; for (const G of MODELS) if (G.MESH) for (const k in G.MESH) if (G.MESH[k] && G.MESH[k].gl) n++; return n; }
  let REL_N = 0;
  function release() { const MC = DA && DunArt.monCache; if (MC) for (const k of [...MC.keys()]) { const t = k.slice(0, k.indexOf('|')); if (!KEEP.has(t)) continue; const s = MC.get(k); MC.delete(k); if (s && s.cv && s.cv.width > 1) { s.cv.width = 1; s.cv.height = 1; } }
    for (const G of MODELS) if (G.MESH && typeof GLM !== 'undefined' && GLM.free) for (const k in G.MESH) if (G.MESH[k]) GLM.free(G.MESH[k]);
    PROV.length = 0; if (PRAF && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(PRAF); PRAF = 0; CUR_BIO = null; ACT = null; ACTT = -1e9; REL_N++;
    LAY.g = null; LAY.X = null; LAY.live = false; LAY.L = null; LAY.foldT = null; LAY.tells.length = 0; LAY.bursts.length = 0; LAY.zones = null; LAY.alive.clear(); LAY.corpses.length = 0; if (LAY.hush) LAY.hush.clear(); }
  try { if (typeof BEL !== 'undefined' && BEL && Array.isArray(BEL.onRelease)) BEL.onRelease.push(release); } catch (e) { /* (no rift hook) */ }
  try { const GD = typeof GAMES !== 'undefined' && GAMES.dungeon; if (GD && GD.create && !GD.__chobRel) { const c0 = GD.create; GD.__chobRel = 1; GD.create = function () { const api = c0.apply(this, arguments); if (api && typeof api.destroy === 'function') { const d0 = api.destroy; api.destroy = function () { try { release(); } catch (e) { /* (nothing held) */ } return d0.apply(this, arguments); }; } return api; }; } } catch (e) { /* (no dungeon) */ }
  return { DEF, MINI_LOOK, miniSpec, TYPES, LIGHT, PAL, bake, preload, release, mem, active, fxOn, get why() { let ok = null; try { ok = typeof GLM !== 'undefined' && GLM.ok(); } catch (e) { ok = false; } return { nogl: NOGL, fails: FAILS, glmOk: ok, glm: typeof GLM !== 'undefined' ? GLM.stats : null, bio: bio(), hooked: HOOKED }; }, get gpuBuffers() { return gpuBuffers(); },
    get stats() { return Object.assign({ prov: PROV.length, models: MODELS.map(G => ({ name: G.name, tris: G.tris, meshMs: +G.meshMs.toFixed(1), passMs: +G.ms.toFixed(2), n: G.n })), released: REL_N, trimmed: TRIMMED, bio: bio(), tells: LAY.tells.length, bursts: LAY.bursts.length, corpses: LAY.corpses.length, hush: LAY.hush ? LAY.hush.size : 0, hooked: HOOKED, wrapped: Object.keys(ORIG) }, ST); },
    get bio() { return bio(); }, set bio(v) { CUR_BIO = v; ACTT = -1e9; }, env: () => ({ DunArt: DA, MON: typeof MON !== 'undefined' ? MON : null, BIOMES: typeof BIOMES !== 'undefined' ? BIOMES : null, GLM: typeof GLM !== 'undefined' ? GLM : null, CHO: typeof CHO !== 'undefined' ? CHO : null }) };
})();
if (typeof window !== 'undefined') window.CHO_BROOD = CHO_BROOD;
