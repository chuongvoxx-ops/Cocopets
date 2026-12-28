/* ---------- (v517 CB) CAL_BROOD: Rift 0's brood in three dimensions, baked once so a crowd stays light ----------
   The user (2026-12-15): "Overall I want you to polish up all the assets in this floor to be better and more realistic and
   on the same level as rift 3, including the monsters. Need to watch the performance of the game though the monsters need
   to be light as is."

   THE BROOD (as the 2D art, 20zz5 / 20zz6, now modelled): the cinder slug (a chain of jagged cooled-crust plates over a
   molten foot, a fissured head with two ember stalks; 'w1'..'w3' rear and light the mouth, 'spit' it blazes, 'rest' cools);
   the basalt crawler (overlapping basalt plates over its front, a molten abdomen behind, six stony legs; 'wind' digs in,
   'ram' lunges, 'reel' the plates lift glowing); the ember wisp (a cracked coal with a bright slit in a shell of flame;
   'charge' swells, 'spent' burns low) and the rime wisp (the same coal in a shell of frost-fire ice); the furnace imp (a
   soot-black body with a grated furnace door for a belly, chimney ears, ember-slit eyes; 'wind' cocks an ember, 'throw',
   'hop'); the runic sentinel (a squat basalt and iron guardian behind a tall rune-cut shield; 'wind' raises it, 'bash'
   thrusts it, 'open' swings it aside and the chest rune blazes); the bomb larva (a riveted iron capsule with a fuse and
   buzzing vanes; grounded on four legs its fuse sparks, the GREEN ring of the gameplay read drawn over it as before, 'red'
   its flash); the ashen knight (charred iron and basalt plates round an ember, a ridged helm with a cross-slit of light,
   a heavy black blade with a red-hot edge; 'wind'/'w2' raised, 's1'/'s2' its cuts, 'rest' leaning on it); the crystal
   wisp (a floating double point of black-fire crystal with three shards circling; 'aim', 'beam', 'spent'); the shardling
   (a low obsidian crawler with crystal spines; 'wind' hunches, 'flick', 'rest'); the geodeling (a walking geode; 'c1'..'c3'
   the crack widening, 'burst', 'open' split with the molten heart bare) and the cinderling (a molten bead under ash).
   They reuse the shading of Rift 0's own bosses (the Fire Flan's obsidian and frost 84, the Bomb King's iron 85..89, Ifrit's
   basalt, molten rock, black-fire crystal and lava light 90..96), so no new shader.
   As DUNE_BROOD (20r5) they are GLM models never drawn live: each frame the game needs is rendered ONCE into the monster
   sprite cache the 2D art already uses (DunArt.monSprite), so a crowd costs exactly what the 2D crowd cost (one drawImage a
   monster a frame). The caldera's loading screen already warms every type, size and mode a stage shows (20zz5 Rf.preload);
   anything first seen in play is rendered within a budget (two pictures or 4 ms in any 14 ms), painted in 2D for a moment
   otherwise. Meshes and pictures are let go when a stage closes.
   Without WebGL, on a software rasteriser (unless window.__CB_GL = 1, tests), with window.__CB_GL = 0 or after three
   failures in 20 s, the 2D art is drawn exactly as before. */
const CAL_BROOD = (() => {
  if (typeof DunArt === 'undefined' || !DunArt.MP) return null;
  const TAU = Math.PI * 2, GY = 0.72, ZK = 0.695, CW = [0, 0.6945, 0.7195], nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], vmul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], vlen = a => Math.sqrt(vdot(a, a)), vnrm = a => { const l = vlen(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const lerp = (a, b, t) => a + (b - a) * t;
  const M3 = (x, y, z) => ({ x, y, z }), mv = (M, v) => [M.x[0] * v[0] + M.y[0] * v[1] + M.z[0] * v[2], M.x[1] * v[0] + M.y[1] * v[1] + M.z[1] * v[2], M.x[2] * v[0] + M.y[2] * v[1] + M.z[2] * v[2]], mm = (A, B) => M3(mv(A, B.x), mv(A, B.y), mv(A, B.z));
  const rx = a => { const c = Math.cos(a), s = Math.sin(a); return M3([1, 0, 0], [0, c, s], [0, -s, c]); }, ry = a => { const c = Math.cos(a), s = Math.sin(a); return M3([c, 0, -s], [0, 1, 0], [s, 0, c]); }, rz = a => { const c = Math.cos(a), s = Math.sin(a); return M3([c, s, 0], [-s, c, 0], [0, 0, 1]); };
  function frameXZ(xd, zh) { const x = vnrm(xd); let y = vcross(zh, x); if (vlen(y) < 1e-6) y = vcross([0, 0, 1], x); if (vlen(y) < 1e-6) y = [0, 1, 0]; y = vnrm(y); return M3(x, y, vcross(x, y)); }
  const I3 = () => ({ x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] });
  const win = k => { try { return typeof window !== 'undefined' ? window[k] : undefined; } catch (e) { return undefined; } };
  const lowFx = () => typeof st !== 'undefined' && st && !!st.lowFx;
  const hh = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
  /* the lights (world: x east, y toward the viewer, z up): the caldera's dim warm key with the lava's hot rim; the Rimeforge's
     cold blue rim; the Glassheart's violet */
  const LW = vnrm([-0.45, 0.42, 0.78]), SBW = vnrm([-0.2, -0.38, 0.9]), RIMW = vnrm([0.4, -0.8, 0.45]);
  const LIGHT = { warm: { rim: [1.5, 0.5, 0.16], amb: [1, 1, 1] }, rimeforge: { rim: [0.62, 0.92, 1.45], amb: [0.9, 0.96, 1.12] }, glassheart: { rim: [1.05, 0.42, 1.45], amb: [0.96, 0.9, 1.05] } };
  const OUTC = [0.04, 0.018, 0.016], UPW = [0, 0, 1], GLCAP = 1400, GLI = [], GLJ = [];
  let FAILS = 0, FAILT = 0, NOGL = false;
  function failed() { const t = nowMs(); if (t - FAILT > 20000) FAILS = 0; FAILT = t; if (++FAILS >= 3) NOGL = true; }
  function glBase() { if (NOGL || win('__CB_GL') === 0 || typeof GLM === 'undefined') return false; try { if (!GLM.ok()) return false; if (GLM.soft && win('__CB_GL') !== 1) return false; } catch (e) { return false; } return true; }
  const MODELS = [];
  function model(name, build) {
    const G = { name, MESH: null, PB: {}, ms: 0, n: 0, meshMs: 0,
      on() { if (!glBase()) return false; if (!G.MESH) { try { const t0 = nowMs(); G.MESH = build(lowFx() ? 0.65 : 1); G.meshMs = nowMs() - t0; } catch (e) { NOGL = true; if (typeof console !== 'undefined') console.warn('CAL_BROOD ' + name + ': meshes', e); return false; } } return true; },
      bounds(part) { let b = G.PB[part]; if (b) return b; const M = G.MESH && G.MESH[part]; if (!M) return [[-1, -1, -1], [1, 1, 1]]; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; const p = M.pos;
        for (let i = 0; i < p.length; i += 3) { if (p[i] < x0) x0 = p[i]; if (p[i] > x1) x1 = p[i]; if (p[i + 1] < y0) y0 = p[i + 1]; if (p[i + 1] > y1) y1 = p[i + 1]; if (p[i + 2] < z0) z0 = p[i + 2]; if (p[i + 2] > z1) z1 = p[i + 2]; }
        return (G.PB[part] = [[x0, y0, z0], [x1, y1, z1]]); },
      get tris() { return G.MESH ? Object.values(G.MESH).reduce((a, m) => a + (m ? m.ntri : 0), 0) : 0; } };
    MODELS.push(G); return G; }
  /* one GPU pass: parts { part, R, o, s, sc, al, glow, glow2, spill, kind, fx, wear, outline } in model units; the view V
     { k (px a unit), Rh (the heading), X0, Y0 (where the model's origin falls) } on c */
  function glPass(c, V, list, o, G) {
    const k = V.k, PX = [1, 0, 0], PY = [0, GY, -ZK], PD = CW, LT = LIGHT[o.light] || LIGHT.warm;
    let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
    for (const it of list) { if (!G.MESH[it.part]) continue; const [lo, hi] = G.bounds(it.part), sc = it.sc || [1, 1, 1], s = it.s || 1;
      for (let q = 0; q < 8; q++) { const lc = [(q & 1 ? hi[0] : lo[0]) * sc[0] * s, (q & 2 ? hi[1] : lo[1]) * sc[1] * s, (q & 4 ? hi[2] : lo[2]) * sc[2] * s], w = mv(V.Rh, vadd(it.o, mv(it.R, lc))), sx = V.X0 + w[0] * k, sy = V.Y0 + (w[1] * GY - w[2] * ZK) * k;
        if (sx < bx0) bx0 = sx; if (sx > bx1) bx1 = sx; if (sy < by0) by0 = sy; if (sy > by1) by1 = sy; } }
    { const pad = 2 + k * 0.03; bx0 -= pad; by0 -= pad; bx1 += pad; by1 += pad; }
    if (!(bx1 > bx0)) return false;
    const m = c.getTransform ? c.getTransform() : null, soft = GLM.soft && !win('__CB_GLHQ'), dev = (m ? Math.max(0.25, Math.hypot(m.a, m.b)) : 1) * DRAWK.on(c) * (soft ? 0.5 : 1) * (o.res || 1);
    let W = Math.ceil((bx1 - bx0) * dev), H = Math.ceil((by1 - by0) * dev); const scl = Math.min(1, GLCAP / Math.max(W, H)); W = Math.max(2, Math.ceil(W * scl)); H = Math.max(2, Math.ceil(H * scl));
    const bw = bx1 - bx0, bh = by1 - by0;
    const S = { px: PX, py: PY, pd: PD, cl: [2 * k / bw, 2 * (V.X0 - bx0) / bw - 1, -2 * k / bh, 1 - 2 * (V.Y0 - by0) / bh], v: PD, lk: LW, ls: SBW, lr: RIMW, up: UPW, low: lowFx(), rim: LT.rim, amb: LT.amb, t: (o.t || 0) % 600,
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
  const seg = (part, a, b, ex) => { const d = vsub(b, a), L = vlen(d) || 1e-4; return P(part, a, frameXZ(d, Math.abs(d[2]) / L > 0.95 ? [1, 0, 0] : [0, 0, 1]), Object.assign({ sc: [L, 1, 1] }, ex || {})); };
  const proj = (V, p) => { const w = mv(V.Rh, p); return [V.X0 + w[0] * V.k, V.Y0 + (w[1] * GY - w[2] * ZK) * V.k]; };
  function halos(c, V, list) { if (!list || !list.length || typeof glowSprite !== 'function') return; c.save(); c.globalCompositeOperation = 'lighter';
    for (const [p, r, col, a] of list) { if (!(a > 0.01)) continue; const [x, y] = proj(V, p), R = r * V.k; c.globalAlpha = Math.min(1, a); c.drawImage(glowSprite(col), x - R, y - R, R * 2, R * 2); } c.restore(); }
  let BLOB = null;
  function blob(c, x, y, rx2, ry2, a) { if (!BLOB) { BLOB = document.createElement('canvas'); BLOB.width = BLOB.height = 64; const g = BLOB.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.5, 'rgba(0,0,0,.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
    c.save(); c.globalAlpha = a; c.drawImage(BLOB, x - rx2, y - ry2, rx2 * 2, ry2 * 2); c.restore(); }
  const LAVA = '#FF6A1F', LAVA_HI = '#FFC24A', EMBER = '#FF8A3D', FRACT = '#FF5A2A', VIOLET = '#9A5AE8', FROSTC = '#9FD8FF', FROSTH = '#E8F7FF', GREEN = '#8FE0A6';
  /* ---- mesh helpers ---- */
  /* a flat facet whose normal points away from c (the builder's facet: edge 0 at its centre, 1 round its rim; on basalt 90
     the rim is a glowing seam) */
  function fac(B, pts, m, c) { const n = pts.length; let cx = 0, cy = 0, cz = 0, nx = 0, ny = 0, nz = 0; for (const q of pts) { cx += q[0]; cy += q[1]; cz += q[2]; } cx /= n; cy /= n; cz /= n;
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]); }
    B.facet(nx * (cx - c[0]) + ny * (cy - c[1]) + nz * (cz - c[2]) < 0 ? pts.slice().reverse() : pts, m); return B; }
  /* a jagged lava rock: a jittered ring-and-pole hull of flat facets (rr its radii; o.top the crown's height, o.bot the
     underside's squash, o.j the jitter, o.spk how many corners are drawn out into points) */
  function rock(B, c, rr, m, sd, o) { o = o || {}; const nu = o.nu || 7, nv = o.nv || 4, J = o.j == null ? 0.2 : o.j, top = o.top || 1, bot = o.bot == null ? 0.55 : o.bot, spk = o.spk || 0, half = !!o.half;
    const rows = [];
    for (let v = 1; v < nv; v++) { const th = v / nv * Math.PI, row = [], cnt = half ? nu + 1 : nu;
      for (let u = 0; u < cnt; u++) { const ph = half ? -Math.PI / 2 + u / nu * Math.PI : (u + (v & 1) * 0.5 + (hh(v * 31 + u, sd) - 0.5) * 0.55) / nu * TAU;
        let k = 1 + (hh(v * 17 + u * 7, sd + 3) - 0.5) * 2 * J; if (spk && hh(v * 5 + u * 13, sd + 9) < spk) k += 0.28 + 0.3 * hh(u + v, sd + 1);
        if (half && (u === 0 || u === nu)) k = 1 + (k - 1) * 0.3;
        const s = Math.sin(th), z = Math.cos(th), px = Math.cos(ph) * s * rr[0] * k;
        row.push([c[0] + (half ? Math.max(0, px) : px), c[1] + Math.sin(ph) * s * rr[1] * (half && (u === 0 || u === nu) ? 1 : k), c[2] + z * rr[2] * (z < 0 ? bot : 1) * (half && (u === 0 || u === nu) ? 1 : k)]); }
      rows.push(row); }
    const cc = half ? [c[0] - rr[0], c[1], c[2]] : c;
    const tp = [c[0] + (half ? 0 : (hh(1, sd + 5) - 0.5) * rr[0] * 0.45), c[1] + (hh(2, sd + 5) - 0.5) * rr[1] * 0.4, c[2] + rr[2] * top], bp = [c[0], c[1], c[2] - rr[2] * bot * 1.02];
    const cnt = half ? nu : nu, nxt = u => half ? u + 1 : (u + 1) % nu;
    for (let u = 0; u < cnt; u++) fac(B, [tp, rows[0][u], rows[0][nxt(u)]], m, cc);
    for (let v = 0; v < rows.length - 1; v++) for (let u = 0; u < cnt; u++) { const A = rows[v], Bq = rows[v + 1], u1 = nxt(u); fac(B, [A[u], A[u1], Bq[u1], Bq[u]], m, cc); }
    const Lr = rows[rows.length - 1]; for (let u = 0; u < cnt; u++) fac(B, [bp, Lr[nxt(u)], Lr[u]], m, cc);
    if (half && o.cut != null) { const rim = [tp].concat(rows.map(r => r[nu])).concat([bp]).concat(rows.slice().reverse().map(r => r[0])); fac(B, rim, o.cut, [c[0] + 1, c[1], c[2]]); }
    return B; }
  const plate = (B, pts, th, m, b) => { B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [0, 0, 0]); B.prism(pts, -th, th, m, { b: b == null ? Math.min(0.03, th * 0.5) : b }); B.pop(); return B; };
  const upLathe = (B, prof, m, o) => { B.push([0, 0, 1], [1, 0, 0], [0, 1, 0], [0, 0, 0]); B.lathe(prof, m, o); B.pop(); return B; };
  /* a face in the local x-y plane turned to look along +x (so a shield's or a door's runes, drawn in its local x-y, face front) */
  const FACE_X = M3([0, 1, 0], [0, 0, 1], [1, 0, 0]);
  /* materials (CAL: the Fire Flan's 84, the Bomb King's 85..89, Ifrit's 90..96) */
  const OBS = 84, FROST = 84.3, IRONP = 85, IRONC = 85.3, CORE = 86, IRON = 87, IRONH = 87.3, IRONB = 87.6, FUSE = 88, FLAME = 89;
  const BAS = 90, FLESH = 91, MOLT = 92, GLASS = 93, CLAW = 94, COL = 95, LIGHTM = 96;

  /* ======================= the models ======================= */
  const DEF = {};
  /* ---- the cinder slug ---- */
  DEF.cinderslug = { ext: 1.9, k: 1.05, nf: 6, modes: ['', 'w1', 'w2', 'w3', 'spit', 'rest'], foot: 0.62, yaw: 0.42,
    G: model('cinderslug', q => { const out = {}, Bd = () => GLM.builder(q);
      out.foot = Bd().ell([0, 0, 0], [1.18, 0.5, 0.2], MOLT, { seg: 18, rings: 6 }).done();
      out.body = Bd().ell([0, 0, 0], [1.0, 0.4, 0.3], FLESH, { seg: 16, rings: 7 }).done();
      for (let i = 0; i < 3; i++) out['plate' + i] = rock(Bd(), [0, 0, 0], [0.3, 0.44, 0.24], BAS, 11 + i * 7, { nu: 7, nv: 4, j: 0.22, bot: 0.35, top: 1.15, spk: 0.25 }).done();
      out.head = rock(Bd(), [0, 0, 0], [0.32, 0.33, 0.27], FLESH, 41, { nu: 8, nv: 4, j: 0.12, bot: 0.7 }).done();
      out.mouth = Bd().ell([0, 0, 0], [0.1, 0.16, 0.08], LIGHTM, { seg: 10, rings: 5 }).done();
      out.stalk = Bd().tube([0, 0, 0], [1, 0, 0], 0.065, 0.04, FLESH, { seg: 6 }).done();
      out.tip = Bd().sph([0, 0, 0], 0.075, LIGHTM, 8).done();
      return out; }),
    pose(ph, md) { const wind = md[0] === 'w' ? +md[1] / 3 : md === 'spit' ? 1 : 0, rest = md === 'rest', cr = Math.sin(ph * TAU), hot = rest ? 0.2 : 0.55 + wind * 0.7, L = [], N = 6;
      L.push(P('foot', [-0.12, 0, 0.13], I3(), { glow: rest ? 0.45 : 0.95 + wind * 0.4 }), P('body', [-0.12, 0, 0.36], I3(), { glow: hot * 0.7 }));
      const zAt = u => 0.42 + Math.sin(Math.min(1, u * 1.05) * Math.PI * 0.92) * 0.42 * (1 - 0.15 * u) + wind * 0.5 * u * u * u;
      for (let i = 0; i < N; i++) { const u = i / (N - 1), x = lerp(-0.98, 0.5, u) + cr * 0.035 * Math.sin(u * 5 + ph * TAU), z = zAt(u), dz = zAt(Math.min(1, u + 0.05)) - zAt(Math.max(0, u - 0.05)), s = 0.72 + 0.42 * Math.sin(Math.min(1, u * 1.05) * Math.PI * 0.92);
        L.push(P('plate' + (i % 3), [x, (i & 1 ? 0.03 : -0.03), z], mm(ry(-Math.atan2(dz, 0.15) * 0.8), rz((hh(i, 3) - 0.5) * 0.5)), { s, glow: hot, glow2: rest ? 0 : wind * 0.6, wear: i * 0.13 })); }
      const hx = 0.78 + wind * 0.08, hz = 0.4 + wind * 0.62, Rh = ry(-wind * 0.55), head = [hx, 0, hz];
      L.push(P('head', head, Rh, { glow: hot * 0.8 }));
      const mo = vadd(head, mv(Rh, [0.27, 0, -0.06])); L.push(P('mouth', mo, Rh, { s: 0.55 + wind * 0.75, glow: 0.35 + wind * 1.5 + (md === 'spit' ? 0.6 : 0), outline: false }));
      const tips = [];
      for (const sd of [1, -1]) { const a = vadd(head, mv(Rh, [0.04, 0.12 * sd, 0.2])), b = vadd(head, mv(Rh, [0.14 + 0.03 * cr, 0.22 * sd, 0.52 + 0.04 * Math.sin(ph * TAU + sd)]));
        L.push(seg('stalk', a, b, { glow: hot * 0.6 }), P('tip', b, I3(), { glow: rest ? 0.3 : 1.1, outline: false })); tips.push(b); }
      return { parts: L, halos: [[mo, 0.32 + wind * 0.45, LAVA, 0.12 + wind * 0.7], [tips[0], 0.16, EMBER, rest ? 0.2 : 0.55], [tips[1], 0.16, EMBER, rest ? 0.2 : 0.55], [[-0.1, 0, 0.1], 1.1, LAVA, rest ? 0.12 : 0.22]], shadow: [1.3, 0.34, 0.34] }; } };

  /* ---- the basalt crawler ---- */
  DEF.basaltcrawler = { ext: 1.9, k: 1.15, nf: 6, modes: ['', 'wind', 'ram', 'reel'], foot: 0.6, yaw: 0.45,
    G: model('basaltcrawler', q => { const out = {}, Bd = () => GLM.builder(q);
      out.abd = (() => { const B = Bd(); B.ell([0, 0, 0], [0.5, 0.44, 0.38], MOLT, { seg: 16, rings: 8 }); for (let i = 0; i < 3; i++) B.torX([0.18 - i * 0.2, 0, 0], 0.38 - i * 0.07 - Math.abs(i - 0.5) * 0.04, 0.035, FLESH, { seg: 14, rseg: 5 }); return B.done(); })();
      out.core = Bd().ell([0, 0, 0], [0.62, 0.42, 0.24], FLESH, { seg: 14, rings: 6 }).done();
      for (let i = 0; i < 3; i++) out['plate' + i] = rock(Bd(), [0, 0, 0], [0.3, 0.52, 0.17], BAS, 5 + i * 9, { nu: 8, nv: 4, j: 0.16, bot: 0.3, top: 1.25, spk: 0.2 }).done();
      out.leg1 = Bd().tube([0, 0, 0], [1, 0, 0], 0.11, 0.08, COL, { seg: 6 }).done();
      out.leg2 = (() => { const B = Bd(); B.tube([0, 0, 0], [0.8, 0, 0], 0.08, 0.045, COL, { seg: 6 }); B.spike([0.78, 0, 0], [1.0, 0, 0], 0.05, CLAW, { seg: 5 }); return B.done(); })();
      out.knee = rock(Bd(), [0, 0, 0], [0.09, 0.09, 0.08], COL, 3, { nu: 5, nv: 3 }).done();
      out.eye = Bd().sph([0, 0, 0], 0.05, LIGHTM, 8).done();
      out.mand = Bd().spike([0, 0, 0], [0.26, 0, -0.05], 0.045, CLAW, { seg: 5 }).done();
      return out; }),
    pose(ph, md) { const run = Math.sin(ph * TAU * 2), wind = md === 'wind', ram = md === 'ram', reel = md === 'reel', L = [];
      const o = [ram ? 0.24 : wind ? -0.05 : 0, 0, wind ? 0.36 : 0.46 + (md ? 0 : Math.abs(run) * 0.025)], tilt = ram ? 0.16 : wind ? 0.1 : 0, Rb = ry(tilt);
      const at = p => vadd(o, mv(Rb, p));
      L.push(P('core', at([0.05, 0, 0.02]), Rb, { glow: 0.4 }), P('abd', at([-0.52, 0, 0.1]), mm(Rb, ry(-0.15)), { glow: reel ? 1.3 : 0.75 + 0.1 * run }));
      const PL = [[0.5, 0.2, 0.92, 0.42], [0.25, 0.33, 1.05, 0.18], [-0.02, 0.38, 1.0, -0.02], [-0.25, 0.34, 0.86, -0.22]];
      PL.forEach(([x, z, s, a], i) => { const lift = reel ? 0.13 + i * 0.03 : wind ? -0.06 : 0, aa = reel ? a - 0.55 : wind ? a + 0.18 : a;
        L.push(P('plate' + (i % 3), at([x, 0, z + lift]), mm(Rb, ry(aa)), { s, glow: reel ? 1.3 : wind ? 0.5 : 0.28, glow2: reel ? 0.6 : 0, wear: i * 0.21 })); });
      for (const sd of [1, -1]) for (let j = 0; j < 3; j++) { const x = 0.32 - j * 0.32, g = (j + (sd > 0 ? 0 : 1)) % 2 ? 1 : -1, sw = md ? 0 : run * g * 0.11, up = md ? 0 : Math.max(0, run * g) * 0.08;
        const hip = at([x, 0.3 * sd, 0.02]), knee = [hip[0] + 0.05 + sw, 0.52 * sd, hip[2] + 0.16 + up], foot = [x + (wind ? 0.14 : 0.08) + sw * 1.6 + (ram ? 0.12 : 0), (wind ? 0.72 : 0.64) * sd, 0.02 + up * 0.5];
        L.push(seg('leg1', hip, knee, { wear: j * 0.3 }), P('knee', knee, I3()), seg('leg2', knee, foot, { sc: [vlen(vsub(foot, knee)), 1, 1] })); }
      for (const sd of [1, -1]) L.push(P('eye', at([0.68, 0.13 * sd, 0.02]), I3(), { glow: reel ? 0.5 : 1.2, outline: false }), P('mand', at([0.72, 0.1 * sd, -0.06]), rz((ram ? 0.1 : 0.45) * sd), {}));
      return { parts: L, halos: [[at([-0.55, 0, 0.1]), 0.75, LAVA, reel ? 0.55 : 0.28], [at([0.72, 0, 0.02]), 0.14, LAVA_HI, 0.4]], shadow: [1.3, 0.36, 0.36] }; } };

  /* ---- the ember wisp, and the rime wisp ---- */
  const FLAMEP = [[-0.44, 0.0], [-0.38, 0.24], [-0.22, 0.42], [0.02, 0.5], [0.3, 0.42], [0.58, 0.26], [0.82, 0.1], [1.0, 0.0]];
  const wispModel = (name, rime) => model(name, q => { const out = {}, Bd = () => GLM.builder(q);
    out.coal = rock(Bd(), [0, 0, 0], [0.27, 0.25, 0.27], BAS, rime ? 23 : 17, { nu: 7, nv: 4, j: 0.28, bot: 0.9, spk: 0.3 }).done();
    out.slit = Bd().box([0, 0, 0], [0.025, 0.15, 0.022], 0.01, LIGHTM).done();
    if (rime) { out.shell = upLathe(Bd(), FLAMEP.map(([x, r]) => [x * 0.95, r * 1.05]), FROST, { seg: 7 }).done();
      out.ice = Bd().crystal([0, 0, 0], [0.4, 0, 0], 0.08, FROST, { n: 5, seed: 4 }).done();
      out.flame = upLathe(Bd(), FLAMEP.map(([x, r]) => [x * 0.7, r * 0.62]), FLAME, { seg: 12 }).done(); }
    else { out.flame = upLathe(Bd(), FLAMEP, FLAME, { seg: 14 }).done();
      out.tongue = upLathe(Bd(), [[0, 0], [0.08, 0.1], [0.3, 0.09], [0.55, 0.04], [0.7, 0]], FLAME, { seg: 8 }).done(); }
    return out; });
  const wispPose = rime => (ph, md) => { const ch = md === 'charge', sp = md === 'spent', k = ch ? 1.28 : sp ? 0.62 : 1, fl = Math.sin(ph * TAU * 2), o = [0, 0, 1.05 + Math.sin(ph * TAU) * 0.06], L = [];
    L.push(P('coal', o, rz(ph * TAU / 3), { s: 0.85 + 0.15 * k, glow: sp ? 0.25 : ch ? 2.2 : 1.35, glow2: ch ? 0.8 : 0, fx: sp ? 0.35 : 0 }));
    L.push(P('slit', vadd(o, [0.24 * (0.85 + 0.15 * k), 0, 0.02]), I3(), { glow: sp ? 0.3 : ch ? 2 : 1.2, s: ch ? 1.2 : 1, outline: false }));
    if (rime) {
      L.push(P('flame', vadd(o, [0, 0, -0.06 * k]), rz(ph * TAU), { sc: [k, k, k * (1 + 0.1 * fl)], al: sp ? 0.25 : 0.42, glow: 0.8, outline: false }));
      L.push(P('shell', vadd(o, [0, 0, -0.05 * k]), rz(0.3), { sc: [k, k, k * (1.02 + 0.06 * fl)], al: sp ? 0.42 : 0.62, glow: ch ? 1.1 : sp ? 0.15 : 0.55, spill: sp ? 0.5 : 0, outline: false }));
      for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.5 + ph * 0.6, d = [Math.cos(a) * 0.8, Math.sin(a) * 0.8, 0.35 + (i & 1) * 0.3]; L.push(P('ice', vadd(o, vmul(vnrm(d), 0.3 * k)), frameXZ(d, [0, 0, 1]), { s: k * (0.8 + 0.25 * (i & 1)), glow: ch ? 1 : 0.4 })); }
      return { parts: L, halos: [[o, 1.1 * k, FROSTC, ch ? 0.62 : sp ? 0.18 : 0.38], [o, 0.42, '#FF6A3A', sp ? 0.15 : 0.45]], shadow: [0.62, 0.18, 0.22] }; }
    L.push(P('flame', vadd(o, [0, 0, -0.08 * k]), rz(ph * TAU), { sc: [k, k, k * (1.06 + 0.12 * fl)], al: sp ? 0.32 : 0.5, glow: sp ? 0.4 : 0.95, outline: false }));
    L.push(P('flame', vadd(o, [0, 0, -0.05 * k]), rz(-ph * TAU), { sc: [k * 0.72, k * 0.72, k * (0.8 + 0.1 * fl)], al: sp ? 0.4 : 0.72, glow: sp ? 0.6 : 1.6, outline: false }));
    for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + ph * TAU, d = [Math.cos(a) * 0.55, Math.sin(a) * 0.55, 1]; L.push(P('tongue', vadd(o, [Math.cos(a) * 0.24 * k, Math.sin(a) * 0.24 * k, 0.12 * k]), mm(rz(a), ry(-0.5)), { s: k * (0.8 + 0.3 * Math.sin(ph * TAU * 3 + i * 2)), al: sp ? 0.3 : 0.6, glow: 1.2, outline: false })); }
    return { parts: L, halos: [[o, 1.05 * k, EMBER, ch ? 0.75 : sp ? 0.18 : 0.45], [o, 0.45, '#FFE6A0', sp ? 0.15 : 0.5]], shadow: [0.6, 0.18, 0.22] }; };
  DEF.emberwisp = { ext: 2.2, k: 1.3, nf: 6, modes: ['', 'charge', 'spent'], foot: 0.95, yaw: 0.9, G: wispModel('emberwisp', false), pose: wispPose(false) };
  DEF.rimewisp = { ext: 2.2, k: 1.3, nf: 6, modes: ['', 'charge', 'spent'], foot: 0.95, yaw: 0.9, G: wispModel('rimewisp', true), pose: wispPose(true) };

  /* ---- the furnace imp ---- */
  DEF.furnaceimp = { ext: 1.9, k: 1.35, nf: 6, modes: ['', 'wind', 'throw', 'hop'], foot: 0.66, yaw: 0.95,
    G: model('furnaceimp', q => { const out = {}, Bd = () => GLM.builder(q);
      out.body = (() => { const B = Bd(); B.ell([0, 0, 0], [0.48, 0.46, 0.54], FLESH, { seg: 18, rings: 10 }); B.ell([0.02, 0, 0.42], [0.3, 0.32, 0.18], FLESH, { seg: 12, rings: 5, th0: 0, th1: Math.PI * 0.5 }); return B.done(); })();
      out.frame = (() => { const B = Bd(); B.torX([0, 0, 0], 0.25, 0.05, IRON, { seg: 18, rseg: 6 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; B.sph([0.04, Math.cos(a) * 0.25, Math.sin(a) * 0.25], 0.025, IRON, 5); } return B.done(); })();
      out.fire = Bd().tube([-0.04, 0, 0], [0.01, 0, 0], 0.235, 0.235, CORE, { seg: 16, cap0: 'flat', cap1: 'flat' }).done();
      out.bars = (() => { const B = Bd(); for (const y of [-0.13, 0, 0.13]) B.box([0, y, 0], [0.022, 0.02, 0.23 - Math.abs(y) * 0.5], 0.01, IRON); B.box([0, 0, 0.0], [0.02, 0.22, 0.018], 0.008, IRON); return B.done(); })();
      out.ear = (() => { const B = Bd(); B.tube([0, 0, 0], [0, 0, 0.24], 0.085, 0.075, IRON, { seg: 8, cap0: 'flat', cap1: 'flat' }); B.torZ([0, 0, 0.24], 0.075, 0.02, IRON, { seg: 10, rseg: 4 }); B.tube([0, 0, 0.2], [0, 0, 0.255], 0.055, 0.055, CORE, { seg: 8, cap0: 'flat', cap1: 'flat' }); return B.done(); })();
      out.eye = Bd().box([0, 0, 0], [0.02, 0.075, 0.02], 0.008, LIGHTM).done();
      out.arm = Bd().tube([0, 0, 0], [1, 0, 0], 0.085, 0.065, FLESH, { seg: 7 }).done();
      out.hand = rock(Bd(), [0, 0, 0], [0.1, 0.09, 0.09], FLESH, 7, { nu: 6, nv: 3 }).done();
      out.leg = Bd().tube([0, 0, 0], [1, 0, 0], 0.11, 0.09, FLESH, { seg: 7 }).done();
      out.foot = Bd().ell([0, 0, 0], [0.15, 0.1, 0.06], FLESH, { seg: 9, rings: 4 }).done();
      out.ember = rock(Bd(), [0, 0, 0], [0.12, 0.11, 0.12], BAS, 31, { nu: 6, nv: 3, j: 0.3 }).done();
      return out; }),
    pose(ph, md) { const run = Math.sin(ph * TAU * 2), wind = md === 'wind', thr = md === 'throw', hop = md === 'hop', bob = md ? 0 : Math.abs(run) * 0.05, L = [], H = [];
      const o = [0, 0, 0.66 + bob + (hop ? 0.38 : 0)], Rb = ry(hop ? 0.18 : wind ? -0.12 : thr ? 0.18 : 0), at = p => vadd(o, mv(Rb, p));
      const fireG = thr ? 2.0 : wind ? 1.5 : 1.0 + 0.15 * Math.sin(ph * TAU * 3);
      L.push(P('body', o, Rb, { glow: 0.45 + (thr ? 0.4 : 0) }));
      const dp = at([0.45, 0, -0.06]); L.push(P('fire', dp, Rb, { glow: fireG, outline: false }), P('frame', dp, Rb, { glow: fireG * 0.5, wear: 0.4 }), P('bars', at([0.47, 0, -0.06]), Rb, { glow: fireG * 0.3 }));
      H.push([at([0.55, 0, -0.06]), 0.42, LAVA, 0.25 + fireG * 0.18]);
      for (const sd of [1, -1]) { const ep = at([-0.06, 0.27 * sd, 0.4]); L.push(P('ear', ep, mm(Rb, rx(-0.32 * sd)), { glow: fireG * 0.6 })); H.push([vadd(ep, [0, 0.08 * sd, 0.3]), 0.16, EMBER, 0.45]);
        L.push(P('eye', at([0.41, 0.13 * sd, 0.24]), mm(Rb, rz(0.3 * sd)), { glow: 1.3, outline: false })); }
      for (const sd of [1, -1]) { const sh = at([0.04, 0.44 * sd, 0.12]); let hd;
        const throwArm = sd > 0;   // (the near arm throws)
        if (throwArm && wind) hd = at([-0.5, 0.5, 0.52]); else if (throwArm && thr) hd = at([0.62, 0.5, 0.42]); else if (hop) hd = at([0.2, 0.55 * sd, 0.28]); else hd = at([0.12 + run * 0.12 * sd, 0.58 * sd, -0.28]);
        L.push(seg('arm', sh, hd, {}), P('hand', hd, I3()));
        if (throwArm && wind) { L.push(P('ember', vadd(hd, [-0.02, 0.02, 0.14]), rz(ph * 4), { glow: 2.2 })); H.push([vadd(hd, [0, 0, 0.14]), 0.38, LAVA_HI, 0.85]); } }
      for (const sd of [1, -1]) { const hip = at([0, 0.22 * sd, -0.36]); let ft = hop ? vadd(hip, [0.14, 0.03 * sd, -0.16]) : [run * 0.13 * sd, 0.26 * sd, 0.05]; if (wind) ft = [sd > 0 ? -0.12 : 0.18, 0.28 * sd, 0.05];
        L.push(seg('leg', hip, ft, {}), P('foot', vadd(ft, [0.05, 0, -0.01]), I3())); }
      return { parts: L, halos: H, shadow: [0.85, 0.26, hop ? 0.22 : 0.34] }; } };

  /* ---- the runic sentinel ---- */
  const SHIELD = [[-0.42, -0.6], [0.42, -0.6], [0.5, 0.2], [0.24, 0.6], [0, 0.78], [-0.24, 0.6], [-0.5, 0.2]];
  DEF.runicsentinel = { ext: 2.1, k: 1.2, nf: 4, modes: ['', 'wind', 'bash', 'open'], foot: 0.62, yaw: 0.75,
    G: model('runicsentinel', q => { const out = {}, Bd = () => GLM.builder(q);
      out.torso = rock(Bd(), [0, 0, 0], [0.4, 0.44, 0.48], COL, 19, { nu: 8, nv: 5, j: 0.1, bot: 0.85 }).done();
      out.band = (() => { const B = Bd(); B.torZ([0, 0, 0], 0.43, 0.05, IRON, { seg: 20, rseg: 5 }); B.torZ([0, 0, 0.36], 0.36, 0.04, IRON, { seg: 18, rseg: 5 }); return B.done(); })();
      out.helm = (() => { const B = Bd(); B.ell([0, 0, 0], [0.26, 0.26, 0.24], IRONP, { seg: 16, rings: 8, th0: 0, th1: Math.PI * 0.62 }); B.box([0.0, 0, 0.2], [0.2, 0.035, 0.07], 0.02, IRON); B.box([0.2, 0, -0.04], [0.06, 0.2, 0.08], 0.02, IRON); return B.done(); })();
      out.slit = Bd().box([0, 0, 0], [0.02, 0.15, 0.02], 0.008, LIGHTM).done();
      out.rune = (() => { const B = Bd(); B.box([0, 0, 0], [0.02, 0.025, 0.16], 0.01, LIGHTM); B.box([0, 0.06, 0.06], [0.02, 0.07, 0.022], 0.01, LIGHTM); B.box([0, -0.05, -0.06], [0.02, 0.07, 0.022], 0.01, LIGHTM); return B.done(); })();
      out.shield = (() => { const B = Bd(); B.prism(SHIELD, -0.05, 0.05, IRONP, { b: 0.025 }); B.prism(SHIELD.map(([x, y]) => [x * 1.08, y * 1.06 - 0.01]), -0.07, -0.01, IRON, { b: 0.02 }); B.sph([0, -0.42, 0.05], 0.04, IRON, 6); B.sph([0, 0.52, 0.05], 0.04, IRON, 6); return B.done(); })();
      out.pauld = rock(Bd(), [0, 0, 0], [0.2, 0.2, 0.15], BAS, 29, { nu: 7, nv: 3, j: 0.18, bot: 0.4 }).done();
      out.arm = Bd().tube([0, 0, 0], [1, 0, 0], 0.1, 0.085, IRON, { seg: 7 }).done();
      out.fist = rock(Bd(), [0, 0, 0], [0.11, 0.1, 0.1], IRON, 2, { nu: 6, nv: 3, j: 0.1 }).done();
      out.leg = Bd().tube([0, 0, 0], [1, 0, 0], 0.14, 0.12, COL, { seg: 7 }).done();
      out.boot = Bd().box([0, 0, 0], [0.16, 0.11, 0.06], 0.03, IRON).done();
      return out; }),
    pose(ph, md) { const open = md === 'open', wind = md === 'wind', bash = md === 'bash', step = md ? 0 : Math.sin(ph * TAU * 2) * 0.05, L = [];
      const o = [bash ? 0.08 : 0, 0, 0.66], Rb = ry(bash ? 0.12 : wind ? -0.08 : 0), at = p => vadd(o, mv(Rb, p));
      L.push(P('torso', at([0, 0, 0.25]), Rb, { glow: open ? 0.6 : 0.25 }), P('band', at([0, 0, 0.08]), Rb, { wear: 0.6 }));
      const hp = at([0.04, 0, 0.82]); L.push(P('helm', hp, Rb, { spill: 0.5, glow2: 0.25, wear: 0.71 }), P('slit', vadd(hp, mv(Rb, [0.26, 0, -0.03])), Rb, { glow: 1.4, outline: false }));
      const rp = at([0.41, 0, 0.32]); L.push(P('rune', rp, Rb, { glow: open ? 2.4 : 0.5, outline: false }));
      for (const sd of [1, -1]) { L.push(P('pauld', at([0, 0.42 * sd, 0.58]), mm(Rb, rx(0.3 * sd)), { glow: 0.3, wear: sd > 0 ? 0.2 : 0.5 })); }
      // the shield: on its near arm, in front; raised, thrust, or swung aside
      let sc = [0.72, 0.16, 0.6], SR = FACE_X;
      if (wind) { sc = [0.62, 0.16, 0.82]; SR = mm(ry(-0.3), FACE_X); }
      else if (bash) { sc = [1.02, 0.12, 0.62]; SR = mm(ry(0.12), FACE_X); }
      else if (open) { sc = [0.12, -0.72, 0.55]; SR = mm(rz(-1.25), FACE_X); }
      const sp = at(sc); L.push(P('shield', sp, mm(Rb, SR), { spill: 0.5, glow: 0.2, glow2: open ? 0.15 : wind ? 0.85 : bash ? 1 : 0.42, wear: 0.33 }));
      // arms: the near one to the shield's back, the far one hanging (open: raised)
      const shN = at([0, 0.44, 0.48]), shF = at([0, -0.44, 0.48]), hN = vadd(sp, mv(mm(Rb, SR), [0, -0.05, -0.12])), hF = open ? at([0.3, -0.62, 0.6]) : at([0.1 + step, -0.55, -0.02]);
      L.push(seg('arm', shN, hN, {}), P('fist', hN, I3()), seg('arm', shF, hF, {}), P('fist', hF, I3()));
      for (const sd of [1, -1]) { const hip = at([0, 0.2 * sd, -0.12]), ft = [step * sd + (bash ? 0.1 * sd : 0), 0.25 * sd, 0.06]; L.push(seg('leg', hip, ft, {}), P('boot', vadd(ft, [0.05, 0, 0]), I3())); }
      return { parts: L, halos: [[vadd(hp, [0.26, 0, -0.03]), 0.2, LAVA_HI, 0.5], [rp, 0.6, LAVA_HI, open ? 0.95 : 0.12], [sp, 0.7, EMBER, wind || bash ? 0.2 : 0]], shadow: [1.05, 0.3, 0.38] }; } };

  /* ---- the bomb larva (its green ring and its red flash drawn over the picture: the gameplay read, as the 2D art) ---- */
  const LARVA = [[-0.62, 0.0], [-0.6, 0.2], [-0.5, 0.34], [-0.26, 0.41], [0.1, 0.42], [0.38, 0.37], [0.52, 0.28], [0.56, 0.0]];
  DEF.bomblarva = { ext: 1.9, k: 1.08, nf: 6, modes: ['', 'fly', 'land', 'g0', 'g1', 'red', 'red2'], foot: 0.62, yaw: 0.35,
    G: model('bomblarva', q => { const out = {}, Bd = () => GLM.builder(q);
      out.shell = Bd().lathe(LARVA, IRONP, { seg: 18 }).done();
      out.bands = (() => { const B = Bd(); for (const x of [-0.3, 0.08]) { B.torX([x, 0, 0], 0.415, 0.036, IRON, { seg: 20, rseg: 5 }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; B.sph([x, Math.cos(a) * 0.44, Math.sin(a) * 0.44], 0.022, IRON, 5); } } return B.done(); })();
      out.nose = Bd().ell([0, 0, 0], [0.13, 0.3, 0.3], IRON, { seg: 14, rings: 7 }).done();
      out.noseH = Bd().ell([0, 0, 0], [0.13, 0.3, 0.3], CORE, { seg: 14, rings: 7 }).done();
      out.tail = (() => { const B = Bd(); B.tube([-0.55, 0, 0], [-0.86, 0, 0], 0.26, 0.17, IRON, { seg: 10, cap0: 'flat', cap1: 'flat' }); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + Math.PI / 2; B.push([1, 0, 0], [0, Math.cos(a), Math.sin(a)], [0, -Math.sin(a), Math.cos(a)], [0, 0, 0]); B.prism([[-0.62, 0.2], [-1.0, 0.42], [-0.98, 0.16], [-0.78, 0.12]], -0.018, 0.018, IRONB, { b: 0.01 }); B.pop(); } return B.done(); })();
      out.fuse = Bd().tube([0, 0, 0], [1, 0, 0], 0.045, 0.04, FUSE, { seg: 6, rings: 4 }).done();
      out.collar = Bd().tube([0, 0, -0.04], [0, 0, 0.1], 0.09, 0.08, IRON, { seg: 8, cap0: 'flat', cap1: 'flat' }).done();
      out.spark = Bd().sph([0, 0, 0], 0.075, FLAME, 8).done();
      out.vane = Bd().ell([0.3, 0, 0], [0.32, 0.1, 0.012], IRONB, { seg: 12, rings: 4 }).done();
      out.leg = (() => { const B = Bd(); B.tube([0, 0, 0], [1, 0, 0], 0.045, 0.03, IRON, { seg: 5 }); B.sph([1, 0, 0], 0.04, IRON, 5); return B.done(); })();
      return out; }),
    pose(ph, md) { md = md || 'fly'; const fly = md === 'fly' || md === 'land', red = md === 'red' || md === 'red2', fl = md === 'red', ground = !fly, L = [];
      const o = [0, 0, 0.826 + (fly ? Math.sin(ph * TAU) * 0.05 : 0)], Rb = ry(md === 'land' ? 0.12 : 0);
      const heat = red ? (fl ? 1.6 : 1.0) : ground ? 0.5 : 0.25;
      L.push(P('shell', o, Rb, { spill: 0.42, glow: heat * 0.5, glow2: red ? 1 : ground ? 0.55 : 0.3, wear: 0.41 }), P('bands', o, Rb, { glow: heat * 0.2 }), P('tail', o, Rb, {}));
      L.push(P(red ? 'noseH' : 'nose', vadd(o, mv(Rb, [0.52, 0, 0])), Rb, { glow: red ? (fl ? 1.6 : 1.0) : 0, kind: 0 }));
      const fb = vadd(o, mv(Rb, [-0.06, 0, 0.4])), fe = vadd(o, mv(Rb, [0.05, 0.02, 0.66 + 0.02 * Math.sin(ph * TAU * 3)]));
      L.push(P('collar', fb, Rb, {}), seg('fuse', fb, fe, { glow: ground ? 1.1 : 0.4 }));
      const sk = ground ? (red ? 1 : 0.7) : 0.35; L.push(P('spark', fe, I3(), { s: 0.8 + sk * 0.7, glow: 0.8 + sk, outline: false }));
      if (fly) for (const sd of [1, -1]) { const a = Math.sin(ph * TAU * 4) * 0.5; L.push(P('vane', vadd(o, [-0.08, 0.2 * sd, 0.32]), mm(rz(sd * 1.3), rx(sd * (0.55 + a))), { al: 0.6, outline: false, glow: 0 })); }
      else for (const [x, k] of [[-0.42, -1], [-0.15, -1], [0.15, 1], [0.42, 1]]) for (const sd of [1, -1]) { const a = vadd(o, [x * 0.9, 0.24 * sd, -0.26]), b = [x + k * 0.16, 0.44 * sd, 0.02]; L.push(seg('leg', a, b, {})); }
      const H = [[fe, 0.32 * (0.6 + sk), red ? '#FF6A5A' : LAVA_HI, 0.85]];
      if (fly) H.push([[0, 0, 0.3], 0.5, LAVA, 0.32]);
      if (red) H.push([vadd(o, [0.52, 0, 0]), 0.42, '#FF3A4A', fl ? 0.7 : 0.35]);
      return { parts: L, halos: H, shadow: [0.85, 0.2, 0.3], post: (c, r) => {
        const W = r * 0.74, Hh = r * 0.5;
        if (red) { c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = fl ? 'rgba(255,60,80,.5)' : 'rgba(255,60,80,.18)'; c.beginPath(); c.ellipse(0, 0, W * 1.25, Hh * 1.3, 0, 0, TAU); c.fill(); c.restore(); }
        if (ground && !red) { c.save(); c.strokeStyle = md === 'g1' ? 'rgba(143,224,166,.9)' : 'rgba(143,224,166,.5)'; c.lineWidth = Math.max(1.2, r * 0.07); c.beginPath(); c.ellipse(0, 0, W * 1.12, Hh * 1.25, 0, 0, TAU); c.stroke(); c.restore(); } } }; } };

  /* ---- the ashen knight ---- */
  const BLADE = [[-0.02, -0.1], [0.9, -0.12], [1.18, -0.07], [1.36, 0.0], [1.12, 0.07], [0.9, 0.095], [-0.02, 0.08]];
  const EDGE = [[0.04, -0.1], [0.9, -0.12], [1.18, -0.07], [1.36, 0.0], [1.24, -0.025], [1.06, -0.065], [0.85, -0.085], [0.04, -0.075]];
  DEF.ashenknight = { ext: 2.6, k: 1.05, nf: 4, modes: ['', 'wind', 's1', 'w2', 's2', 'rest'], foot: 0.66, yaw: 0.45,
    G: model('ashenknight', q => { const out = {}, Bd = () => GLM.builder(q);
      out.chest = rock(Bd(), [0, 0, 0], [0.3, 0.34, 0.38], BAS, 37, { nu: 8, nv: 4, j: 0.1, bot: 0.8, top: 0.9 }).done();
      out.core = Bd().sph([0, 0, 0], 0.12, MOLT, 10).done();
      out.waist = Bd().ell([0, 0, 0], [0.24, 0.26, 0.2], FLESH, { seg: 12, rings: 6 }).done();
      for (let i = 0; i < 2; i++) out['tas' + i] = rock(Bd(), [0, 0, 0], [0.1, 0.2, 0.26], BAS, 51 + i * 5, { nu: 6, nv: 4, j: 0.2, bot: 1.2, spk: 0.3 }).done();
      out.helm = (() => { const B = Bd(); upLathe(B, [[-0.2, 0], [-0.2, 0.17], [-0.05, 0.21], [0.12, 0.19], [0.24, 0.12], [0.3, 0]], IRON, { seg: 14 }); plate(B, [[-0.18, 0.18], [0.0, 0.34], [0.18, 0.22], [0.12, 0.12], [-0.14, 0.12]], 0.025, IRON, 0.012); return B.done(); })();
      out.slit = (() => { const B = Bd(); B.box([0, 0, 0], [0.02, 0.025, 0.12], 0.008, LIGHTM); B.box([0, 0, 0.04], [0.02, 0.13, 0.022], 0.008, LIGHTM); return B.done(); })();
      out.pauld = rock(Bd(), [0, 0, 0], [0.22, 0.2, 0.15], BAS, 61, { nu: 7, nv: 3, j: 0.2, bot: 0.35, spk: 0.35 }).done();
      out.arm = Bd().tube([0, 0, 0], [1, 0, 0], 0.085, 0.07, IRON, { seg: 7 }).done();
      out.gaunt = rock(Bd(), [0, 0, 0], [0.09, 0.085, 0.085], IRON, 8, { nu: 6, nv: 3, j: 0.12 }).done();
      out.thigh = Bd().tube([0, 0, 0], [1, 0, 0], 0.11, 0.09, IRON, { seg: 7 }).done();
      out.shin = (() => { const B = Bd(); B.tube([0, 0, 0], [1, 0, 0], 0.095, 0.075, IRON, { seg: 7 }); B.sph([0, 0, 0], 0.1, BAS, 6); return B.done(); })();
      out.boot = Bd().box([0, 0, 0], [0.17, 0.1, 0.06], 0.03, IRON).done();
      out.blade = (() => { const B = Bd(); plate(B, BLADE, 0.026, IRON, 0.014); plate(B, EDGE, 0.03, GLASS, 0.012); B.box([0, 0, 0], [0.035, 0.035, 0.17], 0.012, IRON); B.tube([0, 0, 0], [-0.28, 0, 0], 0.03, 0.03, IRON, { seg: 6 }); B.sph([-0.3, 0, 0], 0.05, MOLT, 7); return B.done(); })();
      return out; }),
    pose(ph, md) { const step = md ? 0 : Math.sin(ph * TAU * 2), rest = md === 'rest', wind = md === 'wind' || md === 'w2', s1 = md === 's1', s2 = md === 's2', L = [];
      const hipZ = 1.0 - (rest ? 0.06 : s1 || s2 ? 0.08 : 0), o = [s1 || s2 ? 0.08 : 0, 0, hipZ], lean = s1 ? 0.28 : s2 ? 0.16 : wind ? -0.12 : rest ? 0.1 : 0, Rb = ry(lean), at = p => vadd(o, mv(Rb, p));
      for (const sd of [1, -1]) { const hip = [o[0], 0.15 * sd, hipZ - 0.04], adv = (s1 || s2 ? (sd > 0 ? 0.32 : -0.22) : wind ? (sd > 0 ? -0.15 : 0.12) : step * 0.16 * sd), ft = [adv, 0.18 * sd, 0.06], kn = [lerp(hip[0], ft[0], 0.5) + 0.09, 0.17 * sd, hipZ * 0.52];
        L.push(seg('thigh', hip, kn, {}), seg('shin', kn, ft, {}), P('boot', vadd(ft, [0.06, 0, 0]), I3())); }
      L.push(P('waist', at([0, 0, 0.12]), Rb, { glow: 0.3 }));
      const ch = at([0.01, 0, 0.6]); L.push(P('chest', ch, Rb, { glow: rest ? 0.18 : 0.5, glow2: s1 || s2 ? 0.5 : 0, wear: 0.2 }), P('core', vadd(ch, mv(Rb, [0.25, 0, -0.04])), Rb, { glow: rest ? 0.7 : 1.4, outline: false }));
      for (const [x, y, a, t] of [[0.17, 0.13, 0.3, 0], [0.17, -0.13, 0.3, 1], [-0.05, 0.24, 0.1, 1], [-0.05, -0.24, 0.1, 0], [-0.2, 0.0, -0.25, 0]]) L.push(P('tas' + t, at([x, y, -0.15]), mm(Rb, ry(a)), { glow: rest ? 0.12 : 0.3, wear: x + y }));
      const hp = vadd(ch, mv(Rb, [0.02, 0, 0.5])); L.push(P('helm', hp, Rb, { wear: 0.6 }), P('slit', vadd(hp, mv(Rb, [0.23, 0, 0.02])), Rb, { glow: rest ? 0.8 : 1.6, outline: false }));
      for (const sd of [1, -1]) L.push(P('pauld', vadd(ch, mv(Rb, [0, 0.34 * sd, 0.3])), mm(Rb, rx(0.35 * sd)), { glow: rest ? 0.15 : 0.35, wear: sd }));
      // the blade: grip in the near hand (+y, toward the viewer), its direction by the move
      let hand, dir;
      if (wind) { hand = [md === 'w2' ? 0.1 : -0.05, 0.32, 2.15]; dir = md === 'w2' ? [0.35, -0.2, 0.92] : [-0.55, 0.12, 0.83]; }
      else if (s1) { hand = [0.7, 0.3, 1.05]; dir = [0.86, 0.1, -0.5]; }
      else if (s2) { hand = [0.72, 0.12, 1.3]; dir = [0.95, -0.3, 0.04]; }
      else if (rest) { hand = [0.58, 0.12, 1.38]; dir = [0.03, 0.0, -1]; }
      else { hand = [0.36, 0.36, 0.98 + step * 0.02]; dir = [0.5, 0.12, -0.86]; }
      const BR = frameXZ(dir, Math.abs(dir[2]) > 0.95 ? [0, 1, 0] : [0, 0, 1]);
      L.push(P('blade', hand, BR, { glow: s1 || s2 ? 1.3 : rest ? 0.3 : 0.7, glow2: s1 || s2 ? 0.8 : 0, kind: 0 }));
      const shN = vadd(ch, mv(Rb, [0, 0.34, 0.22])), shF = vadd(ch, mv(Rb, [0, -0.34, 0.22])), elN = vadd(vmul(vadd(shN, hand), 0.5), [-0.12, 0.12, -0.08]);
      const hF = rest ? vadd(hand, [0, -0.08, 0.06]) : wind ? vadd(hand, [0.02, -0.12, -0.08]) : at([0.18 + step * 0.08, -0.36, -0.15]), elF = vadd(vmul(vadd(shF, hF), 0.5), [-0.1, -0.1, -0.06]);
      L.push(seg('arm', shN, elN, {}), seg('arm', elN, hand, { s: 0.92 }), P('gaunt', hand, I3()), seg('arm', shF, elF, {}), seg('arm', elF, hF, { s: 0.92 }), P('gaunt', hF, I3()));
      const tip = vadd(hand, vmul(vnrm(dir), 1.3));
      return { parts: L, halos: [[vadd(hp, mv(Rb, [0.24, 0, 0.02])), 0.24, LAVA_HI, rest ? 0.3 : 0.6], [vadd(ch, mv(Rb, [0.25, 0, -0.04])), 0.5, LAVA, rest ? 0.2 : 0.42], [tip, 0.3, FRACT, s1 || s2 ? 0.55 : 0.15]], shadow: [0.95, 0.3, 0.38] }; } };

  /* ---- the crystal wisp ---- */
  DEF.crystalwisp = { ext: 2.2, k: 1.35, nf: 6, modes: ['', 'aim', 'beam', 'spent'], foot: 0.95, yaw: 0.55,
    G: model('crystalwisp', q => { const out = {}, Bd = () => GLM.builder(q);
      out.body = (() => { const B = Bd(); B.crystal([0, 0, 0], [0.74, 0, 0], 0.4, GLASS, { n: 7, belly: 0.14, seed: 3 }); B.crystal([0.02, 0, 0], [-0.5, 0, 0], 0.4, GLASS, { n: 7, belly: 0.14, seed: 3 }); return B.done(); })();
      out.shard = Bd().crystal([-0.16, 0, 0], [0.22, 0, 0], 0.09, GLASS, { n: 5, belly: 0.35, seed: 9 }).done();
      return out; }),
    pose(ph, md) { const aim = md === 'aim', bm = md === 'beam', sp = md === 'spent', bob = Math.sin(ph * TAU) * 0.09, tilt = sp ? 0.45 : aim || bm ? -0.05 : 0.08 * Math.sin(ph * TAU), L = [];
      const o = [0, 0, 1.01 + bob - (sp ? 0.14 : 0)], R = mm(ry(tilt), rx(ph * TAU * 0.5)), alive = sp ? 0.3 : bm ? 1.6 : aim ? 1.3 : 0.85;
      L.push(P('body', o, R, { kind: 1, glow: alive, glow2: aim ? 1 : bm ? 0.6 : 0.2 }));
      for (let i = 0; i < 3; i++) { let p, Rs;
        if (aim || bm) { p = vadd(o, mv(ry(tilt), [0.9 + i * 0.2, 0, 0])); Rs = ry(tilt); }
        else { const a = ph * TAU + i * TAU / 3, d = [0.04, Math.cos(a), Math.sin(a)]; p = vadd(o, mv(ry(tilt), [d[0] - 0.05, d[1] * (sp ? 0.42 : 0.58), d[2] * (sp ? 0.32 : 0.46)])); Rs = frameXZ([-Math.sin(a) * 0.3, -Math.sin(a), Math.cos(a)], [1, 0, 0]); }
        L.push(P('shard', p, Rs, { kind: 1, glow: alive, s: sp ? 0.85 : 1 })); }
      const tip = vadd(o, mv(ry(tilt), [0.78, 0, 0]));
      return { parts: L, halos: [[tip, aim ? 0.55 : bm ? 0.75 : 0.22, FRACT, aim ? 0.85 : bm ? 1 : 0.3], [o, 0.85, VIOLET, sp ? 0.1 : 0.3]], shadow: [0.65, 0.18, 0.22] }; } };

  /* ---- the shardling ---- */
  const SPINES = [[-0.58, 0.55, -0.55], [-0.3, 0.75, -0.28], [0.0, 0.86, 0.0], [0.28, 0.7, 0.26], [0.52, 0.46, 0.5]];
  DEF.shardling = { ext: 1.9, k: 1.1, nf: 6, modes: ['', 'wind', 'flick', 'rest'], foot: 0.6, yaw: 0.45,
    G: model('shardling', q => { const out = {}, Bd = () => GLM.builder(q);
      out.shell = rock(Bd(), [0, 0, 0], [0.82, 0.5, 0.3], OBS, 13, { nu: 9, nv: 4, j: 0.1, bot: 0.45, top: 0.95 }).done();
      out.head = rock(Bd(), [0, 0, 0], [0.24, 0.2, 0.14], OBS, 27, { nu: 6, nv: 3, j: 0.15 }).done();
      out.pit = Bd().sph([0, 0, 0], 0.04, LIGHTM, 6).done();
      out.spine = Bd().crystal([0, 0, -0.08], [0, 0, 1], 0.17, GLASS, { n: 5, belly: 0.2, seed: 5 }).done();
      out.leg1 = Bd().tube([0, 0, 0], [1, 0, 0], 0.065, 0.05, CLAW, { seg: 5 }).done();
      out.leg2 = Bd().tube([0, 0, 0], [1, 0, 0], 0.05, 0.015, CLAW, { seg: 5 }).done();
      return out; }),
    pose(ph, md) { const run = Math.sin(ph * TAU * 2), hunch = md === 'wind', flick = md === 'flick', rest = md === 'rest', L = [];
      const o = [0, 0, 0.42 + (hunch ? 0.12 : 0) + (md ? 0 : Math.abs(run) * 0.02)], Rb = ry(hunch ? -0.08 : 0), at = p => vadd(o, mv(Rb, p));
      L.push(P('shell', o, Rb, { glow: hunch ? 0.9 : rest ? 0.1 : 0.35 }));
      const hd = at([0.84, 0, -0.04]); L.push(P('head', hd, mm(Rb, ry(0.2)), { glow: 0.3 }));
      for (const sd of [1, -1]) L.push(P('pit', vadd(hd, [0.16, 0.07 * sd, 0.03]), I3(), { glow: rest ? 0.35 : 1.3, outline: false }));
      SPINES.forEach(([x, s, a], i) => { if (flick && Math.abs(x) < 0.4) return; const aa = a * (hunch ? 1.35 : 1); L.push(P('spine', at([x, 0, 0.2 - Math.abs(x) * 0.08]), mm(Rb, mm(ry(aa), rx((hh(i, 7) - 0.5) * 0.4))), { s: s * (hunch ? 1.1 : 0.92), kind: 1, glow: hunch ? 1.5 : rest ? 0.25 : 0.7, glow2: hunch ? 0.8 : 0 })); });
      for (const sd of [1, -1]) for (let j = 0; j < 3; j++) { const x = 0.42 - j * 0.42, g = (j + (sd > 0 ? 0 : 1)) % 2 ? 1 : -1, sw = md && !flick ? 0 : run * g * 0.1, up = md ? 0 : Math.max(0, run * g) * 0.06;
        const hip = at([x, 0.3 * sd, -0.05]), kn = [hip[0] + 0.08 + sw, 0.46 * sd, hip[2] + 0.1 + up], ft = [x + 0.12 + sw * 1.5, 0.58 * sd, 0.02];
        L.push(seg('leg1', hip, kn, {}), seg('leg2', kn, ft, {})); }
      return { parts: L, halos: [[at([0, 0, 0.55]), 0.8, VIOLET, hunch ? 0.5 : 0.1], [at([0, 0, 0.6]), 0.5, FRACT, hunch ? 0.4 : 0]], shadow: [1.05, 0.3, 0.34] }; } };

  /* ---- the geodeling ---- */
  DEF.geodeling = { ext: 1.9, k: 1.3, nf: 4, modes: ['', 'c1', 'c2', 'c3', 'burst', 'open'], foot: 0.66, yaw: 0.0,
    G: model('geodeling', q => { const out = {}, Bd = () => GLM.builder(q);
      out.half = rock(Bd(), [0, 0, 0], [0.62, 0.62, 0.66], BAS, 7, { nu: 6, nv: 5, j: 0.12, bot: 0.85, half: true, cut: GLASS }).done();
      out.heart = Bd().sph([0, 0, 0], 0.34, MOLT, 14).done();
      out.teeth = (() => { const B = Bd(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, d = [0, Math.cos(a), Math.sin(a)]; B.crystal(vmul(d, 0.5), vmul(d, 0.3), 0.07, GLASS, { n: 5, seed: i }); } return B.done(); })();
      out.leg = Bd().tube([0, 0, 0], [1, 0, 0], 0.13, 0.11, COL, { seg: 7 }).done();
      out.foot = rock(Bd(), [0, 0, 0], [0.16, 0.14, 0.07], COL, 4, { nu: 6, nv: 3, bot: 0.6 }).done();
      return out; }),
    pose(ph, md) { const open = md === 'open', burst = md === 'burst', ck = md[0] === 'c' ? +md[1] / 3 : 0, step = md ? 0 : Math.sin(ph * TAU * 2) * 0.07, L = [];
      const gap = open ? 0.3 : burst ? 0.42 : ck * 0.05, tl = open ? 0.35 : burst ? 0.5 : ck * 0.08, o = [0, 0, 0.95 + (open ? 0.05 : 0)], hk = open || burst ? 1 : ck;
      for (const sd of [1, -1]) { const hip = [0.24 * sd, 0, 0.4], ft = [0.34 * sd + (md ? 0 : step * sd), 0.02, 0.05]; L.push(seg('leg', hip, ft, {}), P('foot', vadd(ft, [0.02 * sd, 0.04, 0]), I3())); }
      if (hk > 0) L.push(P('heart', o, rz(ph), { glow: 0.7 + hk * 0.9 + (burst ? 0.6 : 0), s: 0.85 + 0.15 * hk }), P('teeth', o, rx(ph * 0.5), { kind: 1, glow: 0.5 + hk, s: 0.9 + 0.1 * hk }));
      for (const sd of [1, -1]) L.push(P('half', vadd(o, [sd * gap, 0, open ? 0.04 : 0]), mm(ry(sd * tl), sd > 0 ? I3() : rz(Math.PI)), { glow: 0.12 + ck * 1.1 + (burst ? 1.6 : 0), glow2: ck * 0.8, kind: 1, wear: sd > 0 ? 0.2 : 0.7 }));
      return { parts: L, halos: [[o, 0.7 + 0.35 * hk, LAVA, hk ? 0.3 + 0.4 * hk : 0], [o, 1.45, LAVA_HI, burst ? 0.65 : 0], [vadd(o, [0, 0.62, 0]), 0.35, FRACT, ck * 0.6]], shadow: [1.0, 0.3, 0.36] }; } };

  /* ---- the cinderling ---- */
  DEF.cinderling = { ext: 1.9, nf: 6, modes: ['', 'chip'], foot: 0.62, yaw: 0.4,
    G: model('cinderling', q => { const out = {}, Bd = () => GLM.builder(q);
      out.bead = upLathe(Bd(), [[0, 0], [0.02, 0.72], [0.22, 0.86], [0.58, 0.78], [0.9, 0.55], [1.12, 0.3], [1.22, 0.0]], MOLT, { seg: 18 }).done();
      for (let i = 0; i < 2; i++) out['chip' + i] = rock(Bd(), [0, 0, 0], [0.26, 0.22, 0.1], BAS, 3 + i * 8, { nu: 6, nv: 3, j: 0.3, bot: 0.5 }).done();
      return out; }),
    pose(ph, md) { const hop = Math.abs(Math.sin(ph * TAU)), sq = 1 - 0.18 * (1 - hop), lift = hop * 0.55, chip = md === 'chip', L = [], sx = 1 / Math.sqrt(sq), o = [0, 0, lift];
      L.push(P('bead', o, I3(), { sc: [sx, sx, sq], glow: chip ? 1.6 : 1.1 }));
      for (const [x, y, z, t] of [[-0.35, -0.12, 0.98, 0], [0.32, 0.14, 1.02, 1], [0.08, 0.42, 0.72, 0], [-0.52, 0.32, 0.55, 1], [0.5, -0.35, 0.62, 0]]) { const p = [x * sx, y * sx, z * sq], n = vnrm([x, y, z * 0.7]);
        L.push(P('chip' + t, vadd(o, p), frameXZ(vcross([0, 1, 0], n), n), { glow: 0.5 + (chip ? 0.4 : 0), wear: x })); }
      return { parts: L, halos: [[vadd(o, [0, 0, 0.6]), 1.15, '#FF7A1E', chip ? 0.6 : 0.32]], shadow: [0.85, 0.26, 0.35 * (1 - hop * 0.4)] }; } };

  const TYPES = Object.keys(DEF);

  /* ======================= baking a sprite frame ======================= */
  let CUR_BIO = null, ACT = null, ACTT = -1e9;
  const gameBio = () => { try { const D = typeof arc !== 'undefined' && arc && arc.game && arc.game._dbg; return D && D.F ? D.F.biome : null; } catch (e) { return null; } };
  function bio() { return CUR_BIO || gameBio() || 'ashen'; }
  function active() { const t = nowMs(); if (t - ACTT < 250 && ACT != null) return ACT; ACTT = t; ACT = glBase(); return ACT; }
  const ST = { baked: 0, ms: 0, prov: 0, over: {}, lazy: 0 };
  const BW = { t: -1e9, n: 0, ms: 0 }, PROV = [];
  const playing = () => typeof arc !== 'undefined' && arc && arc.state === 'play';
  function budget() { const t = nowMs(); if (t - BW.t > 14) { BW.t = t; BW.n = 0; BW.ms = 0; flushProv(); } return !playing() || win('__CB_NOBUDGET') === 1 || (BW.n < 2 && BW.ms < 4); }
  let PRAF = 0;
  function provTick() { if (PRAF || typeof requestAnimationFrame !== 'function') return; const f = () => { PRAF = 0; if (!PROV.length) return; if (nowMs() - BW.t > 14) { BW.t = nowMs(); BW.n = 0; BW.ms = 0; flushProv(); } if (PROV.length) PRAF = requestAnimationFrame(f); }; PRAF = requestAnimationFrame(f); }
  function flushProv() { const MC = DunArt.monCache; for (let i = 0; i < 2 && PROV.length; i++) { const k = PROV.shift(); if (MC) { MC.delete(k); MC.delete(k + '|f'); } } }
  /* render type's frame ph in mode md into the sprite canvas c; false: the caller paints 2D */
  function bake(c, type, r, ph, o) {
    const D = DEF[type], md = (o && o.mode) || '';
    if (!D || !active() || !D.G.on()) return false;
    if (!budget()) { ST.prov++; provTick(); PROV.push(type + '|' + r + '|' + Math.floor(((ph % 1) + 1) % 1 * ((DunArt.NF && DunArt.NF[type]) || 4)) + '|' + (o && o.color) + '|' + md); return false; }
    const t0 = nowMs(); let ok = false;
    try { const Ps = D.pose(ph, D.modes.indexOf(md) >= 0 ? md : ''), rk = r * (D.k || 1), V = { k: rk, Rh: rz(D.yaw || 0), X0: 0, Y0: D.foot * r }, sh = Ps.shadow, b0 = bio();
      if (sh) blob(c, 0, V.Y0, sh[0] * rk * 1.05, sh[1] * rk * 1.05, sh[2]);
      ok = glPass(c, V, Ps.parts, { light: LIGHT[b0] ? b0 : 'warm', t: ph * 10, res: lowFx() ? 0.8 : 1, outline: 1.1 }, D.G);
      if (ok) { halos(c, V, Ps.halos); if (Ps.post) Ps.post(c, r); const half = c.canvas ? c.canvas.width / 2 : 0, b = D.G.box; if (half && b) { const ov = Math.max(-b[0], b[2], -b[1], b[3]) / half; if (ov > (ST.over[type] || 0)) ST.over[type] = +ov.toFixed(2); } }
    } catch (e) { failed(); if (typeof console !== 'undefined') console.warn('CAL_BROOD bake ' + type, e); ok = false; }
    const dt = nowMs() - t0; BW.n++; BW.ms += dt; ST.ms += dt; if (ok) { ST.baked++; if (playing()) ST.lazy++; }
    return ok;
  }
  /* the painters wrapped; the sprites' room (EXT) the models' own while the GPU is used (the 2D art's otherwise) */
  const { MP, EXT, NF } = DunArt, ORIG = {};
  for (const t of TYPES) { const p0 = MP[t]; if (typeof p0 !== 'function') continue; const e0 = EXT[t] || 1.6; ORIG[t] = { p0, e0 };
    MP[t] = function (c, r, ph, o) { if (bake(c, t, r, ph, o)) return; return p0(c, r, ph, o); };
    try { Object.defineProperty(EXT, t, { get: () => (active() ? DEF[t].ext : ORIG[t].e0), set: v => { ORIG[t].e0 = v; }, configurable: true, enumerable: true }); } catch (e) { /* (kept as it was) */ }
    if (DEF[t].nf && NF[t] !== DEF[t].nf) NF[t] = DEF[t].nf; }

  /* ======================= on the loading screen (the caldera warms the frames itself), and letting go ======================= */
  const KEEP = new Set(TYPES);
  try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.caldera; if (Rf) { const p0 = Rf.preload; Rf.preload = function (Pp) { try { CUR_BIO = Pp && Pp.F && Pp.F.biome || null; ACTT = -1e9; } catch (e) { CUR_BIO = null; }
    const a = typeof p0 === 'function' ? p0.apply(this, arguments) : null; let b = [];
    try { if (active()) b = [() => { for (const t of TYPES) if (Pp && Pp.mons && Pp.mons.some(m => m && m.type === t)) DEF[t].G.on(); }]; } catch (e) { b = []; }
    return b.concat(Array.isArray(a) ? a : []); }; } } catch (e) { /* (no rift) */ }
  function mem() { const MC = DunArt.monCache, by = {}; let px = 0, n = 0; if (MC) for (const [k, s] of MC) { const t = k.slice(0, k.indexOf('|')); if (!KEEP.has(t) || !s || !s.cv) continue; const p = s.cv.width * s.cv.height; px += p; n++; by[t] = (by[t] || 0) + p; }
    const MB = {}; for (const t in by) MB[t] = +(by[t] * 4 / 1048576).toFixed(2); return { n, px, MB: +(px * 4 / 1048576).toFixed(2), by: MB }; }
  let REL_N = 0;
  function release() { let any = false; for (const G of MODELS) if (G.MESH) { any = true; if (typeof GLM !== 'undefined' && GLM.free) for (const k in G.MESH) if (G.MESH[k]) GLM.free(G.MESH[k]); G.MESH = null; G.PB = {}; }
    if (any) { const MC = DunArt.monCache; if (MC) for (const k of [...MC.keys()]) { const t = k.slice(0, k.indexOf('|')); if (!KEEP.has(t)) continue; const s = MC.get(k); MC.delete(k); if (s && s.cv && s.cv.width > 1) { s.cv.width = 1; s.cv.height = 1; } } }
    PROV.length = 0; if (PRAF && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(PRAF); PRAF = 0; CUR_BIO = null; ACT = null; ACTT = -1e9; REL_N++; }
  try { const GD = typeof GAMES !== 'undefined' && GAMES.dungeon; if (GD && GD.create && !GD.__cbRel) { const c0 = GD.create; GD.__cbRel = 1; GD.create = function () { const api = c0.apply(this, arguments); if (api && typeof api.destroy === 'function') { const d0 = api.destroy; api.destroy = function () { try { release(); } catch (e) { /* (nothing held) */ } return d0.apply(this, arguments); }; } return api; }; } } catch (e) { /* (no dungeon) */ }
  return { DEF, TYPES, LIGHT, bake, release, mem, active, get stats() { return Object.assign({ prov: PROV.length, models: MODELS.map(G => ({ name: G.name, tris: G.tris, meshMs: +G.meshMs.toFixed(1), passMs: +G.ms.toFixed(2), n: G.n })), released: REL_N, bio: bio() }, ST); }, get bio() { return bio(); }, set bio(v) { CUR_BIO = v; ACTT = -1e9; }, env: () => ({ DunArt, MON }) };
})();
if (typeof window !== 'undefined') window.CAL_BROOD = CAL_BROOD;
