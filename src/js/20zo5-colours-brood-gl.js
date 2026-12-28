/* ---------- (v481 CM) COL_BROOD: Rift 10's brood in three dimensions, its attacks on the GPU, its mini bosses as giant evil Cocopets ----------
   The user (2026-12-05): "Rebuild Rift 10 using the SAME GPU rendering methods and architecture used to recreate Rifts 6 and 7 ... KEEP
   NORMAL MONSTERS LIGHTWEIGHT: remake every monster type while preserving its recognizable design, role and behaviour ... Each monster
   still needs a distinct silhouette and readable movement, attack, hit and death animations where applicable."

   THE BROOD (20zo's MON; the trials' foes in 20zn: the Painted Horde's greylings painted red, yellow or blue, the Three Lenses' lens rays
   (20zn's prism ray kept apart for its stage), hue wisps, shardbacks and chroma wraiths; the bosses' summons: Grisaille's greylings,
   Xelvara's comet hatchlings (20zr), Chromatica's wraiths, wisps, rays and greylings). Each is its 2D drawing made a model, in the Sea of
   Fallen Colours' own matter: bleached grey husk, glass that splits the light, loose liquid colour, and the colour that is not one of ours.
   The greyling: a crab-husk drained of colour, seen walking sideways as a crab does: a domed shell of bleached grey chitin cracked across,
   a toothed front rim, two big pincers, six jointed legs, eye-stalks with empty grey eyes. The Horde's greylings wear their colour as a
   wet coat of paint over the husk. Holding on ('block') it presses down, its claws clamped shut, and the cracks of its shell glow with the
   colours it is drinking from you; struck ('hit') it flinches, claws up, eyes drawn in; dying ('die') it flips onto its back, legs curling.
   The hue wisp: an orb of loose colour: a wobbling ball of glossy liquid paint, marbled with the hues beside its own and lit from within,
   three drips hanging from it; its hue runs round the wheel as it drifts. Swelling to burst ('block') it grows a third again, glows, pulls
   its drips up and spins droplets round itself; struck it squashes; dying it bursts: a crown of paint splashes on the floor, drops flung.
   The prism ray: a glass manta, its wings clear glass catching a rainbow along their leading edges and down its spine, two eyes, cephalic
   fins of crystal, a long glass tail; it glides with slow wingbeats. Aiming ('block') it holds its wings level, its eyes turn white and a
   point of light gathers at its mouth; struck its wings jerk up; dying it cracks and falls, a wing breaking away.
   The shardback: a glass turtle: a shell of faceted glass plates in a lead of dark glass, a rainbow caught in each plate, a sea-green
   scaled body, a pale plastron, a beaked head. Winding up ('block') it braces, head low, light gathering inside the shell; charging
   ('dash') it stretches out, head forward, legs swept back; struck it pulls its head in; dying it flips onto its back, the shell cracked.
   The chroma wraith: a tall hooded wraith of the fallen colour, shifting between its two impossible hues with the light and its height,
   starlit, a tattered hem, a dark hollow hood with two white slit eyes, a long blade of star-glass for a hand. Winding up ('block') the
   blade is raised overhead as it leans back; slashing ('dash') it lunges, the blade swept down across; dying it sinks and fades.
   The comet hatchling: an icy round nucleus tinted its colour, big glossy eyes under a frown, a fang, a glowing coma and tail streaming
   behind it (longer as it zips, 'dash'); dying it pops into chunks of ice.
   GLM models (rigid parts built once, all opaque, glass by baked highlights; materials 1330..1334 in the CM-COL-MAT block of 20k5uz;
   ~1-2.6k triangles each), never drawn live: every frame the game needs is rendered ONCE into the monster sprite cache the 2D art already
   uses (DunArt.monSprite: type x size x frame x colour x mode), as Rifts 06..09's broods are (20u6f, 20zb5, 20zi5, 20zt5). Its painter
   (MP[type]) is wrapped: where the GPU can be used it renders the model posed for that frame and mode into the sprite (its contact shadow
   and soft lights laid in 2D once, inside the picture), else it paints the 2D art exactly as before. A crowd costs what the 2D crowd cost:
   one drawImage a monster a frame, no GL per monster per frame. The shardback is baked facing each way ('<'); the rest once and mirrored
   (the crab walks sideways, the ray, wisp, wraith and hatchling are seen as the 2D shows them); death frames baked once and mirrored.
   Still poses share pictures across a mode's frames. The wisp's colour and the painted greylings' and hatchlings' colours come from the
   sprite's own colour (the cache's key), so each colour is its own set of pictures. Frames are rendered on the loading screen (Rf.preload);
   anything first seen in play within a budget (two pictures or 4 ms in any 14 ms), the rest painted in 2D for a moment and rendered again
   later. A cap on the pictures held (least recently used let go). Pictures and meshes' GPU buffers are let go when a stage closes.
   HIT AND DEATH: a struck monster shows its hit pose for 0.22 s (picked at draw time from its health falling; an attack pose wins); a
   slain one leaves its death frames on the floor for 0.6 s (four baked frames, then a fade) over a GPU burst of its own matter (paint,
   glass, the unseen colour, grey dust). The simulation never sees either (m.mode is only a picture's name; the corpse is a picture).
   THEIR ATTACKS ON THE GPU (FGFX kinds 870..877, CM-FX in 20k6h, laid over, feathered, glow only; no GPU pass of their own: every quad is
   queued into the environment's one ground pass a frame (20zo3 COL_PROPS.onGround); a pass of this layer's own only where that pass is not
   running and something of this layer shows): the hue wisps' splash (a disc of its colour filling the true circle, a ring closing in,
   then the splash), the paint they leave (a glossy stain that slows, on the stain's own circle), the prism rays' beam (a lane along the
   true line, its rails split into a spectrum, a hot front filling it; then the beam firing) and its two split beams at the line's end (each
   on its own true line and timing), the lens rays' beams (calm white where a lens catches them, stopping at the lens), the shardbacks'
   charge lane and the glitter of glass sand behind a charge, the chroma wraiths' slash (the true arc filling, then a crescent of the
   unseen colour sweeping across it), the greylings' drain (beads of your colours running from you into the husk while it holds on), the
   mini bosses' tells (Bleach's drain circle and its grey stain, its lunge lanes; Refract's beams and its flung glass shards; Chroma's
   blink and bloom circles). Their numbers, timings and areas are untouched: the AI is wrapped only to tag what it makes; every mark is
   drawn exactly on its zone's own circle, line or arc. Where FGFX is not usable the engine draws them in 2D as before.
   THE MINI BOSSES (Bleach, Refract, Chroma): giant evil Cocopets like every other rift's (EVIL_MINI, 20zz9: PetGL, its poses baked, v471),
   themed for the Sea by MINI_LOOK: Bleach a drained shaggy white-grey coat, ram horns; Refract a crystal coat of pale glass with crystal
   horns, wings and tail; Chroma a starlit indigo coat in the unseen colour with devil horns and bat wings; armoured, their own moves
   (20zo's DunAI.boss), health and blows kept (EVIL_MINI.arm with keep; the hit size kept). Before, they were random Rift-touched pets.
   Without WebGL, on a software rasteriser (unless window.__COL_GL = 1, tests), with window.__COL_GL = 0 or after three failures in 20 s,
   the 2D art is drawn exactly as before. window.__COL_GLHQ = 1: full resolution on a software rasteriser (tests); window.__COL_FX = 0:
   the attacks' GPU layer off; window.__COL_NOBUDGET = 1: no baking budget in play (tests). */
const COL_BROOD = (() => {
  const TAU = Math.PI * 2, GY = 0.72, ZK = 0.695, CW = [0, 0.6945, 0.7195], nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], vmul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], vlen = a => Math.sqrt(vdot(a, a)), vnrm = a => { const l = vlen(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], vlerp = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  const M3 = (x, y, z) => ({ x, y, z }), mv = (M, v) => [M.x[0] * v[0] + M.y[0] * v[1] + M.z[0] * v[2], M.x[1] * v[0] + M.y[1] * v[1] + M.z[1] * v[2], M.x[2] * v[0] + M.y[2] * v[1] + M.z[2] * v[2]], mm = (A, B) => M3(mv(A, B.x), mv(A, B.y), mv(A, B.z));
  const rotX = a => { const c = Math.cos(a), s = Math.sin(a); return M3([1, 0, 0], [0, c, s], [0, -s, c]); }, rotY = a => { const c = Math.cos(a), s = Math.sin(a); return M3([c, 0, -s], [0, 1, 0], [s, 0, c]); }, rotZ = a => { const c = Math.cos(a), s = Math.sin(a); return M3([c, s, 0], [-s, c, 0], [0, 0, 1]); };
  function frameXZ(xd, zh) { const x = vnrm(xd); let y = vcross(zh, x); if (vlen(y) < 1e-6) y = vcross([0, 0, 1], x); if (vlen(y) < 1e-6) y = [0, 1, 0]; y = vnrm(y); return M3(x, y, vcross(x, y)); }
  const win = k => { try { return typeof window !== 'undefined' ? window[k] : undefined; } catch (e) { return undefined; } };
  const lowFx = () => typeof st !== 'undefined' && st && !!st.lowFx;
  const I3 = () => ({ x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] });
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const LANDS = { greyshore: 1, prismreef: 1, huedeep: 1 };
  const CC = typeof COL !== 'undefined' ? COL : { GREY: '#A8A8B2', GREY_HI: '#E2E2EA', GLASS: '#C8EEF4', GLASS_D: '#7FB8C8', GLASS_HI: '#F2FFFF', STAR: '#F4F0FF', UNSEEN: '#E04CFF', UNSEEN2: '#4CFFD8', HUE: ['#FF5C7A', '#FF9F43', '#FFE37A', '#5FE0A0', '#4FB8FF', '#B07CFF'] };
  const UNSEEN = CC.UNSEEN || '#E04CFF', UNSEEN2 = CC.UNSEEN2 || '#4CFFD8', STAR = CC.STAR || '#F4F0FF';
  /* a colour's hue (0..1) and whether it has one (a grey has none) */
  function hueOf(hex) { try { const h = String(hex || '').replace('#', ''); if (h.length < 6) return -1; const r = parseInt(h.slice(0, 2), 16) / 255, g = parseInt(h.slice(2, 4), 16) / 255, b = parseInt(h.slice(4, 6), 16) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    if (d < 0.12) return -1; let hu = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hu /= 6; return hu < 0 ? hu + 1 : hu; } catch (e) { return -1; } }
  const hslHex = (h, s, l) => { h = ((h % 1) + 1) % 1; const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h * 12) % 12, c = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return Math.round(c * 255).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); };
  /* the lights (world: x east, y south toward the viewer, z up): each land's key colour (uAmb) and rim (uRim): the shore's pale overcast with
     a lilac rim off the grey sea, the reefs' bright aqua-white with the shallows' light from below, the deep's dim starlight and the fallen
     colour's magenta behind */
  const LIGHT = {
    greyshore: { lk: vnrm([-0.5, 0.42, 0.78]), ls: vnrm([0.3, 0.25, 0.92]), lr: vnrm([0.55, -0.75, 0.38]), key: [1.4, 1.39, 1.44], rim: [1.12, 1.02, 1.3] },
    prismreef: { lk: vnrm([-0.45, 0.4, 0.82]), ls: vnrm([0.25, 0.3, 0.92]), lr: vnrm([-0.5, -0.78, 0.38]), key: [1.38, 1.48, 1.52], rim: [0.85, 1.35, 1.6] },
    huedeep: { lk: vnrm([-0.42, 0.45, 0.8]), ls: vnrm([0.3, 0.25, 0.9]), lr: vnrm([0.5, -0.75, 0.42]), key: [1.06, 1.04, 1.34], rim: [1.55, 0.55, 1.65] } };
  const OUTC = [0.08, 0.07, 0.11], UPW = [0, 0, 1], GLCAP = 1400, GLI = [], GLJ = [];
  /* the materials (CM-COL-MAT, 20k5uz) */
  const HUSK = 1330, HLEG = 1330.1, HEYE = 1330.2, HBELLY = 1330.3, HCRACK = 1330.4, GLASS = 1331, PLATE = 1331.1, BLADE = 1331.2, RAINBOW = 1331.3, ICE = 1331.4;
  const PAINT = 1332, DRIP = 1332.1, UNS = 1332.2, HOLLOW = 1332.3, LEAD = 1332.4, SKIN = 1333, EYE = 1333.1, BONE = 1333.2, WHITE = 1333.3, LIT = 1334;
  /* ---- a model's GL state: meshes built once on first use (lowFx: fewer segments), failures counted ---- */
  let FAILS = 0, FAILT = 0, NOGL = false;
  function failed() { const t = nowMs(); if (t - FAILT > 20000) FAILS = 0; FAILT = t; if (++FAILS >= 3) NOGL = true; }
  function glBase() { if (NOGL || win('__COL_GL') === 0 || typeof GLM === 'undefined') return false; try { if (!GLM.ok()) return false; if (GLM.soft && win('__COL_GL') !== 1) return false; } catch (e) { return false; } return true; }
  const MODELS = [];
  function model(name, build) {
    const G = { name, MESH: null, PB: {}, ms: 0, n: 0, meshMs: 0,
      on() { if (!glBase()) return false; if (!G.MESH) { try { const t0 = nowMs(); G.MESH = build(lowFx() ? 0.65 : 1); G.meshMs = nowMs() - t0; } catch (e) { NOGL = true; if (typeof console !== 'undefined') console.warn('COL_BROOD ' + name + ': meshes', e); return false; } } return true; },
      bounds(part) { let b = G.PB[part]; if (b) return b; const M = G.MESH && G.MESH[part]; if (!M) return [[-1, -1, -1], [1, 1, 1]]; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; const p = M.pos;
        for (let i = 0; i < p.length; i += 3) { if (p[i] < x0) x0 = p[i]; if (p[i] > x1) x1 = p[i]; if (p[i + 1] < y0) y0 = p[i + 1]; if (p[i + 1] > y1) y1 = p[i + 1]; if (p[i + 2] < z0) z0 = p[i + 2]; if (p[i + 2] > z1) z1 = p[i + 2]; }
        return (G.PB[part] = [[x0, y0, z0], [x1, y1, z1]]); },
      get tris() { return G.MESH ? Object.values(G.MESH).reduce((a, m) => a + (m ? m.ntri : 0), 0) : 0; } };
    MODELS.push(G); return G; }
  /* ---- one GPU pass (20zt5's): parts ({ part, R, o, s, sc, al, glow, glow2, kind, fx, wear, spill, outline }) in model units, the view
     V { k (px a unit), Rh (the heading), X0, Y0 (where the model's origin falls) } on c; o: { light, t, outline, res }. spill carries a
     colour's hue to the material (1 + hue; 0 none) ---- */
  function glPass(c, V, list, o, G) {
    const k = V.k, PX = [1, 0, 0], PY = [0, GY, -ZK], PD = CW, LT = LIGHT[o.light] || LIGHT.greyshore;
    let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9;
    for (const it of list) { if (!G.MESH[it.part]) continue; const [lo, hi] = G.bounds(it.part), sc = it.sc || [1, 1, 1], s = it.s || 1;
      for (let q = 0; q < 8; q++) { const lc = [(q & 1 ? hi[0] : lo[0]) * sc[0] * s, (q & 2 ? hi[1] : lo[1]) * sc[1] * s, (q & 4 ? hi[2] : lo[2]) * sc[2] * s], w = mv(V.Rh, vadd(it.o, mv(it.R, lc))), sx = V.X0 + w[0] * k, sy = V.Y0 + (w[1] * GY - w[2] * ZK) * k;
        if (sx < bx0) bx0 = sx; if (sx > bx1) bx1 = sx; if (sy < by0) by0 = sy; if (sy > by1) by1 = sy; } }
    { const pad = 2 + k * 0.03; bx0 -= pad; by0 -= pad; bx1 += pad; by1 += pad; }
    if (!(bx1 > bx0)) return false;
    const m = c.getTransform ? c.getTransform() : null, soft = GLM.soft && !win('__COL_GLHQ'), dev = (m ? Math.max(0.25, Math.hypot(m.a, m.b)) : 1) * DRAWK.on(c) * (soft ? 0.5 : 1) * (o.res || 1);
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
  const bone = (part, a, b, ex, up) => P(part, a, frameXZ(vsub(b, a), up || [0, 0, 1]), ex);
  const rz = rotZ, ry = rotY, rx = rotX, at3 = (R, p) => mv(R, p);
  const grp = (L, go, GR) => { for (const p of L) { p.o = vadd(go, mv(GR, p.o)); p.R = mm(GR, p.R); } return L; };
  const proj = (V, p) => { const w = mv(V.Rh, p); return [V.X0 + w[0] * V.k, V.Y0 + (w[1] * GY - w[2] * ZK) * V.k]; };
  function halos(c, V, list) { if (!list || !list.length || typeof glowSprite !== 'function') return; c.save(); c.globalCompositeOperation = 'lighter';
    for (const [p, r, col, a] of list) { if (!(a > 0.01)) continue; const [x, y] = proj(V, p), R = r * V.k; c.globalAlpha = Math.min(1, a); c.drawImage(glowSprite(col), x - R, y - R, R * 2, R * 2); } c.restore(); }
  /* soft streams of light laid in the picture (the hatchling's tail): from p0 back to p1, half-width w at p0, colour col, strength a */
  function streams(c, V, list) { if (!list || !list.length) return; c.save(); c.globalCompositeOperation = 'lighter';
    for (const [p0, p1, w, col, a] of list) { if (!(a > 0.01)) continue; const A = proj(V, p0), B = proj(V, p1), dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, W = w * V.k;
      for (const [wk, al] of [[1.0, 0.3], [0.5, 0.6]]) { const g = c.createLinearGradient(A[0], A[1], B[0], B[1]); g.addColorStop(0, rgbaOf(col, al * a)); g.addColorStop(0.55, rgbaOf(col, al * a * 0.45)); g.addColorStop(1, rgbaOf(col, 0)); c.fillStyle = g;
        c.beginPath(); c.moveTo(A[0] + nx * W * wk, A[1] + ny * W * wk); c.quadraticCurveTo(A[0] + dx * 0.45 + nx * W * wk * 0.6, A[1] + dy * 0.45 + ny * W * wk * 0.6, B[0], B[1]); c.quadraticCurveTo(A[0] + dx * 0.45 - nx * W * wk * 0.6, A[1] + dy * 0.45 - ny * W * wk * 0.6, A[0] - nx * W * wk, A[1] - ny * W * wk); c.closePath(); c.fill(); } }
    c.restore(); }
  const rgbaOf = (hex, a) => { const h = String(hex).replace('#', ''); return `rgba(${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4, 6), 16)},${Math.max(0, Math.min(1, a)).toFixed(3)})`; };
  let BLOB = null;
  function blob(c, x, y, rx2, ry2, a) { if (!BLOB) { BLOB = document.createElement('canvas'); BLOB.width = BLOB.height = 64; const g = BLOB.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(16,16,30,1)'); gr.addColorStop(0.5, 'rgba(16,16,30,.6)'); gr.addColorStop(1, 'rgba(16,16,30,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
    c.save(); c.globalAlpha = a; c.drawImage(BLOB, x - rx2, y - ry2, rx2 * 2, ry2 * 2); c.restore(); }
  /* a two-point leg: hip to foot with the knee lifted toward `out` (a unit vector), lengths l1, l2 */
  function knee(h, f, l1, l2, out) { const d = vsub(f, h), L = Math.min(l1 + l2 - 1e-3, Math.max(1e-3, vlen(d))), u = vnrm(d), a = (l1 * l1 - l2 * l2 + L * L) / (2 * L), hh = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    let w = vsub(out, vmul(u, vdot(out, u))); w = vlen(w) < 1e-5 ? [0, 0, 1] : vnrm(w); return vadd(vadd(h, vmul(u, a)), vmul(w, hh)); }
  const NS = (n, q) => Math.max(4, Math.round(n * q));
  function arcTube(B, pts, r, m, seg) { for (let i = 1; i < pts.length; i++) B.tube(pts[i - 1], pts[i], r, r, m, { seg: seg || 5, cap0: i === 1 ? 'round' : false, cap1: i === pts.length - 1 ? 'round' : false }); return B; }
  /* a pyramid of flat facets over a ring of corners (a cut-glass plate): its apex raised by h along the plate's normal n */
  function gemPlate(B, pts, h, m) { let c = [0, 0, 0]; for (const p of pts) c = vadd(c, p); c = vmul(c, 1 / pts.length); let n = [0, 0, 0];
    for (let i = 0; i < pts.length; i++) n = vadd(n, vcross(vsub(pts[i], c), vsub(pts[(i + 1) % pts.length], c))); n = vnrm(n); if (vdot(n, c) < 0) n = vmul(n, -1);
    const apex = vadd(c, vmul(n, h)); for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], fn = vcross(vsub(a, apex), vsub(b, apex)); B.facet(vdot(fn, n) >= 0 ? [apex, a, b] : [apex, b, a], m); } return B; }

  /* ======================= the models ======================= */
  const DEF = {};
  /* ---- the greyling: a crab-husk of bleached grey chitin, seen walking sideways as a crab does (its front turned toward the viewer): a
     domed cracked shell with a toothed rim, two big pincers, six jointed legs, eye-stalks with empty grey eyes. Painted (the Horde), its
     shell wears a wet coat of its colour. 'block' (holding on, draining) pressed down, claws clamped, the cracks glowing with your colours;
     'hit' flinching, claws up, eyes in; 'die' flipped onto its back, legs curling ---- */
  const GR_LEGS = [0.26, 0.0, -0.26];
  DEF.greyling = { ext: 2.1, ink: 2.4, nf: 4, faced: false, yaw: 1.42, modes: ['', 'block', 'hit', 'die'], few: { block: 2, hit: 1 }, foot: 0.66,
    G: model('greyling', q => { const out = {}, Bd = () => GLM.builder(q);
      out.shell = (() => { const B = Bd(); B.ell([0, 0, 0.47], [0.6, 0.72, 0.32], HUSK, { seg: 24, rings: 10, th1: Math.PI * 0.6 });
        B.push([0.6 / 0.66, 0, 0], [0, 0.72 / 0.66, 0], [0, 0, 1], [0, 0, 0.36]); B.tor([0, 0, 0], 0.66, 0.06, HUSK, { seg: 30, rseg: 6 }); B.pop();
        // (the toothed front rim, the cracks across the dome, two worn bosses)
        for (let i = -2; i <= 2; i++) { const a = i * 0.3, x = Math.cos(a) * 0.62, y = Math.sin(a) * 0.74; B.spike([x * 0.97, y * 0.97, 0.4], [x * 1.12, y * 1.1, 0.44 + (i % 2 ? 0.03 : 0)], 0.05, HUSK, { seg: 5 }); }
        arcTube(B, [[0.32, -0.3, 0.68], [0.12, -0.1, 0.77], [0.18, 0.12, 0.77], [0.04, 0.32, 0.71]], 0.03, HCRACK, 5);
        arcTube(B, [[-0.26, -0.36, 0.69], [-0.06, -0.12, 0.775], [-0.24, 0.08, 0.755], [-0.38, 0.3, 0.64]], 0.028, HCRACK, 5);
        arcTube(B, [[0.12, -0.1, 0.77], [-0.06, -0.12, 0.775]], 0.016, HCRACK, 4);
        B.ell([-0.12, -0.42, 0.67], [0.1, 0.12, 0.05], HUSK, { seg: 8, rings: 4 }); B.ell([0.2, 0.44, 0.65], [0.09, 0.1, 0.045], HUSK, { seg: 8, rings: 4 });
        B.ell([0, 0, 0.32], [0.5, 0.62, 0.15], HBELLY, { seg: 16, rings: 6 });
        // (the mouthparts under the front rim)
        B.box([0.5, 0, 0.3], [0.06, 0.16, 0.06], 0.03, HLEG); B.box([0.54, 0.06, 0.26], [0.03, 0.04, 0.04], 0.015, HLEG); B.box([0.54, -0.06, 0.26], [0.03, 0.04, 0.04], 0.015, HLEG);
        return B.done(); })();
      out.stalk = Bd().tube([0, 0, 0], [0.38, 0, 0], 0.04, 0.034, HLEG, { seg: 6 }).done();
      out.eye = Bd().sph([0, 0, 0], 1, HEYE, 12).done();
      out.arm = Bd().tube([0, 0, 0], [0.4, 0, 0], 0.085, 0.072, HLEG, { seg: 8 }).done();
      out.fore = Bd().tube([0, 0, 0], [0.3, 0, 0], 0.075, 0.095, HLEG, { seg: 8 }).done();
      out.palm = (() => { const B = Bd(); B.ell([0.2, 0, 0], [0.27, 0.17, 0.16], HUSK, { seg: 16, rings: 8 });
        B.tube([0.4, 0, -0.04], [0.72, 0, -0.1], 0.08, 0.016, HUSK, { seg: 7, cap1: 'round' }); for (const k of [0.46, 0.56]) B.spike([k, 0, 0.0], [k + 0.04, 0, 0.07], 0.024, HUSK, { seg: 4 }); return B.done(); })();
      out.dactyl = Bd().tube([0, 0, 0], [0.36, 0, 0], 0.065, 0.014, HUSK, { seg: 7, cap1: 'round' }).done();
      out.leg1 = Bd().tube([0, 0, 0], [0.4, 0, 0], 0.048, 0.04, HLEG, { seg: 6 }).done();
      out.leg2 = Bd().tube([0, 0, 0], [0.46, 0, 0], 0.04, 0.008, HLEG, { seg: 6, cap1: false }).done();
      return out; }),
    pose(ph, md, o) { const hold = md === 'block' ? 1 : 0, hit = md === 'hit' ? 1 : 0, die = md === 'die', kd = die ? clamp(ph * 1.25, 0, 1) : 0, run = ph * TAU, L = [], hz = [];
      const sp = o.spill || 0, gl = hold ? 1.8 + 0.6 * Math.sin(ph * TAU * 2) : 0, fx = kd * 0.85;
      const bob = hold ? -0.06 : 0.025 * Math.abs(Math.sin(run * 2)), pitch = hold ? 0.12 : hit ? -0.16 : 0.03 * Math.sin(run * 2);
      const B0 = [];
      B0.push(P('shell', [0, 0, 0], I3(), { wear: 0.4, glow: gl, spill: sp, fx, glow2: hit * 0.35 }));
      // the eye-stalks: up from the front of the shell, drawn in when struck, swept back while it drains
      for (const sy of [1, -1]) { const base = [0.4, sy * 0.13, 0.62], dir = hit ? vnrm([0.4, sy * 0.15, 0.4]) : hold ? vnrm([-0.2, sy * 0.25, 1]) : vnrm([0.25 + 0.08 * Math.sin(run + sy), sy * 0.18, 1]), ln = hit ? 0.16 : 0.38, tip = vadd(base, vmul(dir, ln));
        B0.push(bone('stalk', base, tip, { s: 1, sc: [ln / 0.38, 1, 1], wear: 0.5, spill: sp, fx }), P('eye', vadd(tip, vmul(dir, 0.09)), frameXZ([1, sy * 0.25, 0.15], [0, 0, 1]), { s: 0.14, wear: 0.3 + (sy > 0 ? 0 : 0.3), fx, outline: false })); }
      // the pincers: out at the front, opening and shutting; clamped forward while it holds; raised to guard when struck
      for (const sy of [1, -1]) { const sh = [0.36, sy * 0.46, 0.44], el = hold ? [0.74, sy * 0.62, 0.36] : hit ? [0.5, sy * 0.86, 0.7] : [0.56, sy * 0.92, 0.5 + 0.03 * Math.sin(run + sy)],
          wr0 = hold ? [1.05, sy * 0.36, 0.32] : hit ? [0.66, sy * 0.7, 1.0] : [0.98, sy * 1.0, 0.52], wr = vadd(sh, vmul(vnrm(vsub(el, sh)), 0.4)), wr2 = vadd(wr, vmul(vnrm(vsub(wr0, wr)), 0.3));
        B0.push(bone('arm', sh, wr, { wear: 0.5, spill: sp, fx }), bone('fore', wr, wr2, { wear: 0.55, spill: sp, fx }));
        const PR = frameXZ(vsub(wr2, wr), [0, 0, 1]), pl = vadd(wr2, at3(PR, [-0.04, 0, 0])), open = hold ? 0.02 : hit ? 0.55 : 0.3 + 0.24 * Math.sin(run * 2 + sy * 1.3);
        B0.push(P('palm', pl, PR, { wear: 0.45 + sy * 0.1, spill: sp, fx, glow2: hit * 0.3 }), P('dactyl', vadd(pl, at3(PR, [0.34, 0, 0.09])), mm(PR, ry(-open)), { wear: 0.6, spill: sp, fx })); }
      // six legs: a sideways scuttle (alternating), braced while it holds, curling up as it dies
      GR_LEGS.forEach((lx, i) => { for (const sy of [1, -1]) { const u = run * 2 + i * 2.1 + (sy > 0 ? 0 : Math.PI), hip = [lx, sy * 0.5, 0.36];
        let foot = hold ? [lx * 1.25, sy * 0.98, 0] : [lx * 1.35 + Math.cos(u) * 0.05, sy * (0.98 + 0.03 * i) + Math.sin(u) * 0.1, Math.max(0, Math.cos(u)) * 0.09];
        if (die) foot = vlerp(foot, [lx * 0.7, sy * 0.55, -0.05], kd * 0.8);   // (curled in under its belly: legs up once it has flipped)
        const kn = knee(hip, foot, 0.4, 0.46, vnrm([0, sy * 0.45, 1]));
        B0.push(bone('leg1', hip, kn, { wear: 0.4 + i * 0.1, spill: sp, fx }), bone('leg2', kn, foot, { wear: 0.6 + i * 0.1, spill: sp, fx })); } });
      // the whole husk: bobbing, pressed down, flinching; dying it flips over onto its back
      if (die) { const roll = Math.PI * 0.94 * kd, R = mm(rz(0.3 * kd), rx(roll)), c0 = [0, 0, 0.46]; for (const p of B0) { p.o = vadd(vadd(c0, mv(R, vsub(p.o, c0))), [0.06 * kd, 0.05 * kd, -0.1 * kd + Math.sin(kd * Math.PI) * 0.32]); p.R = mm(R, p.R); } }
      else grp(B0, [hit ? -0.06 : 0, 0, bob], ry(pitch));
      for (const p of B0) L.push(p);
      if (hold) hz.push([[0.1, 0, 0.8], 0.75, sp ? hslHex(sp - 1, 0.9, 0.7) : '#FFFFFF', 0.25 + 0.12 * Math.sin(ph * TAU * 2)]);
      return { parts: L, halos: hz, shadow: die ? [1.05, 0.4, 0.26] : [1.12, 0.42, 0.34] }; } };

  /* ---- the hue wisp: an orb of loose colour: a wobbling ball of glossy liquid paint, marbled with the hues beside its own and lit from
     within, three drips hanging from it; its hue (the sprite's colour; a wild wisp runs round the wheel frame by frame). 'block' (about to
     burst) swollen a third, glowing, drips drawn up, droplets spun round it; 'hit' squashed; 'die' burst into a crown of paint and drops ---- */
  DEF.huewisp = { ext: 2.2, nf: 6, faced: false, yaw: 0.2, modes: ['', 'block', 'hit', 'die'], few: { block: 3, hit: 1 }, foot: 0.98, wheel: true,
    G: model('huewisp', q => { const out = {}, Bd = () => GLM.builder(q);
      out.orb = (() => { const B = Bd(); B.surf((u, v) => { const a = u * TAU, th = v * Math.PI, w = 1 + 0.018 * Math.sin(a * 3 + th * 2) * Math.sin(th) + 0.012 * Math.cos(a * 5 - th * 3) * Math.sin(th); return [Math.sin(th) * Math.cos(a) * w, Math.sin(th) * Math.sin(a) * w, Math.cos(th) * w * (1 - 0.04 * Math.sin(th))]; }, NS(26, q), NS(16, q), () => PAINT, { flip: true }); return B.done(); })();
      out.drip = (() => { const B = Bd(); B.lathe([[0, 0.0], [0.04, 0.09], [0.2, 0.1], [0.45, 0.11], [0.68, 0.16], [0.82, 0.18], [0.94, 0.13], [1.0, 0.0]], DRIP, { seg: 10 }); return B.done(); })();
      out.drop = Bd().sph([0, 0, 0], 1, DRIP, 10).done();
      out.crown = (() => { const B = Bd(); B.surf((u, v) => { const a = u * TAU, pet = 0.5 + 0.5 * Math.cos(a * 8), rr = 0.25 + 0.8 * v + 0.12 * v * pet, z = 0.42 * v * v * (0.45 + 0.55 * pet) + 0.02; return [Math.cos(a) * rr, Math.sin(a) * rr, z]; }, NS(48, q), NS(5, q), () => DRIP);
        B.ell([0, 0, 0.01], [0.42, 0.42, 0.06], PAINT, { seg: 18, rings: 4 }); return B.done(); })();
      return out; }),
    pose(ph, md, o) { const sw = md === 'block' ? 1 : 0, hit = md === 'hit' ? 1 : 0, die = md === 'die', kd = die ? clamp(ph * 1.25, 0, 1) : 0, L = [], hz = [], sp = o.spill || 0, hue = sp ? sp - 1 : 0;
      const bob = Math.sin(ph * TAU) * 0.06, z0 = 1.42 + bob, s0 = 0.62 * (1 + 0.03 * Math.sin(ph * TAU * 2)) * (sw ? 1.3 + 0.05 * Math.sin(ph * TAU * 3) : 1), col = hslHex(hue, 0.92, 0.66);
      if (!die) {
        L.push(P('orb', [0, 0, z0], rz(ph * 1.3), { s: s0, sc: hit ? [1.16, 1.16, 0.78] : [1, 1, 1], spill: sp, kind: sw, glow: sw ? 1.4 : 0.45, glow2: hit * 0.5, wear: 0.3 }));
        // the drips under it: swinging, drawn up as it swells
        for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 1.2, at = [Math.cos(a) * 0.5 * s0, Math.sin(a) * 0.5 * s0, z0 - 0.8 * s0], ln = (sw ? 0.22 : 0.62 + 0.16 * Math.sin(ph * TAU * 2 + i * 1.7)) * (hit ? 0.7 : 1), sway = Math.sin(ph * TAU + i) * 0.1;
          L.push(bone('drip', vsub(at, [0, 0, -0.05]), vadd(at, [sway + Math.cos(a) * 0.08, sway * 0.5 + Math.sin(a) * 0.08, -ln]), { s: 1, sc: [ln, 0.85 * s0 / 0.62, 0.85 * s0 / 0.62], spill: 1 + ((((sp || 1) - 1) + (i - 1) * 0.12) % 1 + 1) % 1, wear: 0.4 + i * 0.2 }, [1, 0, 0])); }
        // swelling: droplets spun round it
        if (sw) for (let i = 0; i < 4; i++) { const a = ph * TAU * 1.5 + i / 4 * TAU, rr = s0 * 1.35; L.push(P('drop', [Math.cos(a) * rr, Math.sin(a) * rr * 0.9, z0 + Math.sin(a * 2) * 0.12], I3(), { s: 0.08, spill: sp, wear: 0.2 + i * 0.2 })); }
        hz.push([[0, 0, z0], s0 * (2.1 + sw * 0.4), col, sw ? 0.62 : 0.42]); }
      else {
        // bursting: the orb gone in a flash, a crown of paint splashed on the floor, drops flung out and falling
        if (kd < 0.25) L.push(P('orb', [0, 0, z0 * (1 - kd)], I3(), { s: s0 * (1.25 - kd), sc: [1.15, 1.15, 0.8], spill: 1, kind: 2, glow: 1.6, glow2: 1 - kd * 4, wear: 0.3 }));
        L.push(P('crown', [0, 0, 0], rz(0.4), { s: 0.45 + 0.5 * kd, sc: [1, 1, Math.max(0.15, 1 - kd * 0.75)], spill: 1, kind: 2, wear: 0.5, fx: Math.max(0, kd - 0.5) * 0.8 }));   // (a splash of every colour: the same in every frame)
        for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3, rr = 0.35 + 0.85 * kd, zz = Math.max(0.05, 1.2 * Math.sin(Math.min(1, kd * 1.3) * Math.PI) * (0.6 + 0.3 * (i % 2)));
          L.push(P('drop', [Math.cos(a) * rr, Math.sin(a) * rr * 0.9, zz], I3(), { s: 0.09 * (1 - kd * 0.4), spill: 1 + i / 6, wear: 0.2 + i * 0.1 })); }
        hz.push([[0, 0, 0.6], 1.6 + kd, '#FFFFFF', 0.35 * (1 - kd)]); }
      return { parts: L, halos: hz, shadow: die ? [0.9, 0.34, 0.2] : [0.62 * (1 + sw * 0.3), 0.22, 0.22] }; } };

  /* ---- the prism ray: a glass manta: wings of clear glass catching a rainbow along their leading edges and down its spine, two eyes,
     cephalic fins of crystal, a long glass tail; it glides with slow wingbeats, its front turned toward the viewer (as the 2D shows it).
     'block' (aiming) wings held level, eyes white, a point of light gathering at its mouth; 'hit' wings jerked up; 'die' cracked and
     falling, a wing breaking away ---- */
  const RW = (u, v, side) => { const lead = 0.55 - 0.66 * Math.pow(u, 1.2), trail = -0.45 + 0.2 * u, th = 0.13 * Math.pow(1 - u, 0.7) + 0.008, ph = v * TAU, s = 0.5 - 0.5 * Math.cos(ph), camber = 0.07 * (1 - u) * (1 - Math.pow(2 * s - 1, 2));
    return [lead + (trail - lead) * s, side * 1.2 * u, th * Math.sin(ph) * 0.5 + camber - 0.34 * u * u + 0.08 * u]; };   // (from its root; the part is set at the body's edge)
  DEF.prismray = { ext: 2.15, nf: 4, faced: false, yaw: -Math.PI / 2 + 0.28, modes: ['', 'block', 'hit', 'die'], few: { block: 2, hit: 1 }, foot: 0.95,
    G: model('prismray', q => { const out = {}, Bd = () => GLM.builder(q);
      for (const [nm, side] of [['wingL', 1], ['wingR', -1]]) { const B = Bd(); B.surf((u, v) => RW(u, v, side), NS(14, q), NS(12, q), () => GLASS, { flip: side < 0, e: (u, v) => Math.max(Math.pow(Math.max(0, Math.cos(v * TAU)), 6), Math.pow(u, 7)) });
        // (the rainbow along its leading edge)
        const pts = []; for (let i = 0; i <= 10; i++) { const u = i / 10 * 0.97, p = RW(u, 0, side); pts.push([p[0] + 0.01, p[1], p[2] + 0.02]); } arcTube(B, pts, 0.028, RAINBOW, 5);
        out[nm] = B.done(); }
      out.body = (() => { const B = Bd(); B.ell([0.04, 0, 0], [0.62, 0.3, 0.13], GLASS, { seg: 20, rings: 9 });
        arcTube(B, [[0.42, 0, 0.1], [0.1, 0, 0.135], [-0.3, 0, 0.11], [-0.56, 0, 0.05]], 0.022, RAINBOW, 4);
        for (const sy of [1, -1]) B.crystal([0.46, sy * 0.15, 0.0], [0.74, sy * 0.2, 0.06], 0.05, GLASS, { n: 4, seed: sy + 3, belly: 0.3, base: 0.8 });
        B.ell([0.5, 0, -0.04], [0.06, 0.13, 0.03], HOLLOW, { seg: 10, rings: 4 });
        return B.done(); })();
      out.tail = (() => { const B = Bd(); B.tube([-0.5, 0, 0.02], [-1.0, 0, 0.06], 0.045, 0.026, GLASS, { seg: 6, cap0: 'round', cap1: false }); B.tube([-1.0, 0, 0.06], [-1.55, 0, 0.0], 0.026, 0.006, GLASS, { seg: 6, cap0: false, cap1: false }); return B.done(); })();
      out.eye = Bd().sph([0, 0, 0], 1, EYE, 10).done();
      out.eyelit = Bd().sph([0, 0, 0], 1, LIT, 10).done();
      out.core = Bd().sph([0, 0, 0], 1, LIT, 12).done();
      return out; }),
    pose(ph, md) { const aim = md === 'block' ? 1 : 0, hit = md === 'hit' ? 1 : 0, die = md === 'die', kd = die ? clamp(ph * 1.25, 0, 1) : 0, L = [], hz = [];
      const fl = aim ? 0.12 : hit ? 0.55 : 0.3 * Math.sin(ph * TAU), bob = aim ? 0 : Math.sin(ph * TAU) * 0.05, z0 = die ? 1.15 * (1 - kd) + 0.16 * kd + Math.sin(kd * Math.PI) * 0.1 : 1.15 + bob;
      const fx = kd * 0.85, B0 = [];
      B0.push(P('body', [0, 0, 0], I3(), { wear: 0.35, fx, glow2: hit * 0.4 }), P('tail', [0, 0, 0], rz(0.12 * Math.sin(ph * TAU + 1)), { wear: 0.5, fx }));
      for (const [nm, side] of [['wingL', 1], ['wingR', -1]]) { const brk = die && side < 0 ? kd : 0, ang = die ? -0.55 * kd * (side > 0 ? 1 : 1.6) : fl;
        B0.push(P(nm, [-0.04 * brk, side * (0.2 + 0.22 * brk), -0.05 * brk], mm(rx(side * ang), rz(side * 0.35 * brk)), { wear: 0.4 + side * 0.1, fx, glow2: hit * 0.3 })); }
      for (const sy of [1, -1]) B0.push(P(aim ? 'eyelit' : 'eye', [0.4, sy * 0.15, 0.1], I3(), { s: 0.06, kind: 0, glow: aim ? 1.6 : 0.4, wear: 0.3, outline: false, fx }));
      if (aim) { const g = 0.75 + 0.25 * Math.sin(ph * TAU * 2); B0.push(P('core', [0.12, 0, 0.13], I3(), { s: 0.1 + 0.03 * g, kind: 0, glow: 1.8, outline: false })); }
      const GR = die ? mm(rx(0.5 * kd), ry(0.3 * kd)) : ry(aim ? 0.1 : hit ? 0.3 : 0.16);
      grp(B0, [0, 0, z0], GR); for (const p of B0) L.push(p);
      if (aim) { const cp = vadd([0, 0, z0], mv(GR, [0.12, 0, 0.13])); hz.push([cp, 0.75 + 0.15 * Math.sin(ph * TAU * 2), '#FFFFFF', 0.75], [cp, 1.6, CC.GLASS || '#C8EEF4', 0.4]); }
      else if (!die) hz.push([[0, 0, z0], 1.5, CC.GLASS || '#C8EEF4', 0.16]);
      return { parts: L, halos: hz, shadow: die ? [1.2, 0.42, 0.28] : [1.15, 0.36, 0.2] }; } };
  DEF.lensray = Object.assign({}, DEF.prismray);   // (20zn's stage-only prism ray: the same glass manta, its own pictures)

  /* ---- the shardback: a glass turtle: a shell of faceted glass plates in a lead of dark glass, a rainbow caught in each plate, a sea-green
     scaled body, a pale plastron, a beaked head. 'block' (winding up) braced, head low, light gathering in the shell; 'dash' (charging)
     stretched out, head forward, legs swept back; 'hit' head drawn in; 'die' flipped onto its back, the shell cracked ---- */
  const SB_D = (th, ph) => [0.84 * Math.sin(th) * Math.cos(ph), 0.72 * Math.sin(th) * Math.sin(ph), 0.3 + 0.66 * Math.cos(th)];
  const SB_HIPS = [[0.42, 0.5, 1], [0.42, -0.5, 1], [-0.42, 0.48, 0], [-0.42, -0.48, 0]];
  DEF.shardback = { ext: 1.85, nf: 4, faced: true, head: 0.5, modes: ['', 'block', 'dash', 'hit', 'die'], few: { block: 2, dash: 2, hit: 1 }, foot: 0.68,
    G: model('shardback', q => { const out = {}, Bd = () => GLM.builder(q);
      out.shell = (() => { const B = Bd(), gap = 0.06, shrink = (pts) => { let c = [0, 0, 0]; for (const p of pts) c = vadd(c, p); c = vmul(c, 1 / pts.length); return pts.map(p => vlerp(p, c, gap)); };
        // (the lead: a dark dome just under the plates, showing in the seams)
        B.ell([0, 0, 0.3], [0.8, 0.69, 0.64], LEAD, { seg: 20, rings: 8, th1: Math.PI * 0.5 });
        const T0 = 0.42, T1 = 0.95, T2 = 1.42;
        gemPlate(B, shrink([0, 1, 2, 3, 4, 5].map(i => SB_D(T0, i / 6 * TAU))), 0.05, PLATE);
        for (let i = 0; i < 6; i++) { const a0 = i / 6 * TAU, a1 = (i + 1) / 6 * TAU; gemPlate(B, shrink([SB_D(T0, a0), SB_D(T1, a0), SB_D(T1, (a0 + a1) / 2), SB_D(T1, a1), SB_D(T0, a1)]), 0.06, PLATE); }
        for (let i = 0; i < 12; i++) { const a0 = i / 12 * TAU, a1 = (i + 1) / 12 * TAU; gemPlate(B, shrink([SB_D(T1, a0), SB_D(T2, a0), SB_D(T2, a1), SB_D(T1, a1)]), 0.04, PLATE); }
        // (the plastron's pale rim, the body under it)
        B.push([0.86 / 0.8, 0, 0], [0, 0.74 / 0.8, 0], [0, 0, 1], [0, 0, 0.3]); B.tor([0, 0, 0], 0.8, 0.055, BONE, { seg: 28, rseg: 5 }); B.pop();
        B.ell([0, 0, 0.27], [0.74, 0.62, 0.17], SKIN, { seg: 16, rings: 6 }); B.ell([0, 0, 0.13], [0.7, 0.58, 0.05], BONE, { seg: 16, rings: 4 });
        B.spike([-0.72, 0, 0.27], [-0.98, 0, 0.2], 0.07, SKIN, { seg: 6 });
        return B.done(); })();
      out.neck = Bd().tube([0, 0, 0], [0.34, 0, 0], 0.16, 0.14, SKIN, { seg: 9, cap0: false }).done();
      out.head = (() => { const B = Bd(); B.ell([0.16, 0, 0.03], [0.27, 0.2, 0.19], SKIN, { seg: 16, rings: 9 });
        B.tube([0.36, 0, -0.03], [0.5, 0, -0.08], 0.09, 0.025, BONE, { seg: 6 }); B.ell([0.32, 0, -0.08], [0.11, 0.13, 0.05], BONE, { seg: 8, rings: 4 });
        for (const sy of [1, -1]) B.ell([0.27, sy * 0.14, 0.1], [0.05, 0.05, 0.055], EYE, { seg: 10, rings: 6 });
        return B.done(); })();
      out.leg = (() => { const B = Bd(); B.ell([0.17, 0, 0], [0.21, 0.1, 0.075], SKIN, { seg: 10, rings: 6 }); for (let i = -1; i <= 1; i++) B.spike([0.34, i * 0.05, -0.02], [0.42, i * 0.07, -0.05], 0.018, BONE, { seg: 4 }); return B.done(); })();
      return out; }),
    pose(ph, md) { const wind = md === 'block' ? 1 : 0, dash = md === 'dash' ? 1 : 0, hit = md === 'hit' ? 1 : 0, die = md === 'die', kd = die ? clamp(ph * 1.25, 0, 1) : 0, run = ph * TAU * (dash ? 1.5 : 1), L = [], hz = [];
      const fx = kd * 0.85, B0 = [], sglow = wind ? 0.9 + 0.4 * Math.sin(ph * TAU * 2) : dash ? 0.7 : 0.2;
      B0.push(P('shell', [0, 0, 0], I3(), { wear: 0.45, glow: sglow * (1 - kd), glow2: hit * 0.4, fx }));
      // the head on its neck: out, drawn low and back to wind up, thrust forward to charge, pulled in when struck
      const ext = hit ? 0.25 : wind ? 0.7 : dash ? 1.2 : 0.95 + 0.05 * Math.sin(run * 2), nb = [0.6, 0, 0.36], nd = vnrm(wind ? [1, 0, -0.2] : dash ? [1, 0, 0.08] : [1, 0, 0.35 + 0.05 * Math.sin(run)]), ne = vadd(nb, vmul(nd, 0.34 * ext));
      B0.push(bone('neck', nb, ne, { sc: [ext, 1, 1], wear: 0.5, fx }), P('head', ne, mm(frameXZ(nd, [0, 0, 1]), ry(die ? 0.6 * kd : wind ? 0.15 : 0)), { wear: 0.4, fx }));
      // four flippers paddling (diagonal pairs); braced to wind up, swept back to charge, tucked when struck, splayed up when dying
      SB_HIPS.forEach(([hx, hy, fr], i) => { const sy = Math.sign(hy), pha = run * 2 + (i === 0 || i === 3 ? 0 : Math.PI), hip = [hx, hy, 0.24];
        let yaw = sy * (fr ? 0.5 : 2.4) + Math.sin(pha) * 0.35 * sy, dn = 0.45;
        if (wind) { yaw = sy * (fr ? 0.3 : 2.6); dn = 0.62; } if (dash) { yaw = sy * (fr ? 1.25 : 2.75); dn = 0.25; } if (hit) { yaw = sy * (fr ? 1.1 : 2.0); dn = 0.1; }
        if (die) { dn = 0.25 + 0.25 * Math.sin(kd * 9 + i); }   // (paddling feebly, upside down)
        B0.push(P('leg', hip, mm(rz(yaw), ry(dn)), { s: fr ? 1.5 : 1.25, wear: 0.4 + i * 0.12, fx })); });
      let GO = [0, 0, 0], GR = I3();
      if (die) { const roll = Math.PI * 0.96 * kd, c0 = [0, 0, 0.45]; GR = mm(rz(-0.25 * kd), rx(roll)); for (const p of B0) { p.o = vadd(vadd(c0, mv(GR, vsub(p.o, c0))), [0, 0.04 * kd, -0.02 * kd + Math.sin(kd * Math.PI) * 0.35]); p.R = mm(GR, p.R); } }
      else { GO = [hit ? -0.05 : dash ? 0.05 : 0, 0, wind ? -0.04 : dash ? 0.06 + 0.03 * Math.abs(Math.sin(run * 2)) : 0.015 * Math.abs(Math.sin(run * 2))]; grp(B0, GO, ry(dash ? 0.1 : wind ? 0.08 : hit ? -0.08 : 0)); }
      for (const p of B0) L.push(p);
      if (!die && sglow > 0.5) hz.push([vadd(GO, [0, 0, 0.75]), 1.2, CC.GLASS || '#C8EEF4', 0.18 + 0.2 * (sglow - 0.5)]);
      return { parts: L, halos: hz, shadow: die ? [1.05, 0.4, 0.28] : [1.15, 0.42, 0.34] }; } };

  /* ---- the chroma wraith: a tall hooded wraith of the fallen colour (shifting between its two hues with the light and its height,
     starlit), a tattered hem, a dark hollow hood with two white slit eyes, a long blade of star-glass for a hand. 'block' (winding up) the
     blade raised overhead, leaning back; 'dash' (slashing) lunging, the blade swept down across; 'hit' a jolt; 'die' sinking and fading ---- */
  const WR_R = v => { const pts = [[0, 0.5], [0.3, 0.4], [0.6, 0.42], [0.76, 0.38], [0.88, 0.3], [0.96, 0.17], [1, 0.0]]; for (let i = 1; i < pts.length; i++) if (v <= pts[i][0]) { const [a, ra] = pts[i - 1], [b, rb] = pts[i], t = (v - a) / (b - a); return ra + (rb - ra) * (t * t * (3 - 2 * t)); } return 0; };
  DEF.chromawraith = { ext: 2.25, nf: 4, faced: false, yaw: 1.0, modes: ['', 'block', 'dash', 'hit', 'die'], few: { block: 2, dash: 2, hit: 1 }, foot: 0.86,
    G: model('chromawraith', q => { const out = {}, Bd = () => GLM.builder(q);
      out.body = (() => { const B = Bd(); B.surf((u, v) => { const a = u * TAU, hem = 0.1 + 0.16 * (0.5 + 0.5 * Math.sin(a * 5 + 0.6)) + 0.05 * Math.sin(a * 11), z = hem * (1 - v) + 2.3 * v, R = WR_R(v) * (1 + (1 - v) * 0.08 * Math.sin(a * 7)), bend = 0.08 * Math.pow(sstep(0.7, 1, v), 1.5);
          return [Math.cos(a) * R * 0.9 + bend, Math.sin(a) * R, z]; }, NS(28, q), NS(14, q), () => UNS, { e: (u, v) => Math.pow(1 - v, 6) });
        // (the hood's dark hollow and its rim)
        B.ell([0.33, 0, 1.78], [0.07, 0.22, 0.17], HOLLOW, { seg: 12, rings: 6 });
        B.push([0, 0.24, 0], [0, 0, 0.18], [0.25, 0, 0], [0.35, 0, 1.78]); B.tor([0, 0, 0], 1.0, 0.13, UNS, { seg: 16, rseg: 5 }); B.pop();
        // (the far arm: a ragged sleeve hanging)
        B.tube([0.0, 0.4, 1.42], [0.12, 0.52, 1.02], 0.09, 0.05, UNS, { seg: 7 });
        return B.done(); })();
      out.eye = (() => { const B = Bd(); B.ell([0, 0, 0], [0.035, 0.085, 0.04], LIT, { seg: 10, rings: 5 }); return B.done(); })();
      out.sleeve = Bd().tube([0, 0, 0], [0.42, 0, 0], 0.1, 0.065, UNS, { seg: 8 }).done();
      out.blade = (() => { const B = Bd(); B.crystal([-0.04, 0, 0], [1.15, 0, 0], 0.11, BLADE, { n: 4, seed: 2, belly: 0.25, base: 0.7, thin: 0.32, bend: 0.06 }); B.sph([0, 0, 0], 0.07, UNS, 8); return B.done(); })();
      return out; }),
    pose(ph, md) { const up = md === 'block' ? 1 : 0, sl = md === 'dash' ? 1 : 0, hit = md === 'hit' ? 1 : 0, die = md === 'die', kd = die ? clamp(ph * 1.25, 0, 1) : 0, L = [], hz = [];
      const fx = kd, sw = Math.sin(ph * TAU) * 0.06, bob = Math.sin(ph * TAU) * 0.05, B0 = [], gl = up ? 1.2 : sl ? 1.4 : 0.6;
      B0.push(P('body', [0, 0, 0], I3(), { wear: 0.4, glow: gl * (1 - kd), glow2: hit * 0.45, fx, kind: 0 }));
      for (const sy of [1, -1]) B0.push(P('eye', [0.395, sy * 0.1, 1.8], mm(rz(sy * 0.15), rx(-sy * 0.3)), { kind: 0, glow: (up || sl ? 2.2 : 1.2) * (1 - kd), wear: 0.3, outline: false, fx }));
      // the blade arm: the shoulder on the near side; raised overhead (wind-up), swept down across (slash), forward (idle)
      const sh = [0.1, -0.38, 1.5], hd = up ? [0.0, -0.5, 1.98] : sl ? [0.42, -0.32, 1.1] : [0.38, -0.5, 1.36 + sw], bd = up ? vnrm([-0.2, -0.15, 1]) : sl ? vnrm([0.75, 0.25, -0.5]) : vnrm([1, -0.15, 0.12 + sw]);
      B0.push(bone('sleeve', sh, hd, { sc: [vlen(vsub(hd, sh)) / 0.42, 1, 1], wear: 0.5, glow: gl * 0.6 * (1 - kd), fx }), P('blade', hd, frameXZ(bd, [0, 0, 1]), { wear: 0.35, glow: up || sl ? 0.8 : 0.3, fx, glow2: sl * 0.25 }));
      let GR, GO;
      if (die) { GR = mm(ry(0.35 * kd), rx(0.15 * kd)); GO = [0, 0, 0.12 - 0.08 * kd]; for (const p of B0) { p.o = vadd(GO, mv(GR, [p.o[0], p.o[1], p.o[2] * (1 - 0.55 * kd)])); p.R = mm(GR, p.R); p.sc = [(p.sc || [1, 1, 1])[0] * (1 + 0.25 * kd), (p.sc || [1, 1, 1])[1] * (1 + 0.25 * kd), (p.sc || [1, 1, 1])[2] * (1 - 0.5 * kd)]; } }
      else { GR = ry(up ? -0.2 : sl ? 0.32 : hit ? -0.15 : sw); GO = [sl ? 0.25 : hit ? -0.08 : 0, 0, 0.14 + bob]; grp(B0, GO, GR); }
      for (const p of B0) L.push(p);
      const hc = ph % 0.5 < 0.25 ? UNSEEN : UNSEEN2;
      if (!die) { hz.push([vadd(GO, [0, 0, 1.25]), 1.7, hc, 0.3 + gl * 0.12]); if (up || sl) hz.push([vadd(GO, mv(GR, vadd(hd, vmul(bd, 0.7)))), 0.8, STAR, 0.45]); }
      else hz.push([[0, 0, 0.6 + kd * 0.8], 1.6, hc, 0.45 * (1 - kd)]);
      return { parts: L, halos: hz, shadow: [0.75, 0.26, 0.26 * (1 - kd * 0.5)] }; } };

  /* ---- the comet hatchling (Xelvara's brood): an icy round nucleus tinted its colour, big glossy eyes under a frown, a fang, a glowing coma
     and tail streaming behind (longer as it zips, 'dash'); 'hit' squashed; 'die' popped into chunks of ice ---- */
  DEF.comethatch = { ext: 2.6, nf: 4, faced: false, yaw: 0.85, modes: ['', 'dash', 'hit', 'die'], few: { hit: 1 }, foot: 0.9,
    G: model('comethatch', q => { const out = {}, Bd = () => GLM.builder(q);
      out.nuc = (() => { const B = Bd(); B.surf((u, v) => { const a = u * TAU, th = v * Math.PI, w = 1 + 0.05 * Math.sin(a * 4 + th * 3) * Math.sin(th) + 0.035 * Math.sin(a * 9 - th * 5); return [Math.sin(th) * Math.cos(a) * w, Math.sin(th) * Math.sin(a) * w, Math.cos(th) * w]; }, NS(22, q), NS(13, q), () => ICE, { flip: true });
        for (const sy of [1, -1]) { B.ell([0.84, sy * 0.37, 0.12], [0.13, 0.19, 0.27], EYE, { seg: 12, rings: 7 }); B.tube([0.92, sy * 0.1, 0.46], [0.78, sy * 0.54, 0.56], 0.05, 0.045, HOLLOW, { seg: 5 }); }
        B.tube([0.96, -0.08, -0.28], [0.92, -0.06, -0.5], 0.05, 0.008, WHITE, { seg: 5, cap1: false });
        return B.done(); })();
      out.chunk = (() => { const B = Bd(); B.crystal([-0.5, 0, 0], [0.5, 0, 0.06], 0.42, ICE, { n: 5, seed: 4, belly: 0.4, base: 0.85, jit: 0.3 }); return B.done(); })();
      return out; }),
    pose(ph, md, o) { const dash = md === 'dash' ? 1 : 0, hit = md === 'hit' ? 1 : 0, die = md === 'die', kd = die ? clamp(ph * 1.25, 0, 1) : 0, L = [], hz = [], st = [], sp = o.spill || 0, col = sp ? hslHex(sp - 1, 0.95, 0.66) : '#FFB347';
      const wob = Math.sin(ph * TAU), z0 = 0.95 + wob * 0.05, s0 = 0.6;
      if (!die) { L.push(P('nuc', [0, 0, z0], ry(dash ? 0.12 : 0), { s: s0, sc: dash ? [1.12, 0.93, 0.93] : hit ? [1.15, 1.15, 0.8] : [1, 1, 1], spill: sp, wear: 0.4, glow: dash ? 0.9 : 0.5, glow2: hit * 0.5 }));
        const Ln = 2.0 + dash * 1.1 + wob * 0.12; for (let k = 0; k < 3; k++) { const yo = (k - 1) * 0.26, len = Ln * (1 - Math.abs(k - 1) * 0.28); st.push([[-0.2, yo * 0.6, z0 + yo * 0.4], [-len, yo * 1.4 + wob * 0.1 * (k - 1), z0 + 0.1 + yo * 0.8], 0.36, col, 0.85]); }
        hz.push([[0, 0, z0], 1.5, col, 0.55]); }
      else { for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.6, rr = 0.15 + 0.9 * kd; L.push(P('chunk', [Math.cos(a) * rr, Math.sin(a) * rr, Math.max(0.12, z0 + Math.sin(kd * Math.PI) * 0.3 - kd * 0.9)], mm(rz(a + kd * 2), rx(kd * 3 + i)), { s: 0.34 * (1 - kd * 0.3), spill: sp, wear: 0.3 + i * 0.2, fx: kd * 0.7 })); }
        hz.push([[0, 0, z0], 1.6 * (1 + kd), col, 0.6 * (1 - kd)]); }
      return { parts: L, halos: hz, streams: st, shadow: [0.62, 0.2, 0.22 * (1 - kd * 0.5)] }; } };
  const TYPES = Object.keys(DEF);

  /* ======================= baking a sprite frame ======================= */
  let CUR_BIO = null, ACT = null, ACTT = -1e9;
  const gameDbg = () => { try { const D = typeof arc !== 'undefined' && arc && arc.game && arc.game._dbg; return D || null; } catch (e) { return null; } };
  const gameBio = () => { const D = gameDbg(); try { return D && D.F ? D.F.biome : null; } catch (e) { return null; } };
  const bio = () => CUR_BIO || gameBio() || 'greyshore';
  function active() { const t = nowMs(); if (t - ACTT < 250 && ACT != null) return ACT; ACTT = t; const b = CUR_BIO || gameBio(); ACT = (!b || !!LANDS[b]) && glBase(); return ACT; }
  const ST = { baked: 0, ms: 0, prov: 0, over: {}, lazy: 0, lazyK: [], hits: 0, deaths: 0, fx: { passes: 0, folded: 0, quads: 0, tells: 0, strikes: 0, stains: 0, tethers: 0, dashes: 0, bursts: 0, shards: 0, corpses: 0, ms: 0 }, mini: 0 };
  const BW = { t: -1e9, n: 0, ms: 0 }, PROV = [];
  const playing = () => typeof arc !== 'undefined' && arc && arc.state === 'play';
  function budget() { const t = nowMs(); if (t - BW.t > 14) { BW.t = t; BW.n = 0; BW.ms = 0; flushProv(); } return !playing() || win('__COL_NOBUDGET') === 1 || (BW.n < 2 && BW.ms < 4); }
  let PRAF = 0;
  function provTick() { if (PRAF || typeof requestAnimationFrame !== 'function') return; const f = () => { PRAF = 0; if (!PROV.length) return; if (nowMs() - BW.t > 14) { BW.t = nowMs(); BW.n = 0; BW.ms = 0; flushProv(); } if (PROV.length) PRAF = requestAnimationFrame(f); }; PRAF = requestAnimationFrame(f); }
  function flushProv() { const MC = DunArt.monCache; for (let i = 0; i < 2 && PROV.length; i++) { const k = PROV.shift(); if (MC) { MC.delete(k); MC.delete(k + '|f'); } } }
  function ensureFaced() { const f0 = DunArt.FACED; if (f0 && f0.__colb) return; const f = t => { const D = DEF[t]; if (D) return !!(D.faced && active()); return !!(f0 && f0(t)); }; f.__colb = 1; DunArt.FACED = f; }
  const fewOf = (D, md) => !D.few ? 0 : typeof D.few === 'function' ? D.few(md) : D.few[md] || 0;
  /* the hue a picture wears: its sprite colour's (a painted greyling, a hatchling, a wisp given one); a wisp of its own colour runs round the wheel */
  function spillOf(type, D, color, ph) { const MC0 = typeof MON !== 'undefined' && MON[type] ? MON[type].color : null;
    if (D.wheel && (!color || color === MC0)) return 1 + (((ph % 1) + 1) % 1);
    if (type === 'greyling' && (!color || color === MC0)) return 0; const h = hueOf(color); return h < 0 ? 0 : 1 + h; }
  function bake(c, type, r, ph, o) {
    const D = DEF[type], md0 = (o && o.mode) || '', left = md0.charCodeAt(md0.length - 1) === 60, md1 = left ? md0.slice(0, -1) : md0, md = D && D.modes.includes(md1) ? md1 : (D && D.def) || '';
    if (!D || !active() || !D.G.on()) return false;
    ensureFaced();
    if (!budget()) { ST.prov++; provTick(); PROV.push(type + '|' + Math.max(4, Math.round(r)) + '|' + Math.floor(((ph % 1) + 1) % 1 * ((DunArt.NF && DunArt.NF[type]) || 4)) + '|' + (o && o.color) + '|' + md0); return false; }
    const t0 = nowMs(); let ok = false;
    try { const Ps = D.pose(ph, md, { spill: spillOf(type, D, o && o.color, ph), color: o && o.color }), head = D.faced ? (left ? Math.PI - (D.head || 0.4) : (D.head || 0.4)) : (D.yaw || 0), V = { k: r, Rh: rz(head), X0: 0, Y0: D.foot * r }, sh = Ps.shadow;
      if (sh) blob(c, 0, V.Y0, sh[0] * r * 1.05, sh[1] * r * 1.05, sh[2]);
      ok = glPass(c, V, Ps.parts, { light: LANDS[bio()] ? bio() : 'greyshore', t: ph * 10, res: lowFx() ? 0.8 : 1, outline: D.ink || 1.8 }, D.G);   // (the 2D's ink: a little heavier on the pale husk, to read on the grey shore)
      if (ok) { streams(c, V, Ps.streams); halos(c, V, Ps.halos); const half = c.canvas ? c.canvas.width / 2 : 0, b = D.G.box; if (half && b) { const ov = Math.max(-b[0], b[2], -b[1], b[3]) / half; if (ov > (ST.over[type] || 0)) ST.over[type] = +ov.toFixed(2); } }
    } catch (e) { failed(); if (typeof console !== 'undefined') console.warn('COL_BROOD bake ' + type, e); ok = false; }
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
  if (DA) { for (const t of TYPES) wrapType(t); ensureFaced();
    // (Xelvara's hatchling is drawn by 20zr, which loads after this file: its painter wrapped once every file has run)
    if (typeof setTimeout === 'function') setTimeout(() => { try { for (const t of TYPES) wrapType(t); } catch (e) { /* */ } }, 0);
    /* (the sprite cache's door: a still pose's frames asked under one frame's name, so they share its picture) */
    const MS0 = DunArt.monSprite; if (typeof MS0 === 'function' && !MS0.__colb) { const ms = function (type, rpx, ph, color, mode, flash) { const D = DEF[type];
        if (D && D.few && active()) { const m0 = mode || '', md = m0.charCodeAt(m0.length - 1) === 60 ? m0.slice(0, -1) : m0, k = fewOf(D, md); if (k) { const nf = D.nf || 4, fi = Math.floor(((ph % 1) + 1) % 1 * nf), per = Math.max(1, Math.floor(nf / k)); ph = (Math.min(k - 1, Math.floor(fi / per)) * per + 0.5) / nf; } }
        return MS0.call(this, type, rpx, ph, color, mode, flash); }; ms.__colb = 1; DunArt.monSprite = ms; } }

  /* ======================= in play: the hit poses, the corpses ======================= */
  const SKf = () => Math.min((typeof arc !== 'undefined' && arc && arc.dpr) || 1, 2);
  const ATTACK = { block: 1, dash: 1 };
  /* the picture each of ours shows this frame (set just before the monsters are drawn; the simulation never reads m.mode for a hit) */
  function showModes(X) { const t = X.g.t;
    for (const m of X.mons) { const D = DEF[m.type]; if (!D || m.dead || m.boss) continue;
      if (m.cmHp == null) m.cmHp = m.hp; if (m.hp < m.cmHp - 1e-6) { m.cmHitT = t; ST.hits++; } m.cmHp = m.hp;
      const struck = m.cmHitT != null && t - m.cmHitT < 0.22 && t >= m.cmHitT;
      if (struck && !(typeof m.mode === 'string' && ATTACK[m.mode])) m.mode = 'hit';
      else if (m.mode === 'hit' && !struck) m.mode = null; } }
  /* the slain: their death frames left on the floor for 0.6 s, a burst of their matter under them */
  const CORPSE_T = 0.6, DIEFX = { greyling: [3, 'grey'], huewisp: [0, null], prismray: [1, 'glass'], lensray: [1, 'glass'], shardback: [1, 'glass'], chromawraith: [2, 'unseen'], comethatch: [4, null] };
  function watchDeaths(X, LAY, dt) { const seen = LAY.seen2; seen.clear();
    for (const m of X.mons) { if (!DEF[m.type] || m.boss) continue; seen.add(m); if (!LAY.alive.has(m)) LAY.alive.set(m, 1); }
    for (const m of LAY.alive.keys()) { const gone = !seen.has(m) || m.dead || m.hp <= 0; if (!gone) continue; LAY.alive.delete(m);
      if ((m.dead || m.hp <= 0) && m.falling == null && LAY.corpses.length < 40) { LAY.corpses.push({ type: m.type, x: m.x, y: m.y, r: m.r, color: m.color, face: m.face || 1, t: 0 }); ST.deaths++;
        const f = DIEFX[m.type] || [3, 'grey'], col = f[1] ? pal()[f[1]] : onFloor(m.type === 'huewisp' ? hslHex((((m.ph || 0) % 1) + 1) % 1, 0.9, 0.62) : (m.color || '#FFB347')); burst(m.x, m.y, m.r * 2.6, f[0], col, 0.6); } }
    for (let i = LAY.corpses.length - 1; i >= 0; i--) { const q = LAY.corpses[i]; q.t += dt; if (q.t >= CORPSE_T) LAY.corpses.splice(i, 1); } }
  function drawCorpses(c, X, LAY) { if (!LAY.corpses.length || !active()) return; const T = X.Tz(), zoom = (X.g && X.g.zoom) || 1, TS = T / zoom, SK = SKf(), k2 = zoom / SK, VW = X.W ? X.W() : 1e5, VH = X.H ? X.H() : 1e5;
    for (const q of LAY.corpses) { const D = DEF[q.type]; if (!D) continue; const Xs = X.sx(q.x), Ys = X.sy(q.y); if (Xs < -T * 3 || Xs > VW + T * 3 || Ys < -T * 3 || Ys > VH + T * 3) continue;
      const u = q.t / CORPSE_T, fi = Math.min(3, Math.floor(u / 0.62 * 4)), left = q.face < 0, nf = D.nf || 4, s = DunArt.monSprite(q.type, q.r * TS * SK, (Math.floor(fi * nf / 4) + 0.5) / nf, q.color, 'die', false);
      c.save(); c.globalAlpha = u < 0.75 ? 1 : 1 - (u - 0.75) / 0.25; c.translate(Xs, Ys); if (left) c.scale(-1, 1);   /* (death frames baked facing right only, mirrored: they last 0.6 s) */ c.drawImage(s.cv, -s.half * k2, -s.half * k2, s.half * 2 * k2, s.half * 2 * k2); c.restore(); ST.fx.corpses++; } }

  /* ======================= their attacks on the GPU (FGFX kinds 870..877, laid over) ======================= */
  const FGX = () => { try { const F = self.NIDHOGG_MOVES && self.NIDHOGG_MOVES.FGFX; return F && F.usable() ? F : null; } catch (e) { return null; } };
  const fxOn = () => win('__COL_FX') !== 0 && win('__DUN_GL') !== 0 && !!FGX();
  /* each land's colours for them: deep on the pale shore and the bright reefs (a tell must read on a pale floor), bright on the deep's indigo */
  const PAL = { greyshore: { beam: '#5C50B0', glass: '#1F7C92', grey: '#4C4C60', unseen: '#B02CD8', deep: 1 },
    prismreef: { beam: '#4A4AB8', glass: '#16708A', grey: '#4A5670', unseen: '#A42CD0', deep: 1 },
    huedeep: { beam: '#FFFFFF', glass: '#9FF0FF', grey: '#C8C8D8', unseen: '#E04CFF', deep: 0 } };
  const pal = () => PAL[bio()] || PAL.greyshore;
  /* a hue as it should read on this land's floor: deepened on the pale lands */
  const onFloor = col => { if (!pal().deep || !col) return col; try { const h = hueOf(col); if (h < 0) return col; return hslHex(h, 0.85, 0.48); } catch (e) { return col; } };
  const LAY = { g: null, ft: -1e9, live: false, zones: null, tells: [], bursts: [], dash: new Map(), ended: [], stains: new Set(), alive: new Map(), seen2: new Set(), corpses: [], seen: new WeakSet(), X: null };
  const DRAWN = () => !!LAY.g && LAY.live && Math.abs(LAY.ft - LAY.g.t) < 0.3;
  const burst = (x, y, R, mode, col, max) => { if (LAY.bursts.length < 48) LAY.bursts.push({ x, y, R, mode, col, t: 0, max: max || 0.5, sd: Math.random() * 40 }); };
  /* what each of their tells is (870 a circle, 871 a lane, 872 an arc) and how it looks: the maker, the shape, the zone's colour */
  function tellLook(by, z) { const p = pal();
    if (z.shape === 'line') { if (by === 'prismray') return z.len > 5 ? { mode: 0, col: p.beam } : { mode: 1, col: onFloor(z.color) };
      if (by === 'lensray') return z.color === '#FFFFFF' ? { mode: 2, col: p.beam } : { mode: 0, col: p.beam };
      if (by === 'shardback') return { mode: 4, col: p.glass }; if (by === 'bleachpet') return { mode: 3, col: p.grey }; if (by === 'refractpet') return { mode: 1, col: onFloor(z.color) };
      return { mode: 0, col: onFloor(z.color) || p.beam }; }
    if (z.shape === 'cone') return { mode: 0, col: p.unseen };
    if (by === 'bleachpet') return { mode: 1, col: p.grey }; if (by === 'chromapet') return { mode: z.color === UNSEEN2 ? 3 : 2, col: z.color === UNSEEN2 ? (p.deep ? '#1E9C88' : UNSEEN2) : p.unseen };
    return { mode: 0, col: onFloor(z.color) || '#FF5C7A' }; }
  function tagZone(z, t, by) { if (!z || LAY.seen.has(z)) return; LAY.seen.add(z);
    if (z.kind === 'warn' && z.own !== 'pet' && !z.drawn && (z.shape === 'line' || z.shape === 'cone' || !z.shape)) { const lk = tellLook(by, z); z.drawn = DRAWN; z.cmSd = Math.random() * 40; z.cmBy = by; z.cmMode = lk.mode; z.cmCol0 = lk.col; z.cmCol = TELL_RED; /* v621 FH: tells red, at 0.6 (12b); its own colour kept for the stain it leaves */ LAY.tells.push(z); } }
  /* a Refract mini's flung shard of glass, on the engine's own GPU pass */
  function paintShard(Q, X, Y, r, T, b) { ST.fx.shards++; const sd = (b.cmSd = b.cmSd || Math.random() * 40), a = Math.atan2(b.vy || 0, b.vx || 1), R = r * 2.8, ca = Math.cos(a), sa = Math.sin(a);
    Q.quad(876, X, Y, ca * R, sa * R, -sa * R * 0.6, ca * R * 0.6, b.cmCol || (b.cmCol = onFloor(b.color) || '#4FB8FF'), 1, 0, sd); return true; }
  function tagNew(t, m, X, E, ne, Z, nz) {
    if (E && E.length > ne && t === 'refractpet') for (let i = ne; i < E.length; i++) { const b = E[i]; if (!b || b.paint || b.mine || b.cmk) continue; b.cmk = 'shard'; b.paint = paintShard; }
    if (Z) { LAY.zones = Z; if (Z.length > nz) for (let i = nz; i < Z.length; i++) tagZone(Z[i], t, t); } }
  if (typeof DunAI !== 'undefined') { const { mon, boss } = DunAI;
    const wrapAI = (tab, t) => { const f0 = tab[t]; if (typeof f0 !== 'function' || f0.__colb) return;
      const w = function (m, A, X) { const E = X && X.eshots, Z = X && X.zones, ne = E ? E.length : 0, nz = Z ? Z.length : 0;
        const r = f0.apply(this, arguments);
        try { if (LAY.live) tagNew(t, m, X, E, ne, Z, nz); } catch (e) { /* (only the pictures) */ }
        return r; };
      w.__colb = 1; w.toString = () => String(f0); tab[t] = w; };
    for (const t of ['huewisp', 'prismray', 'lensray', 'shardback', 'chromawraith']) wrapAI(mon, t);
    for (const t of ['bleachpet', 'refractpet', 'chromapet']) wrapAI(boss, t); }
  /* the environment's ground pass (20zo3 COL_PROPS): my quads are laid by a hook it calls inside its pass (onGround); my own pass is the fallback */
  const CP = () => { try { return typeof COL_PROPS !== 'undefined' ? COL_PROPS : null; } catch (e) { return null; } };
  const ceLive = X => { try { const C = CP(); return !!(C && typeof C.live === 'function' && C.live(X)) && win('__COL_FOLD') !== 0; } catch (e) { return false; } };
  let HOOKED = false;
  function hookCE() { if (HOOKED) return; const C = CP(); if (!C || !Array.isArray(C.onGround)) return; HOOKED = true;
    C.onGround.push(function cmGround(Q, X) { try { const L = LAY.L; if (!L || !LAY.live || !active() || !fxOn() || win('__COL_FOLD') === 0) return 0; return L.fold(Q, X); } catch (e) { return 0; } });
    // (the corpses' pictures on the floor before that pass, so every tell lies over them)
    if (Array.isArray(C.beforeGround)) C.beforeGround.push(function cmCorpses(c, X) { try { const L = LAY.L; if (!L || !LAY.live || !LAY.g) return; drawCorpses(c, LAY.X, LAY); LAY.corpT = LAY.g.t; } catch (e) { /* */ } }); }
  /* the layer: its quads in the environment's pass (or one of its own, made only when something shows) */
  function fxLayer(X) {
    LAY.g = X.g; LAY.X = X; LAY.ft = -1e9; LAY.live = true; LAY.tells.length = 0; LAY.bursts.length = 0; LAY.dash.clear(); LAY.ended.length = 0; LAY.stains.clear(); LAY.zones = null; LAY.alive.clear(); LAY.corpses.length = 0; LAY.foldT = null;
    hookCE(); for (const t of TYPES) wrapType(t);
    const live = z => z.life > 0 && (!LAY.zones || LAY.zones.indexOf(z) >= 0);
    const API = {
      update(dt) { const on = fxOn(), t = X.g.t; try { trim(); } catch (e) { /* */ } hookCE();
        if (!LAY.zones && X.zones) LAY.zones = X.zones;
        // (a tell that ran out: its strike; remembered a moment, so the stain its strike leaves (made by the zone's own fn) wears its colour)
        for (let i = LAY.tells.length - 1; i >= 0; i--) { const z = LAY.tells[i]; if (live(z)) continue; LAY.tells.splice(i, 1);
          if (on && LAY.bursts.length < 48) LAY.bursts.push({ strike: 1, z, x: z.x, y: z.y, a: z.a || 0, len: z.len || 0, w: z.w || 0, r: z.r || 0, spread: z.spread || 0, shape: z.shape || 'circle', mode: z.cmMode, col: z.cmCol, t: 0, max: z.shape === 'line' ? 0.4 : 0.45, sd: z.cmSd || 0 });
          if (!z.shape) LAY.ended.push({ x: z.x, y: z.y, col: z.cmCol0 || z.cmCol, by: z.cmBy, t }); }
        for (let i = LAY.ended.length - 1; i >= 0; i--) if (t - LAY.ended[i].t > 0.4) LAY.ended.splice(i, 1);
        // (the slowing stains: a stall zone born where one of their circles struck takes its look)
        const Z = LAY.zones || X.zones; if (Z && LAY.ended.length) for (const z of Z) { if (z.kind !== 'stall' || z.drawn || LAY.seen.has(z)) continue; LAY.seen.add(z);
          const e = LAY.ended.find(q => Math.hypot(q.x - z.x, q.y - z.y) < 0.25); if (!e) continue; z.drawn = DRAWN; z.cmCol = e.col; z.cmGrey = e.by === 'bleachpet' ? 1 : 0; z.cmSd = Math.random() * 40; LAY.stains.add(z); }
        for (const z of LAY.stains) if (!(z.life > 0) || (Z && Z.indexOf(z) < 0)) LAY.stains.delete(z);
        for (let i = LAY.bursts.length - 1; i >= 0; i--) { const b = LAY.bursts[i]; b.t += dt; if (b.t >= b.max) LAY.bursts.splice(i, 1); }
        // (a charging shardback: where it set off, for its plume of glass sand; its end, a burst of glints)
        for (const m of X.mons) { if (m.type !== 'shardback') continue; const D = LAY.dash.get(m);
          if (!m.dead && m.chT > 0) { if (!D) LAY.dash.set(m, { x: m.x, y: m.y, t: 0 }); else { D.t = 0; D.ex = null; } }
          else if (D) { if (D.ex == null) { D.ex = m.x; D.ey = m.y; if (on) burst(m.x, m.y, 1.4, 1, pal().glass, 0.4); } D.t += dt; if (D.t > 0.3 || m.dead) LAY.dash.delete(m); } }
        try { watchDeaths(X, LAY, dt); } catch (e) { /* (only pictures) */ } },
      /* every quad of this layer laid through Q (anything with .quad(...)): the environment's ground pass, or a pass of its own */
      emit(Q) { const g = X.g, T = X.Tz(), p = pal(), me = X.me, VW = X.W ? X.W() : 1e5, VH = X.H ? X.H() : 1e5, vis = (x, y, R) => x + R > -40 && x - R < VW + 40 && y + R > -40 && y - R < VH + 40; let n = 0;
        const lane = (ax, ay, a, len, w, col, q0, sd, md, al) => { const dx = Math.cos(a), dy = Math.sin(a), L2 = len * T / 2, W2 = Math.max(0.4, w) * T * 0.62; Q.quad(871, ax + dx * L2, ay + dy * L2, dx * L2, dy * L2, -dy * W2, dx * W2, col, al || 1, q0, sd + 100 * (md || 0), len / Math.max(0.3, w)); n++; };
        const arc = (ax, ay, a, len, spread, col, q0, sd, al) => { const R = len * T, ca = Math.cos(a), sa = Math.sin(a); Q.quad(872, ax, ay, ca * R, sa * R, -sa * R, ca * R, col, al || 1, q0, sd, spread); n++; };
        const disc = (ax, ay, r, col, q0, sd, md, al) => { const R = r * T; Q.quad(870, ax, ay, R, 0, 0, R, col, al || 1, q0, sd, md || 0); n++; };
        // the slowing stains of paint (and Bleach's grey) under everything else
        for (const z of LAY.stains) { const Xs = X.sx(z.x), Ys = X.sy(z.y), R = z.r * T; if (!vis(Xs, Ys, R)) continue; const k = Math.min(1, z.life / 0.5, (z.max - z.life) / 0.25 + 0.2);
          Q.quad(873, Xs, Ys, R * 1.08, 0, 0, R * 1.08, z.cmCol || '#FF5C7A', 1, k, z.cmSd || 0, z.cmGrey || 0); n++; ST.fx.stains++; }
        // the tells: each on its zone's own circle, line or arc, filling to its own time
        for (const z of LAY.tells) { if (!live(z)) continue; const u = z.max ? clamp(1 - z.life / z.max, 0, 1) : 0.5, Xs = X.sx(z.x), Ys = X.sy(z.y); if (!vis(Xs, Ys, (z.len || z.r || 1) * T * 1.2)) continue; ST.fx.tells++;
          if (z.shape === 'line') lane(Xs, Ys, z.a, z.len, z.w, z.cmCol, u, z.cmSd, z.cmMode, TELL_K); else if (z.shape === 'cone') arc(Xs, Ys, z.a, z.len, z.spread, z.cmCol, u, z.cmSd, TELL_K); else disc(Xs, Ys, z.r, z.cmCol, u, z.cmSd, z.cmMode, TELL_K); }
        // a holding greyling's drain: beads of your colours running from you into its husk
        for (const m of X.mons) { if (m.type !== 'greyling' || m.dead || !(m.holdT > 0)) continue; const ax = X.sx(me.x), ay = X.sy(me.y) - T * 0.45, bx = X.sx(m.x), by = X.sy(m.y) - T * 0.35, hx = (bx - ax) / 2, hy = (by - ay) / 2, l = Math.hypot(hx, hy) || 1, w = T * 0.42;
          if (!vis(ax + hx, ay + hy, l + w)) continue; Q.quad(875, ax + hx, ay + hy, hx, hy, -hy / l * w, hx / l * w, '#FFFFFF', 1, Math.min(1, m.holdT * 3), m.x * 3.1 % 40, l / w); n++; ST.fx.tethers++; }
        // a charging shardback's plume of glittering glass sand
        for (const [m, D] of LAY.dash) { const ex = D.ex != null ? D.ex : m.x, ey = D.ex != null ? D.ey : m.y, s = D.ex != null ? Math.max(0, 1 - D.t / 0.3) : 1, dl = Math.hypot(ex - D.x, ey - D.y); if (dl < 0.3) continue;
          const ax = X.sx(D.x), ay = X.sy(D.y), bx = X.sx(ex), by = X.sy(ey), hx = (bx - ax) / 2, hy = (by - ay) / 2, l = Math.hypot(hx, hy) || 1, w = T * 0.7; if (!vis(ax + hx, ay + hy, l + w)) continue;
          Q.quad(877, ax + hx, ay + hy, hx, hy, -hy / l * w, hx / l * w, p.glass, 1, s, D.x * 7.3 % 40); n++; ST.fx.dashes++; }
        // the strikes and bursts: beams firing, splashes, slashes, the matter of the slain
        for (const b of LAY.bursts) { const k = Math.min(1, b.t / b.max), Xs = X.sx(b.x), Ys = X.sy(b.y); if (!vis(Xs, Ys, (b.len || b.r || b.R || 1) * T * 1.2)) continue;
          if (b.strike) { ST.fx.strikes++; if (b.shape === 'line') lane(Xs, Ys, b.a, b.len, b.w, b.col, 1 + k, b.sd, b.mode, TELL_K); else if (b.shape === 'cone') arc(Xs, Ys, b.a, b.len, b.spread, b.col, 1 + k, b.sd, TELL_K); else disc(Xs, Ys, b.r, b.col, 1 + k, b.sd, b.mode, TELL_K); }
          else { ST.fx.bursts++; const R = b.R * T; Q.quad(874, Xs, Ys - (b.mode === 2 ? T * 0.35 : 0), R, 0, 0, R * (b.mode === 2 ? 1 : 0.75), b.col, 1, k, b.sd, b.mode || 0); n++; } }
        ST.fx.quads += n; return n; },
      /* (from the environment's pass: COL_PROPS.onGround) every quad folded into it: no pass of this layer's own */
      fold(Q, X2) { const g = X.g; LAY.ft = g.t; LAY.foldT = g.t; let n = 0; try { n = this.emit(Q); } catch (e) { /* */ } ST.fx.folded++; return n; },
      drawGround(c) { const g = X.g; if (!active()) return;
        try { showModes(X); } catch (e) { /* */ } if (LAY.corpT !== g.t) try { drawCorpses(c, X, LAY); } catch (e) { /* */ }
        if (!fxOn()) return; if (LAY.foldT === g.t) return;   /* (already laid in the environment's pass this frame) */
        if (ceLive(X) && HOOKED && LAY.foldT != null && g.t - LAY.foldT < 0.2 && g.t >= LAY.foldT) { LAY.ft = g.t; return; }   /* (the environment's pass lays them, later in this frame: it has been) */
        LAY.ft = g.t;
        if (!LAY.stains.size && !LAY.tells.length && !LAY.bursts.length && !LAY.dash.size && !X.mons.some(m => m.type === 'greyling' && !m.dead && m.holdT > 0)) return;   /* (nothing to draw: no pass) */
        // (the fallback: the environment's pass not running here) one pass of its own
        const F = FGX(); if (!F) return; let Q = null; try { Q = F.begin(c, null); } catch (e) { Q = null; } if (!Q) return; const tq = nowMs();
        try { this.emit(Q); } catch (e) { /* (the pass still closes) */ } ST.fx.passes++;
        try { F.flush(c); } catch (e) { /* */ } ST.fx.ms += nowMs() - tq; } };
    LAY.L = API; return API;
  }
  const RF = () => { try { return typeof RIFT_BY_ID !== 'undefined' ? RIFT_BY_ID.colours : null; } catch (e) { return null; } };
  try { const Rf = RF(); if (Rf && !Rf.__colbES) { Rf.__colbES = 1; const es0 = Rf.everyStage;
    Rf.everyStage = function (X, self2, H) { const a = (typeof es0 === 'function' ? es0.apply(this, arguments) : null) || {}; let L = null; try { L = fxLayer(X); } catch (e) { L = null; } if (!L) return a;
      return Object.assign({}, a, { update(dt) { if (a.update) a.update(dt); L.update(dt); }, drawGround(c) { if (a.drawGround) a.drawGround(c); L.drawGround(c); }, drawOver(c) { if (a.drawOver) a.drawOver(c); } }); }; } } catch (e) { /* (no rift) */ }

  /* ======================= the mini bosses: giant evil Cocopets, themed for the Sea ======================= *
     (v469..v478's way, 20s7 / 20s6f / 20u6f / 20zb5 / 20zi5 / 20zt5): riftFight (20m) takes the mini's look from Rf.miniEvil instead of a
     random Rift-touched pet, and its stage arms it as the far gate's guardian (EVIL_MINI.arm, keep: its own moves (20zo), health and blows,
     its hit size), drawn, woken and felled by EVIL_MINI's layer on the GPU (PetGL, its poses baked: v471). */
  const MINI_LOOK = {
    bleachpet: { name: 'Bleach the Drained', short: 'Bleach', el: 'frost', seed: 9511, sub: 'A Rift-touched Cocopet drains the Grey Shore', hint: { fur: 'shaggy', horns: 'ram', tail: 'feather', armor: true },
      palette: { tint: '#C2C2CA', tintK: 0.9, pal: { sec: '#8A8A96', cheek: '#6E6E78' }, col: '#E2E2EA', glow: '#FFFFFF', core: '#FFFFFF' } },
    refractpet: { name: 'Refract the Splintered', short: 'Refract', el: 'crystal', seed: 9623, sub: 'A Rift-touched Cocopet splits the light of the Prism Reefs', hint: { fur: 'crystal', horns: 'crystal', wings: 'crystal', tail: 'crystal', armor: true },
      palette: { tint: '#8ED6EA', tintK: 0.78, pal: { sec: '#B07CFF', cheek: '#2A5A6A' }, col: '#C8EEF4', glow: '#4FB8FF', core: '#F2FFFF' } },
    chromapet: { name: 'Chroma the Unnamed', short: 'Chroma', el: 'dark', seed: 9757, sub: 'A Rift-touched Cocopet blooms in the Deep of the Fallen Colour', hint: { fur: 'curly', horns: 'devil', wings: 'bat', tail: 'spade', armor: true },
      palette: { tint: '#2A1E4A', tintK: 0.86, pal: { sec: UNSEEN, cheek: '#1A1430' }, col: UNSEEN, glow: UNSEEN2, core: STAR } } };
  const EMI = () => { try { return (typeof self !== 'undefined' && self.EVIL_MINI) || null; } catch (e) { return null; } };
  const SPECS = {};
  function miniSpec(id, B) { if (SPECS[id]) return SPECS[id]; const E = EMI(), L = MINI_LOOK[id]; if (!E || !E.specOf || !L) return null;
    return (SPECS[id] = E.specOf(Object.assign({}, L, { hp: (B && B.hp) || 1, dmg: (B && B.dmg) || 1, r: (B && B.r) || 1.4, spd: (B && B.spd) || 1.8 }))); }
  try { const Rf = RF(); if (Rf && !Rf.__colbMini) { Rf.__colbMini = 1;
    const me0 = Rf.miniEvil; Rf.miniEvil = id => { if (MINI_LOOK[id]) { try { const E = EMI(), d = miniSpec(id, BOSSES.find(b => b.id === id)); if (E && d) return E.evilOf(d); } catch (e) { /* (a random one) */ } } return me0 ? me0(id) : null; };
    for (const S of Rf.stages) { if (S.kind !== 'fight' || !MINI_LOOK[S.mini] || S.__colArm) continue; S.__colArm = 1; const ex0 = S.extra;
      S.extra = (X, self2, H) => { const xm = (ex0 ? ex0(X, self2, H) : null) || {};
        const E = EMI(); if (!E || !E.arm || !E.layer) return xm;
        const m = X.mons.find(q => q && q.boss && q.lesser && !q.dead && q.bk && q.bk.id === S.mini && !q.calMini), d = m && miniSpec(S.mini, m.bk); if (!m || !d) return xm;
        let gm = null; try { E.arm(X, m, Object.assign({}, d, { r: m.evK ? m.r / m.evK : m.r }), { keep: true, home: { x: m.x, y: m.y }, sub: d.sub || MINI_LOOK[S.mini].sub, wakeR: 9.5 }); m.bname = d.name; gm = E.layer(X); ST.mini++; } catch (e) { if (typeof console !== 'undefined') console.warn('COL_BROOD mini', e); return xm; }
        return Object.assign(xm, { update: (u0 => dt => { if (u0) u0(dt); gm.update(dt); })(xm.update), drawGround: (g0 => c => { if (g0) g0(c); gm.drawGround(c); })(xm.drawGround), drawOver: (o0 => c => { if (o0) o0(c); gm.drawOver(c); })(xm.drawOver) }); }; } } } catch (e) { /* (no rift) */ }

  /* ======================= warming on the loading screen, and letting go ======================= */
  const KEEP = new Set(TYPES);
  /* the summons a boss fight brings (their sizes and colours as they will be drawn) */
  const BOSS_BROOD = { grisaille: [['greyling']], xelvara: [['comethatch', '#FFB347'], ['comethatch', '#5FEFFF'], ['comethatch', '#F4F2FF']], chromatica: [['chromawraith'], ['huewisp'], ['prismray'], ['greyling']] };
  function preload(Pp) {
    try { CUR_BIO = Pp && Pp.F && Pp.F.biome || null; ACTT = -1e9; } catch (e) { CUR_BIO = null; }
    if (!DA) return []; for (const t of TYPES) wrapType(t);
    if (!active()) return [];
    ensureFaced();
    const want = new Map(), add = (t, rpx, col) => { if (!DEF[t] || !(rpx > 0) || typeof MON === 'undefined' || !MON[t]) return; const key = t + '|' + Math.max(4, Math.round(rpx)) + '|' + (col || MON[t].color); if (!want.has(key)) want.set(key, [t, rpx, col || MON[t].color]); };
    for (const m of (Pp.mons || []).concat(Pp.reserve || [])) if (m && !m.dead && !m.boss && !m.fiend && DEF[m.type]) add(m.type, m.r * Pp.T * Pp.k, m.color);
    const S = Pp.S, mp = t => (typeof Pp.monPx === 'function' ? Pp.monPx(t) : 0);
    if (S && S.kind !== 'boss') { for (const t of ['greyling', 'huewisp', 'prismray', 'shardback', 'chromawraith']) if (MON[t] && MON[t].bio && MON[t].bio.includes(Pp.F && Pp.F.biome)) add(t, mp(t));
      if (S.kind === 'trial') { const b = Pp.F && Pp.F.biome; if (b === 'greyshore') for (const c of [CC.R || '#FF5C7A', CC.Y || '#FFE37A', CC.B || '#4FB8FF']) add('greyling', mp('greyling'), c); if (b === 'prismreef') { add('lensray', mp('lensray')); add('huewisp', mp('huewisp')); add('shardback', mp('shardback')); } if (b === 'huedeep') { add('chromawraith', mp('chromawraith')); add('huewisp', mp('huewisp')); } } }
    const fid = Pp.F && Pp.F.fiend && Pp.F.fiend.id; if (fid && BOSS_BROOD[fid]) for (const [t, c] of BOSS_BROOD[fid]) add(t, mp(t), c);
    const jobs = [];
    jobs.push(() => { for (const t of new Set([...want.values()].map(w => w[0]))) DEF[t].G.on(); });
    for (const [t, rpx, col] of want.values()) { const D = DEF[t], nf = D.nf || 4; for (const md of D.modes) for (const lf of D.faced && md !== 'die' ? [false, true] : [false]) { const k = fewOf(D, md) || nf; jobs.push(() => { for (let f = 0; f < k; f++) DunArt.monSprite(t, rpx, (f * Math.floor(nf / k) + 0.5) / nf, col, lf ? md + '<' : md, false); }); } }
    // (the attacks' GPU kinds compiled with the rest: one quad of each, drawn off screen)
    jobs.push(() => { const F = FGX(); if (!F || typeof document === 'undefined') return; const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'); let Q = null; try { Q = F.begin(x, null); } catch (e) { Q = null; } if (!Q) return; for (let k = 870; k <= 877; k++) Q.quad(k, 32, 32, 20, 0, 0, 20, '#5C50B0', 0.6, 0.5, 1, 2); try { F.flush(x); } catch (e) { /* */ } });
    return jobs;
  }
  try { const Rf = RF(); if (Rf && !Rf.__colbPre) { Rf.__colbPre = 1; const p0 = Rf.preload; Rf.preload = function (Pp) { let a = null; if (typeof p0 === 'function') { try { a = p0.apply(this, arguments); } catch (e) { a = null; } } let b = []; try { b = preload(Pp); } catch (e) { b = []; } return (Array.isArray(a) ? a : []).concat(b); }; } } catch (e) { /* (no rift) */ }
  /* (pictures held: each canvas counted once, though a still pose's frames share it) */
  function mem() { const MC = DA && DunArt.monCache, by = {}, seen = new Set(); let px = 0, n = 0; if (MC) for (const [k, s] of MC) { const t = k.slice(0, k.indexOf('|')); if (!KEEP.has(t) || !s || !s.cv || seen.has(s.cv)) continue; seen.add(s.cv); const p = s.cv.width * s.cv.height; px += p; n++; by[t] = (by[t] || 0) + p; }
    const MB = {}; for (const t in by) MB[t] = +(by[t] * 4 / 1048576).toFixed(2); return { n, px, MB: +(px * 4 / 1048576).toFixed(2), by: MB }; }
  /* (a cap on the pictures held, as the other broods': past it the least recently used of ours are let go (rendered again when next drawn,
     within the budget). Checked once a second) */
  const CAP_PX = () => (lowFx() ? 2.4e6 : 5.2e6);   /* (~20 MB, ~9 MB under Fewer effects: a DPR-3 phone's full set of a land's five kinds at their usual size, hit flashes and death frames included, is ~18 MB) */
  let TRIM_T = -1e9, TRIMMED = 0;
  function trim() { const t = nowMs(); if (t - TRIM_T < 1000) return; TRIM_T = t; const MC = DA && DunArt.monCache; if (!MC) return; let px = 0; const mine = [], seen = new Set();
    for (const [k, s] of MC) { const ty = k.slice(0, k.indexOf('|')); if (!KEEP.has(ty) || !s || !s.cv) continue; if (!seen.has(s.cv)) { seen.add(s.cv); px += s.cv.width * s.cv.height; } mine.push(k); }
    const cap = CAP_PX(); if (px <= cap) return; for (const k of mine) { if (px <= cap * 0.75) break; const s = MC.get(k); MC.delete(k); let shared = false; for (const s2 of MC.values()) if (s2 && s && s2.cv === s.cv) { shared = true; break; } if (s && s.cv && !shared) { px -= s.cv.width * s.cv.height; s.cv.width = 1; s.cv.height = 1; } TRIMMED++; } }
  function gpuBuffers() { let n = 0; for (const G of MODELS) if (G.MESH) for (const k in G.MESH) if (G.MESH[k] && G.MESH[k].gl) n++; return n; }
  let REL_N = 0;
  function release() { const MC = DA && DunArt.monCache; if (MC) for (const k of [...MC.keys()]) { const t = k.slice(0, k.indexOf('|')); if (!KEEP.has(t)) continue; const s = MC.get(k); MC.delete(k); if (s && s.cv && s.cv.width > 1) { s.cv.width = 1; s.cv.height = 1; } }
    for (const G of MODELS) if (G.MESH && typeof GLM !== 'undefined' && GLM.free) for (const k in G.MESH) if (G.MESH[k]) GLM.free(G.MESH[k]);
    PROV.length = 0; if (PRAF && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(PRAF); PRAF = 0; CUR_BIO = null; ACT = null; ACTT = -1e9; REL_N++;
    LAY.g = null; LAY.X = null; LAY.live = false; LAY.L = null; LAY.foldT = null; LAY.tells.length = 0; LAY.bursts.length = 0; LAY.dash.clear(); LAY.ended.length = 0; LAY.stains.clear(); LAY.zones = null; LAY.alive.clear(); LAY.corpses.length = 0; }
  try { if (typeof BEL !== 'undefined' && BEL && Array.isArray(BEL.onRelease)) BEL.onRelease.push(release); } catch (e) { /* (no rift hook) */ }
  try { const GD = typeof GAMES !== 'undefined' && GAMES.dungeon; if (GD && GD.create && !GD.__colbRel) { const c0 = GD.create; GD.__colbRel = 1; GD.create = function () { const api = c0.apply(this, arguments); if (api && typeof api.destroy === 'function') { const d0 = api.destroy; api.destroy = function () { try { release(); } catch (e) { /* (nothing held) */ } return d0.apply(this, arguments); }; } return api; }; } } catch (e) { /* (no dungeon) */ }
  return { DEF, MINI_LOOK, miniSpec, TYPES, LIGHT, PAL, bake, preload, release, mem, active, fxOn, hueOf, tellLook, get why() { let ok = null; try { ok = typeof GLM !== 'undefined' && GLM.ok(); } catch (e) { ok = false; } return { nogl: NOGL, fails: FAILS, glmOk: ok, glm: typeof GLM !== 'undefined' ? GLM.stats : null, bio: bio(), hooked: HOOKED }; }, get gpuBuffers() { return gpuBuffers(); },
    get stats() { return Object.assign({ prov: PROV.length, models: MODELS.map(G => ({ name: G.name, tris: G.tris, meshMs: +G.meshMs.toFixed(1), passMs: +G.ms.toFixed(2), n: G.n })), released: REL_N, trimmed: TRIMMED, bio: bio(), tells: LAY.tells.length, stains: LAY.stains.size, bursts: LAY.bursts.length, dashes: LAY.dash.size, corpses: LAY.corpses.length, hooked: HOOKED, wrapped: Object.keys(ORIG) }, ST); },
    get bio() { return bio(); }, set bio(v) { CUR_BIO = v; ACTT = -1e9; }, env: () => ({ DunArt: DA, MON: typeof MON !== 'undefined' ? MON : null, BIOMES: typeof BIOMES !== 'undefined' ? BIOMES : null }) };
})();
if (typeof window !== 'undefined') window.COL_BROOD = COL_BROOD;
