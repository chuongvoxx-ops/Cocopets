/* ---------- (R13 CT3) CTHULHU's abyssal energy, his death rays and the weight of his blows (docs/RIFT13-BRIEF-3.md sections 4, 6, 7) ----------
   Called by the fight (20zzmc: R13_CTHU), which owns the clock, the hits and the schedule; this file owns the geometry, the route
   checks and the pictures, all on pooled records (nothing is allocated per frame once a wave or a ray is drawn up).
   THE ROUTE (routeSim): a time-stepped check on a fine grid of the platform (0.5 tiles): from the pet's place, after a reaction time,
     the set of points the pet can be at, step by step (dt = one diagonal grid step at a conservative 3 tiles a second), each step
     keeping only the points that every hazard leaves clear for the WHOLE step (an orb's swept capsule, a beam's sweep sampled through
     the step, an attack's impact window), a move allowed only between neighbours both clear for the step. A wave or a ray (or any
     mix with the six core mechanics) is cast only if a point survives every step; the path is kept for the tests to walk.
   ABYSSAL ENERGY (orbWave): four patterns, drawn up with random direction, spacing, speed and rhythm inside fair limits (FAIR):
     'spiral' rotating arms from one source; 'fan' staggered fans aimed near the pet; 'ring' expanding rings each with a gap that
     walks round; 'cross' walls of orbs from two opposite rim points crossing in the middle, each with a gap. The source is his chest
     (the platform's north) or a vortex he opens on the platform away from the pet. A telegraph shows each pattern's firing direction
     before the first orb leaves (the arms and their turn, the fan's lines, the rings' gaps, the walls' lanes and gaps).
   DEATH RAYS (laserGen): 'sweep' two or three beams from his eyes sweeping in from outside the platform toward a safe wedge;
     'volley' crossing volleys of parallel beams (each volley live half a second, the next traced while the last fires); 'grid' a
     rotating grid of beams round the centre, each beam with a gap sliding along it. Stages: gather (energy at the sources), trace
     (the paths drawn thin), fire (brilliant beams; damage only now, only where a beam is live), fade. While firing they scorch the
     floor (fading decals), blast debris into the air and shatter the drowned obelisks round the rim (the designated scenery: never
     the platform).
   THE WEIGHT OF BLOWS (pools): debris (chunks thrown up, falling back), ground decals (gouges, craters, scorch, wet sheen), shockwaves
     travelling over the floor, motes gathering. lowFx thins only these; never an orb, a beam, a trace or a telegraph.
   (R13 CTG) THE GPU PICTURE: when the shared painter is usable (NIDHOGG_MOVES.FGFX, 20k6h: the game's strong attacks' painter) every effect
     here is drawn there from Cthulhu's own kinds (1240..1259, the CT-FX block): volumetric death rays, scanning traces, swirling cores
     of gathering energy, impact flares, scorch as glowing cracks cooling to embers, orbs with a dark heart, an inner swirl and trailing
     wisps, soft light paths for the firing lanes, shockwaves (energy, water, dust), bursts and splashes, lit stone chips with ember
     trails, dust, water walls with foam. The caller opens one pass under the actors and one over them (FGFX.begin / flush) and hands
     its painter (Q) to drawGround / drawAir; without one (a software rasteriser, no WebGL, window.__R13_CTHU_FXGL = 0) the 2D pictures
     below are drawn as before. Geometry, timing and hits never depend on which picture is drawn. */
const R13_CTHU_FX = (() => {
  const TAU = Math.PI * 2, PI = Math.PI;
  const cl = (u, a, b) => (u < (a == null ? 0 : a) ? (a == null ? 0 : a) : u > (b == null ? 1 : b) ? (b == null ? 1 : b) : u), lerp = (a, b, u) => a + (b - a) * u;
  const sstep = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); }, eout = u => 1 - Math.pow(1 - cl(u), 3);
  const lowFx = () => !!(typeof st !== 'undefined' && st && st.lowFx);
  const still = () => typeof reduceMotion !== 'undefined' && !!reduceMotion;
  const hexA = (h, a) => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${cl(a)})`; };
  const rr = (R, a, b) => a + (b - a) * R();
  const pick = (R, arr) => arr[Math.floor(R() * arr.length) % arr.length];
  const ZK = 0.695;

  /* the fair limits of a wave (tiles, seconds): every draw stays inside them (the tests read FAIR and each wave's params) */
  const FAIR = { speed: [3.4, 6.2], gap: 0.1, tele: [0.7, 1.0], orbR: 0.34, maxOrbs: 120, laserW: [0.7, 1.1], gather: [0.7, 1.0], trace: [0.55, 0.9], omega: 0.22, sweepW: 0.75 };

  /* ================= sprites (painted once; drawImage per frame) ================= */
  const SPR = {};
  function sprite(key, n, paint) { let s = SPR[key]; if (s) return s; if (typeof document === 'undefined') return null; s = document.createElement('canvas'); s.width = s.height = n; paint(s.getContext('2d'), n); return (SPR[key] = s); }
  const glowSpr = col => sprite('g' + col, 64, (g, n) => { const r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); r.addColorStop(0, hexA(col, 1)); r.addColorStop(0.25, hexA(col, 0.55)); r.addColorStop(0.6, hexA(col, 0.14)); r.addColorStop(1, hexA(col, 0)); g.fillStyle = r; g.fillRect(0, 0, n, n); });
  // an abyssal orb: a dark violet-black heart in a ring of teal fire (solid, laid over), its halo (added)
  const orbCore = () => sprite('orbC', 64, (g, n) => { const h = n / 2, r = g.createRadialGradient(h, h, 0, h, h, h); r.addColorStop(0, '#05010C'); r.addColorStop(0.38, '#1A0638'); r.addColorStop(0.58, '#5B2BB8'); r.addColorStop(0.74, '#7FF6E6'); r.addColorStop(0.86, 'rgba(160,255,240,.85)'); r.addColorStop(1, 'rgba(120,255,230,0)'); g.fillStyle = r; g.beginPath(); g.arc(h, h, h, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(230,255,252,.9)'; g.lineWidth = n * 0.03; g.beginPath(); g.arc(h, h, n * 0.36, -2.4, -0.9); g.stroke(); });
  function glow(c, x, y, r, col, a, sy) { if (!(a > 0.004) || !(r > 0.5)) return; const s = glowSpr(col); if (!s) return; const ry = r * (sy == null ? 1 : sy); c.globalAlpha = cl(a); c.drawImage(s, x - r, y - ry, r * 2, ry * 2); }

  /* ================= (R13 CTG) the GPU painter: Cthulhu's kinds in the shared FGFX shader (20k6h, CT-FX 1240..1259) ================= */
  const K = { BEAM: 1240, TRACE: 1241, GATHER: 1242, FLARE: 1243, SCORCH: 1244, ORB: 1245, WISP: 1246, PATH: 1247, SHOCK: 1248, SLASH: 1249, HEART: 1250, CREST: 1251, BURST: 1252, MARK: 1253, CHIP: 1255, WATER: 1256, PUFF: 1257, CHAR: 1258 };
  /* the painter when it is usable (window.__R13_CTHU_FXGL = 0 keeps the 2D pictures) */
  function gfx() { try { if (typeof window !== 'undefined' && window.__R13_CTHU_FXGL === 0) return null; const N = typeof self !== 'undefined' ? self.NIDHOGG_MOVES : null, F = N && N.FGFX; return F && F.usable() ? F : null; } catch (e) { return null; } }
  /* a strip from (ax, ay) to (bx, by) (screen px), half width hw px: the quad runs one half width past each end (the kinds feather inside it) */
  function strip(Q, k, ax, ay, bx, by, hw, col, a, q0, q1) { const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy); if (L < 0.5 || !(hw > 0.3) || !(a > 0.004)) return; const ux = dx / L, uy = dy / L, hl = L / 2 + hw; Q.quad(k, (ax + bx) / 2, (ay + by) / 2, ux * hl, uy * hl, -uy * hw, ux * hw, col, a, q0, q1, hl / hw); }
  function disc(Q, k, x, y, r, col, a, q0, q1, q2, sy) { if (r > 0.5 && a > 0.004) Q.quad(k, x, y, r, 0, 0, r * (sy || 1), col, a, q0, q1, q2); }
  /* the painters (screen px): each one picture, from the same numbers as its 2D twin */
  const GP = {
    K, strip, disc,
    // a death ray of full width w (its live edge); pw its power 0..1 (switching on, fading)
    beam(Q, ax, ay, bx, by, w, col, pw, sd, a) { strip(Q, K.BEAM, ax, ay, bx, by, w * 0.5 * 2.4, col || '#C060FF', a == null ? 1 : a, cl(pw), sd || 0); },
    // a traced path of the beam's width w, drawn out to share pr (0..1)
    trace(Q, ax, ay, bx, by, w, col, a, pr, sd) { strip(Q, K.TRACE, ax, ay, bx, by, Math.max(3, w * 0.5 * 1.6), col, Math.min(1, a * 1.6), pr == null ? 1 : pr, sd || 0); },   // (bold: a warning must read on a phone)
    gather(Q, x, y, r, col, a, ch, sd, spin, sy) { disc(Q, K.GATHER, x, y, r, col, a, cl(ch), sd || 0, spin || 1, sy); },
    flare(Q, x, y, r, col, a, pw, sd, sy) { disc(Q, K.FLARE, x, y, r, col, a, pw == null ? 1 : pw, sd || 0, 0, sy); },
    // a shockwave of radius r (px), front thickness th (px); mode 0 energy, 1 water, 2 dust; an arc of half angle hw about rot (0: whole)
    shock(Q, x, y, r, col, a, th, sd, mode, rot, hw) { if (!(r > 1)) return; const R = r / 0.8, q2 = (mode || 0) + 4 * (hw > 0 && hw < PI - 0.01 ? Math.round(hw * 100) : 0), c = Math.cos(rot || 0), s = Math.sin(rot || 0); if (a > 0.004) Q.quad(K.SHOCK, x, y, c * R, s * R, -s * R, c * R, col, a, Math.max(0.02, th / r), sd || 0, q2); },
    burst(Q, x, y, r, col, a, pg, sd, mode, sy) { disc(Q, K.BURST, x, y, r, col, a, cl(pg), sd || 0, mode || 0, sy); },
    mark(Q, x, y, r, col, a, ht, sd, mode, sy) { disc(Q, K.MARK, x, y, r, col, a, cl(ht), sd || 0, mode || 0, sy); },
    // an abyssal orb of radius r: its dark heart (solid), its light (rim, swirl, glint, halo)
    orb(Q, x, y, r, col, a, sd, spin) { disc(Q, K.HEART, x, y, r * 1.1, col, a, 0, sd || 0, spin || 1); disc(Q, K.ORB, x, y, r * 2.2, col, a, 0, sd || 0, spin || 1); },
    wisp(Q, hx, hy, tx, ty, r, col, a, sd) { strip(Q, K.WISP, hx, hy, tx, ty, r, col, a, 0, sd || 0); },
    path(Q, ax, ay, bx, by, hw, col, a, sd) { strip(Q, K.PATH, ax, ay, bx, by, hw, col, a, 0, sd || 0); },
    // a slash's light trail from its tail (tx, ty) to its head (hx, hy)
    slash(Q, tx, ty, hx, hy, hw, col, a, head, sd) { strip(Q, K.SLASH, tx, ty, hx, hy, hw, col, a, head == null ? 1 : head, sd || 0); },
    // a water wall's piece along (ax, ay) -> (bx, by) whose front lies to the right of that direction (screen), half thickness hw
    water(Q, ax, ay, bx, by, hw, a, sd, col) { strip(Q, K.WATER, ax, ay, bx, by, hw, '#FFFFFF', a, 0, sd || 0); strip(Q, K.CREST, ax, ay, bx, by, hw, col || '#8FF0E4', a, 0, sd || 0); },
    // a water wall's standing face along its front line (ax, ay) -> (bx, by), h px high (straight up the screen): its body and breaking crest
    waterFace(Q, ax, ay, bx, by, h, a, sd, col) { const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy); if (L < 0.5 || !(h > 1) || !(a > 0.004)) return; const ux = dx / L, uy = dy / L, hw = h / 2, hl = L / 2 + hw, cx = (ax + bx) / 2, cy = (ay + by) / 2 - hw;
      Q.quad(K.WATER, cx, cy, ux * hl, uy * hl, 0, -hw, '#FFFFFF', a, 0, sd || 0, hl / hw); Q.quad(K.CREST, cx, cy, ux * hl, uy * hl, 0, -hw, col || '#8FF0E4', a, 0, sd || 0, hl / hw); },
    chip(Q, x, y, s, rot, col, a, sd, heat) { if (s > 0.4 && a > 0.004) Q.rq(K.CHIP, x, y, s, s * 0.82, rot, col, a, sd || 0, heat || 0, rot); },
    puff(Q, x, y, r, col, a, age, sd, sy) { disc(Q, K.PUFF, x, y, r, col, a, cl(age), sd || 0, 0, sy); },
    char(Q, x, y, r, a, sd, sy) { disc(Q, K.CHAR, x, y, r, '#000000', a, 0, sd || 0, 0, sy); },
    charStrip(Q, ax, ay, bx, by, hw, a, sd, col) { strip(Q, K.CHAR, ax, ay, bx, by, hw, col || '#000000', a, 0, sd || 0); },
    scorch(Q, ax, ay, bx, by, hw, col, a, ht, sd) { strip(Q, K.SCORCH, ax, ay, bx, by, hw, col, a, cl(ht), sd || 0); } };
  const lum = h => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return ((n >> 16 & 255) * 0.3 + (n >> 8 & 255) * 0.55 + (n & 255) * 0.15) / 255; };

  /* ================= pools: debris, decals, shockwaves, motes ================= */
  const mk = (n, f) => { const a = []; for (let i = 0; i < n; i++) a.push(f()); return a; };
  const DEB = mk(220, () => ({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, life: 1, s: 0.2, col: '#2A3A33', rot: 0, vr: 0, glow: 0 }));
  const DEC = mk(72, () => ({ on: false, kind: 'scorch', x0: 0, y0: 0, x1: 0, y1: 0, w: 1, r: 1, t: 0, life: 4, col: '#000', a0: 0, a1: 0, seed: 0 }));
  const SHK = mk(28, () => ({ on: false, x: 0, y: 0, r0: 0, r1: 1, t: 0, life: 0.6, col: '#FFF', w: 0.3, a: 0, a1: TAU, st: 'e', sd: 0 }));
  const MOT = mk(90, () => ({ on: false, x: 0, y: 0, tx: 0, ty: 0, z: 0, t: 0, life: 1, col: '#FFF', s: 0.15 }));
  const CAP = () => (lowFx() ? { deb: 50, dec: 20, shk: 12, mot: 24, k: 0.3 } : { deb: 220, dec: 72, shk: 28, mot: 90, k: 1 });
  let seq = 0;
  function take(P, cap) { let best = null, bt = -1; for (let i = 0; i < cap; i++) { const o = P[i]; if (!o.on) return o; const age = o.t / o.life; if (age > bt) { bt = age; best = o; } } return best; }
  const STAT = { debris: 0, decals: 0, shocks: 0, motes: 0 };
  /* chunks thrown up from (x, y): n of them (lowFx: fewer), speed sp, upward vz, colour; o.dir an angle to throw toward (spread o.sp) */
  function debris(x, y, n, o) { o = o || {}; const C = CAP(); n = Math.max(1, Math.round(n * C.k)); if (still()) n = Math.max(1, Math.round(n * 0.5));
    for (let i = 0; i < n; i++) { const d = take(DEB, C.deb); if (!d) break; const a = o.dir != null ? o.dir + (Math.random() - 0.5) * (o.spread || 1.2) : Math.random() * TAU, sp = (o.sp || 3) * (0.4 + Math.random() * 0.8);
      Object.assign(d, { on: true, light: null, x: x + (Math.random() - 0.5) * (o.jit || 0.3), y: y + (Math.random() - 0.5) * (o.jit || 0.3), z: o.z || 0.05, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: (o.vz || 5) * (0.6 + Math.random() * 0.7), t: 0, life: o.life || 1.4, s: (o.s || 0.16) * (0.6 + Math.random() * 0.8), col: o.col || pick(Math.random, ['#2A3A33', '#33463E', '#1B2823', '#4A5A50']), rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 14, glow: o.glow || 0 }); STAT.debris++; } }
  /* a mark on the floor fading over life: 'scorch' (a burnt line x0,y0 -> x1,y1 of width w), 'gouge' (three claw furrows), 'crater' (r),
     'wet' (a sheen, r), 'crack' (r: a star of cracks), 'glyph' (r: a ring of light) */
  function decal(o) { const C = CAP(); const d = take(DEC, C.dec); if (!d) return null; Object.assign(d, { on: true, kind: 'scorch', x0: 0, y0: 0, x1: 0, y1: 0, w: 1, r: 1, t: 0, life: 4, col: '#000000', a0: 0, a1: TAU, seed: ++seq }, o); STAT.decals++; return d; }
  /* a shockwave over the floor from r0 to r1 (an arc a..a1, all round by default) */
  function shock(o) { const C = CAP(); const d = take(SHK, C.shk); if (!d) return null; Object.assign(d, { on: true, x: 0, y: 0, r0: 0.2, r1: 3, t: 0, life: 0.55, col: '#E8FFF8', w: 0.35, a: 0, a1: TAU, st: 'e', sd: (++seq % 97) * 1.37 }, o); STAT.shocks++; return d; }   // (st: 'e' energy, 'w' water, 'd' dust: its GPU picture)
  /* motes drawn in toward (tx, ty) from round it (anticipation: energy gathering) */
  function gather(tx, ty, n, R, col, life, z) { const C = CAP(); n = Math.max(1, Math.round(n * (lowFx() ? 0.4 : 1)));
    for (let i = 0; i < n; i++) { const d = take(MOT, C.mot); if (!d) break; const a = Math.random() * TAU, r = R * (0.5 + Math.random() * 0.6); Object.assign(d, { on: true, x: tx + Math.cos(a) * r, y: ty + Math.sin(a) * r, tx, ty, z: z || 0, t: 0, life: (life || 0.6) * (0.7 + Math.random() * 0.5), col: col || '#7FF6E6', s: 0.12 + Math.random() * 0.1 }); STAT.motes++; } }
  function tick(dt) { if (!(dt > 0)) return;
    for (const d of DEB) { if (!d.on) continue; d.t += dt; d.vz -= 16 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.rot += d.vr * dt; if (d.z <= 0) { d.z = 0; if (d.vz < -2) { d.vz *= -0.3; d.vx *= 0.55; d.vy *= 0.55; } else { d.vz = 0; d.vx *= 0.8; d.vy *= 0.8; d.vr *= 0.8; } } if (d.t >= d.life) d.on = false; }
    for (const P of [DEC, SHK, MOT]) for (const d of P) { if (!d.on) continue; d.t += dt; if (d.t >= d.life) d.on = false; } }
  function reset() { for (const P of [DEB, DEC, SHK, MOT]) for (const d of P) d.on = false; for (const k in STAT) STAT[k] = 0; }
  const counts = () => ({ debris: DEB.filter(d => d.on).length, decals: DEC.filter(d => d.on).length, shocks: SHK.filter(d => d.on).length, motes: MOT.filter(d => d.on).length });

  /* the floor's marks (under everything): decals, then shockwaves */
  function drawGround(c, X, Q) { const T = X.Tz(), lf = lowFx(); if (Q) drawGroundG(Q, X, T, lf);
    for (const d of DEC) { if (!d.on) continue; const u = d.t / d.life, a = (1 - sstep(0.45, 1, u)) * (d.kind === 'wet' ? 0.5 : 1); if (a < 0.01) continue; if (Q && d.kind !== 'sector') continue; c.save();
      if (d.kind === 'scorch') { const x0 = X.sx(d.x0), y0 = X.sy(d.y0), x1 = X.sx(d.x1), y1 = X.sy(d.y1), w = d.w * T; c.lineCap = 'round';
        c.strokeStyle = `rgba(6,8,10,${0.55 * a})`; c.lineWidth = w * 1.1; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
        const hot = 1 - sstep(0, 0.35, u); if (hot > 0.02) { c.globalCompositeOperation = 'lighter'; c.strokeStyle = hexA(d.col || '#FF7A3D', 0.5 * hot); c.lineWidth = Math.max(1, w * 0.28); c.stroke(); } }
      else if (d.kind === 'gouge') { const dx = d.x1 - d.x0, dy = d.y1 - d.y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L; c.lineCap = 'round';
        for (const k of [-0.28, 0, 0.28]) { const ox = nx * k * d.w, oy = ny * k * d.w; c.strokeStyle = `rgba(4,8,8,${0.6 * a})`; c.lineWidth = Math.max(1.5, T * 0.22); c.beginPath(); c.moveTo(X.sx(d.x0 + ox), X.sy(d.y0 + oy)); c.lineTo(X.sx(d.x1 + ox), X.sy(d.y1 + oy)); c.stroke();
          const hot = 1 - sstep(0, 0.4, u); if (hot > 0.02) { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = hexA(d.col || '#9AFFEA', 0.55 * hot); c.lineWidth = Math.max(1, T * 0.07); c.stroke(); c.restore(); } } }
      else if (d.kind === 'crater' || d.kind === 'crack') { const x = X.sx(d.x0), y = X.sy(d.y0), r = d.r * T; if (d.kind === 'crater') { c.fillStyle = `rgba(4,8,8,${0.42 * a})`; c.beginPath(); c.ellipse(x, y, r * 0.8, r * 0.8, 0, 0, TAU); c.fill(); }
        c.strokeStyle = `rgba(2,6,6,${0.7 * a})`; c.lineWidth = Math.max(1, T * 0.06); const n = lf ? 5 : 8; for (let i = 0; i < n; i++) { const an = (i + (d.seed % 7) * 0.13) / n * TAU, L1 = r * (0.7 + 0.5 * ((d.seed * (i + 3)) % 5) / 5); c.beginPath(); c.moveTo(x + Math.cos(an) * r * 0.2, y + Math.sin(an) * r * 0.2); c.lineTo(x + Math.cos(an + 0.15) * L1 * 0.6, y + Math.sin(an + 0.15) * L1 * 0.6); c.lineTo(x + Math.cos(an) * L1, y + Math.sin(an) * L1); c.stroke(); }
        const hot = 1 - sstep(0, 0.4, u); if (hot > 0.02) { c.globalCompositeOperation = 'lighter'; c.strokeStyle = hexA(d.col || '#9AFFEA', 0.4 * hot); c.lineWidth = Math.max(1, T * 0.05); c.beginPath(); c.arc(x, y, r * 0.85, 0, TAU); c.stroke(); } }
      else if (d.kind === 'wet') { const x = X.sx(d.x0), y = X.sy(d.y0), r = d.r * T, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(150,240,235,${0.25 * a})`); g.addColorStop(1, 'rgba(150,240,235,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
      else if (d.kind === 'glyph') { const x = X.sx(d.x0), y = X.sy(d.y0), r = d.r * T; c.globalCompositeOperation = 'lighter'; c.strokeStyle = hexA(d.col || '#C06AFF', 0.5 * a); c.lineWidth = Math.max(1, T * 0.08); c.setLineDash([T * 0.4, T * 0.25]); c.beginPath(); c.arc(x, y, r, d.a0, d.a1); c.stroke(); c.setLineDash([]); }
      else if (d.kind === 'sector') { const x = X.sx(d.x0), y = X.sy(d.y0); c.fillStyle = `rgba(4,8,8,${0.35 * a})`; c.beginPath(); c.arc(x, y, d.r * T, d.a0, d.a1); if (d.w > 0) c.arc(x, y, d.w * T, d.a1, d.a0, true); else c.lineTo(x, y); c.closePath(); c.fill();
        const hot = 1 - sstep(0, 0.35, u); if (hot > 0.02) { c.globalCompositeOperation = 'lighter'; c.strokeStyle = hexA(d.col || '#9AFFEA', 0.45 * hot); c.lineWidth = Math.max(1, T * 0.06); c.stroke(); } }
      c.restore(); }
    if (!Q) for (const d of SHK) { if (!d.on) continue; const u = d.t / d.life, r = lerp(d.r0, d.r1, eout(u)) * T, a = 1 - sstep(0.3, 1, u); if (r < 1 || a < 0.01) continue; const x = X.sx(d.x), y = X.sy(d.y);
      c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = hexA(d.col, 0.65 * a); c.lineWidth = Math.max(1.5, d.w * T * (1 - 0.6 * u)); c.beginPath(); c.arc(x, y, r, d.a, d.a1); c.stroke();
      if (!lf) { c.strokeStyle = hexA(d.col, 0.25 * a); c.lineWidth = Math.max(1, d.w * T * 2.2 * (1 - 0.5 * u)); c.beginPath(); c.arc(x, y, Math.max(1, r - d.w * T), d.a, d.a1); c.stroke(); } c.restore(); } }
  /* in the air: debris (a shadow on the floor, the chunk at its height), motes */
  function drawAir(c, X, Q) { const T = X.Tz(); if (Q) return drawAirG(Q, X, T); c.save();
    for (const d of DEB) { if (!d.on) continue; const a = 1 - sstep(0.75, 1, d.t / d.life), x = X.sx(d.x), y = X.sy(d.y), s = d.s * T;
      if (d.z > 0.05) { c.globalAlpha = 0.3 * a; c.fillStyle = '#000'; c.beginPath(); c.ellipse(x, y, s * 0.7, s * 0.3, 0, 0, TAU); c.fill(); }
      c.globalAlpha = a; c.fillStyle = d.col; c.save(); c.translate(x, y - d.z * ZK * T); c.rotate(d.rot); c.beginPath(); c.moveTo(-s, -s * 0.4); c.lineTo(-s * 0.2, -s * 0.8); c.lineTo(s * 0.9, -s * 0.3); c.lineTo(s * 0.5, s * 0.6); c.lineTo(-s * 0.6, s * 0.5); c.closePath(); c.fill(); c.restore();
      if (d.glow > 0) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, x, y - d.z * ZK * T, s * 2.2, '#FF9A4A', d.glow * a * (1 - d.t / d.life)); c.restore(); } }
    c.globalCompositeOperation = 'lighter';
    for (const d of MOT) { if (!d.on) continue; const u = d.t / d.life, e = eout(u), x = X.sx(lerp(d.x, d.tx, e)), y = X.sy(lerp(d.y, d.ty, e)) - d.z * ZK * T; glow(c, x, y, d.s * T * 2.2, d.col, 0.8 * Math.sin(PI * cl(u))); }
    c.restore(); }

  /* (R13 CTG) the floor's marks on the GPU: a scorch is a charred streak with cracks glowing white-hot, cooling through orange to embers;
     claw furrows the same, thin; a crater its charred pit and cracks lit; a wet sheen; a ring of runes; each shockwave its own front
     (energy, water's foam and droplets, dust) */
  function drawGroundG(Q, X, T, lf) {
    for (const d of DEC) { if (!d.on || d.kind === 'sector') continue; const u = d.t / d.life, a = 1 - sstep(0.45, 1, u); if (a < 0.01) continue; const sd = d.seed % 61 * 1.7;
      if (d.kind === 'scorch') { const x0 = X.sx(d.x0), y0 = X.sy(d.y0), x1 = X.sx(d.x1), y1 = X.sy(d.y1), hw = d.w * T * 0.5; GP.charStrip(Q, x0, y0, x1, y1, hw * 1.1, 0.6 * a, sd); GP.scorch(Q, x0, y0, x1, y1, hw, d.col || '#FF7A3D', 0.7 * a, 1 - sstep(0, 0.75, u), sd); }
      else if (d.kind === 'gouge') { const dx = d.x1 - d.x0, dy = d.y1 - d.y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, ht = 1 - sstep(0, 0.5, u);
        for (const k of [-0.28, 0, 0.28]) { const ox = nx * k * d.w, oy = ny * k * d.w, x0 = X.sx(d.x0 + ox), y0 = X.sy(d.y0 + oy), x1 = X.sx(d.x1 + ox), y1 = X.sy(d.y1 + oy); GP.charStrip(Q, x0, y0, x1, y1, Math.max(2, T * 0.24), 0.7 * a, sd + k); GP.scorch(Q, x0, y0, x1, y1, Math.max(2, T * 0.2), d.col || '#9AFFEA', a, ht, sd + k * 3); } }
      else if (d.kind === 'crater' || d.kind === 'crack') { const x = X.sx(d.x0), y = X.sy(d.y0), r = d.r * T; GP.char(Q, x, y, r * (d.kind === 'crater' ? 0.85 : 0.55), (d.kind === 'crater' ? 0.55 : 0.3) * a, sd); GP.mark(Q, x, y, r * 1.15, d.col || '#9AFFEA', a, (1 - sstep(0, 0.6, u)) * 0.85 + 0.15, sd, 0); }
      else if (d.kind === 'wet') GP.mark(Q, X.sx(d.x0), X.sy(d.y0), d.r * T, '#9AF0E8', 0.8, a * 0.6, sd, 2);
      else if (d.kind === 'glyph') GP.mark(Q, X.sx(d.x0), X.sy(d.y0), d.r * T / 0.84, d.col || '#C06AFF', 1, a * 0.75, sd, 1); }
    for (const d of SHK) { if (!d.on) continue; const u = d.t / d.life, r = lerp(d.r0, d.r1, eout(u)) * T, a = 1 - sstep(0.3, 1, u); if (r < 1 || a < 0.01) continue; const arc = d.a1 - d.a < TAU - 0.01;
      GP.shock(Q, X.sx(d.x), X.sy(d.y), r, d.col, a * (d.st === 'w' ? 1 : 0.9), Math.max(1.5, d.w * T * (1 - 0.5 * u)), d.sd, d.st === 'w' ? 1 : d.st === 'd' ? 2 : 0, arc ? (d.a + d.a1) / 2 : 0, arc ? (d.a1 - d.a) / 2 : 0);
      if (!lf && d.st !== 'd' && u < 0.35 && d.r1 > d.r0) GP.burst(Q, X.sx(d.x), X.sy(d.y), Math.min(r, d.r1 * T * 0.5) * 1.2, d.col, 0.6, u / 0.35, d.sd, d.st === 'w' ? 1 : 0); } }
  /* (R13 CTG) in the air on the GPU: each chip of stone lit from the upper left (a shadow under it, a glowing edge and an ember trail when
     hot), bright drops and sparks as streaks of light, motes drawn in as streaks toward their target */
  function drawAirG(Q, X, T) {
    for (let i = 0; i < DEB.length; i++) { const d = DEB[i]; if (!d.on) continue; const u = d.t / d.life, a = 1 - sstep(0.75, 1, u), x = X.sx(d.x), y = X.sy(d.y), s = d.s * T, yz = y - d.z * ZK * T;
      if (d.light == null) d.light = lum(d.col) > 0.55;
      const vx = d.vx * T, vy = (d.vy - d.vz * ZK) * T, sp = Math.hypot(vx, vy);
      if (d.light) { const k = Math.min(0.06, s * 3 / Math.max(1, sp)); if (sp > 1) Q.beam(x - vx * k, yz - vy * k, x, yz, Math.max(1, s * 0.5), d.col, a * 0.9); Q.glow(x, yz, s * 1.6, d.col, 0.55 * a); continue; }
      if (d.z > 0.05) GP.char(Q, x, y, s * 0.8, 0.3 * a, i, 0.42);
      const ht = d.glow > 0 ? d.glow * (1 - u) : 0; GP.chip(Q, x, yz, s * 1.05, d.rot, d.col, a, i * 1.31, ht);
      if (ht > 0.05 && sp > 1) { const k = 0.07; Q.beam(x - vx * k, yz - vy * k, x, yz, Math.max(1, s * 0.45), '#FF8A3A', 0.8 * ht * a); Q.glow(x, yz, s * 2.0, '#FF9A4A', 0.5 * ht * a); } }
    for (const d of MOT) { if (!d.on) continue; const u = d.t / d.life, e = eout(u), x = X.sx(lerp(d.x, d.tx, e)), y = X.sy(lerp(d.y, d.ty, e)) - d.z * ZK * T, al = 0.85 * Math.sin(PI * cl(u));
      const e2 = eout(Math.max(0, u - 0.12)), x2 = X.sx(lerp(d.x, d.tx, e2)), y2 = X.sy(lerp(d.y, d.ty, e2)) - d.z * ZK * T; Q.beam(x2, y2, x, y, Math.max(1, d.s * T * 0.6), d.col, al * 0.7); Q.glow(x, y, d.s * T * 2.0, d.col, al); } }

  /* ================= the route: a fine grid of the platform, a time-stepped reachable set ================= */
  function grid(C, sp, exclude) { sp = sp || 0.5; const n = Math.ceil(C.r * 2 / sp) + 1, idx = new Int32Array(n * n).fill(-1), px = [], py = [], ix = [], iy = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = -C.r + i * sp, y = -C.r + j * sp, d = Math.hypot(x, y); if (d < C.r - 0.8 && !(exclude && exclude(x, y))) { idx[j * n + i] = px.length; px.push(C.x + x); py.push(C.y + y); ix.push(i); iy.push(j); } }
    const N = px.length; return { sp, n, idx, N, px: Float32Array.from(px), py: Float32Array.from(py), ix: Int16Array.from(ix), iy: Int16Array.from(iy), C, bad: new Uint8Array(N), a: new Uint8Array(N), b: new Uint8Array(N) }; }
  /* mark every grid point within R of the segment (ax, ay)-(bx, by) */
  function markSeg(G, bad, ax, ay, bx, by, R) { const C = G.C, sp = G.sp, n = G.n, x0 = Math.min(ax, bx) - R, x1 = Math.max(ax, bx) + R, y0 = Math.min(ay, by) - R, y1 = Math.max(ay, by) + R;
    const i0 = Math.max(0, Math.floor((x0 - C.x + C.r) / sp)), i1 = Math.min(n - 1, Math.ceil((x1 - C.x + C.r) / sp)), j0 = Math.max(0, Math.floor((y0 - C.y + C.r) / sp)), j1 = Math.min(n - 1, Math.ceil((y1 - C.y + C.r) / sp));
    if (i1 < i0 || j1 < j0) return; const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy, R2 = R * R;
    // (a long thin segment: walk its cells by rows instead of the whole box)
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = G.idx[j * n + i]; if (k < 0 || bad[k]) continue; const px = G.px[k] - ax, py = G.py[k] - ay; let u = L2 > 1e-9 ? (px * dx + py * dy) / L2 : 0; u = u < 0 ? 0 : u > 1 ? 1 : u; const ex = px - dx * u, ey = py - dy * u; if (ex * ex + ey * ey < R2) bad[k] = 1; } }
  /* a long line (beam) over the whole grid: every point within R of the segment (fast: one pass over the points) */
  function markLine(G, bad, ax, ay, bx, by, R) { const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy, R2 = R * R, N = G.N, PX = G.px, PY = G.py;
    for (let k = 0; k < N; k++) { if (bad[k]) continue; const px = PX[k] - ax, py = PY[k] - ay; let u = L2 > 1e-9 ? (px * dx + py * dy) / L2 : 0; u = u < 0 ? 0 : u > 1 ? 1 : u; const ex = px - dx * u, ey = py - dy * u; if (ex * ex + ey * ey < R2) bad[k] = 1; } }
  /* hz: hazards { t0, t1 (seconds from now), mark(a, b, bad, G): mark what is unsafe at any time in [a, b] }; o: { speed, react,
     start: { x, y }, keep (the path), T (how long to check) }. Answers { ok, minReach, failT, steps, path: [cells by step], dt } */
  function routeSim(G, hz, o) { const sp = o.speed || 3, dt = G.sp * Math.SQRT2 / sp, react = o.react == null ? 0.3 : o.react, N = G.N, n = G.n;
    let T = o.T; if (T == null) { T = 0; for (const h of hz) T = Math.max(T, h.t1); } const steps = Math.max(1, Math.ceil(T / dt)), bad = G.bad; let cur = G.a, nxt = G.b; cur.fill(0);
    const P = o.keep ? [] : null; let any = false;
    for (let k = 0; k < N; k++) if (Math.hypot(G.px[k] - o.start.x, G.py[k] - o.start.y) <= G.sp * 0.75 + 1e-6) { cur[k] = 1; any = true; }
    if (!any) { let bk = -1, bd = 1e9; for (let k = 0; k < N; k++) { const d = Math.hypot(G.px[k] - o.start.x, G.py[k] - o.start.y); if (d < bd) { bd = d; bk = k; } } if (bk >= 0) cur[bk] = 1; }
    let minReach = N;
    for (let s = 0; s < steps; s++) { const a = s * dt, b = a + dt; bad.fill(0); for (const h of hz) if (h.t1 >= a && h.t0 <= b) h.mark(a, b, bad, G);
      const move = b > react, par = P ? new Int32Array(N).fill(-1) : null; nxt.fill(0); let cnt = 0;
      for (let k = 0; k < N; k++) { if (bad[k]) continue; if (cur[k]) { nxt[k] = 1; cnt++; if (par) par[k] = k; continue; } if (!move) continue;
        const i = G.ix[k], j = G.iy[k]; let from = -1; for (let dj = -1; dj <= 1 && from < 0; dj++) { const jj = j + dj; if (jj < 0 || jj >= n) continue; for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const ii = i + di; if (ii < 0 || ii >= n) continue; const q = G.idx[jj * n + ii]; if (q >= 0 && cur[q] && !bad[q]) { from = q; break; } } }
        if (from >= 0) { nxt[k] = 1; cnt++; if (par) par[k] = from; } }
      if (P) P.push(par);
      if (!cnt) return { ok: false, minReach: 0, failT: a, steps, dt };
      minReach = Math.min(minReach, cnt); const tmp = cur; cur = nxt; nxt = tmp; }
    const out = { ok: true, minReach, steps, dt };
    if (P) { // the path: from a point still reachable at the end (the one nearest the platform's centre), back to the start
      let best = -1, bd = 1e9; for (let k = 0; k < N; k++) if (cur[k]) { const d = Math.hypot(G.px[k] - G.C.x, G.py[k] - G.C.y); if (d < bd) { bd = d; best = k; } }
      const cells = new Int32Array(P.length + 1); let k = best; for (let s = P.length - 1; s >= 0; s--) { cells[s + 1] = k; k = P[s][k]; } cells[0] = k;
      out.path = { cells, dt, x: i => G.px[i], y: i => G.py[i], at: t => { const f = t / dt, s = Math.max(0, Math.min(cells.length - 2, Math.floor(f))), w = cl(f - s); const a2 = cells[s], b2 = cells[s + 1]; return [lerp(G.px[a2], G.px[b2], w), lerp(G.py[a2], G.py[b2], w)]; } }; }
    return out; }
  /* an attack's impact windows as hazards (its own safe() test, the margin inside it), shifted to now */
  function actHz(A) { const out = []; for (const w of A.wins) out.push({ t0: w.t0 - A.t, t1: w.t1 - A.t, mark(a, b, bad, G) { for (let k = 0; k < G.N; k++) if (!bad[k] && !w.safe(G.px[k], G.py[k])) bad[k] = 1; } }); return out; }

  /* ================= abyssal energy: the waves ================= */
  const PATTERNS = ['spiral', 'fan', 'ring', 'cross'];
  /* the orbs of a wave: each { x0, y0, vx, vy, tl (its launch, s from the wave's start), r }; positions follow from the time */
  function orbWave(ctx, pattern, R, o) { o = o || {}; const C = ctx.C, me = ctx.me, orbs = [], src = [], p = { pattern };
    const tele = rr(R, FAIR.tele[0], FAIR.tele[1]); p.tele = tele;
    const vortex = () => { for (let k = 0; k < 20; k++) { const a = R() * TAU, d = C.r * rr(R, 0.05, 0.5), x = C.x + Math.cos(a) * d, y = C.y + Math.sin(a) * d; if (Math.hypot(x - me.x, y - me.y) >= 5 && y > C.y - C.r + 3.5) return { x, y, z: 1.0, kind: 'vortex' }; } return { x: C.x, y: C.y + (me.y > C.y ? -4 : 4), z: 1.0, kind: 'vortex' }; };
    const chest = () => ({ x: ctx.boss.x, y: C.y - C.r + 0.6, z: ctx.boss.z || 4, kind: 'chest' });
    const add = (x, y, a, v, tl) => { if (orbs.length < FAIR.maxOrbs) orbs.push({ x0: x, y0: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, tl, r: FAIR.orbR, a }); };
    const toMe = s => Math.atan2(me.y - s.y, me.x - s.x);
    if (pattern === 'spiral') { const s = R() < 0.6 ? vortex() : chest(); src.push(s); const arms = R() < 0.5 ? 2 : 3, w = (R() < 0.5 ? -1 : 1) * rr(R, 1.2, 2.1), iv = rr(R, 0.12, 0.17), dur = rr(R, 1.8, 2.6), v = rr(R, 4.0, 5.2), a0 = R() * TAU;
      Object.assign(p, { arms, omega: w, interval: iv, dur, speed: v, a0 }); for (let t = 0; t <= dur + 1e-6; t += iv) for (let j = 0; j < arms; j++) add(s.x, s.y, a0 + j * TAU / arms + w * t, v, tele + t); }
    else if (pattern === 'fan') { const s = R() < 0.5 ? vortex() : chest(); src.push(s); const n = 3 + Math.floor(R() * 3), m = o.exact ? 7 : 5 + Math.floor(R() * 4), spread = rr(R, 0.9, 1.5), iv = rr(R, 0.45, 0.65), v = rr(R, 4.4, 6.0), c0 = toMe(s) + (o.exact ? 0 : (R() - 0.5) * 0.5), drift = o.exact ? 0 : (R() - 0.5) * 0.5;
      Object.assign(p, { volleys: n, per: m, spread, interval: iv, speed: v, aim: c0, drift }); const da = spread / (m - 1);
      for (let i = 0; i < n; i++) { const cen = c0 + drift * i + (i % 2 ? da * 0.5 : 0); for (let j = 0; j < m; j++) add(s.x, s.y, cen - spread / 2 + j * da, v, tele + i * iv); } }
    else if (pattern === 'ring') { const s = R() < 0.6 ? vortex() : chest(); src.push(s); const n = 3 + Math.floor(R() * 2), N = 20 + Math.floor(R() * 9), g = 3 + Math.floor(R() * 2), iv = rr(R, 0.65, 0.9), v = rr(R, 3.6, 4.6), rot = (R() < 0.5 ? -1 : 1) * rr(R, 0.6, 1.2);
      let ga = toMe(s) + (R() - 0.5) * 1.6; const gaps = []; Object.assign(p, { rings: n, per: N, gapN: g, interval: iv, speed: v, walk: rot, gaps });
      for (let i = 0; i < n; i++) { gaps.push(ga); const k0 = Math.round(((ga % TAU) + TAU) % TAU / TAU * N); for (let j = 0; j < N; j++) { let dj = Math.abs(j - k0); dj = Math.min(dj, N - dj); if (dj <= (g - 1) / 2 + 0.01) continue; add(s.x, s.y, j / N * TAU, v, tele + i * iv); } ga += rot; } }
    else { const b0 = R() * TAU, b1 = b0 + PI + (R() - 0.5) * 0.7, n = 4 + Math.floor(R() * 3), m = 7 + Math.floor(R() * 3), spc = rr(R, 1.15, 1.35), iv = rr(R, 0.55, 0.75), v = rr(R, 4.0, 5.0), walls = [];
      const S0 = { x: C.x + Math.cos(b0) * (C.r + 0.6), y: C.y + Math.sin(b0) * (C.r + 0.6), z: 0.8, kind: 'rim' }, S1 = { x: C.x + Math.cos(b1) * (C.r + 0.6), y: C.y + Math.sin(b1) * (C.r + 0.6), z: 0.8, kind: 'rim' }; src.push(S0, S1);
      Object.assign(p, { walls: n, per: m, spacing: spc, interval: iv, speed: v, from: [b0, b1], gaps: walls });
      for (let i = 0; i < n; i++) { const s = i % 2 ? S1 : S0, a = Math.atan2(C.y - s.y, C.x - s.x) + (R() - 0.5) * 0.3, nx = -Math.sin(a), ny = Math.cos(a), off = (R() - 0.5) * 3, gap = Math.floor(R() * (m - 1)); walls.push({ a, off, gap, s: i % 2 });
        for (let j = 0; j < m; j++) { if (j === gap || j === gap + 1) continue; const q = (j - (m - 1) / 2) * spc + off; add(s.x + nx * q, s.y + ny * q, a, v, tele + i * iv); } } }
    // each orb's last moment on the platform (and a little past)
    for (const q of orbs) { const v = Math.hypot(q.vx, q.vy), dx = q.x0 - C.x, dy = q.y0 - C.y, b = (dx * q.vx + dy * q.vy) / v, cc = dx * dx + dy * dy - (C.r + 1.5) * (C.r + 1.5), disc = b * b - cc; q.te = q.tl + (disc > 0 ? Math.max(0, -b + Math.sqrt(disc)) / v : 0); q.dead = false; }
    let end = 0; for (const q of orbs) end = Math.max(end, q.te); p.n = orbs.length; p.speedOK = orbs.every(q => { const v = Math.hypot(q.vx, q.vy); return v >= FAIR.speed[0] - 1e-6 && v <= FAIR.speed[1] + 1e-6; });
    return { pattern, orbs, src, tele, end, p, t: 0 }; }
  /* the wave as hazards: each orb's capsule through a step (the pet's half-size and a margin round it) */
  function waveHz(W, t0w, pr) { const R = FAIR.orbR + pr + 0.42; return [{ t0: t0w + W.tele - 0.05, t1: t0w + W.end, mark(a, b, bad, G) { for (const q of W.orbs) { if (q.dead) continue; const s0 = Math.max(a - t0w, q.tl), s1 = Math.min(b - t0w, q.te); if (s1 < s0) continue;
      const ax = q.x0 + q.vx * (s0 - q.tl), ay = q.y0 + q.vy * (s0 - q.tl), bx = q.x0 + q.vx * (s1 - q.tl), by = q.y0 + q.vy * (s1 - q.tl); markSeg(G, bad, ax, ay, bx, by, R); } } }]; }
  const orbAt = (q, t, out) => { const s = t - q.tl; out[0] = q.x0 + q.vx * s; out[1] = q.y0 + q.vy * s; return out; };

  /* ================= death rays ================= */
  /* L: { kind, gather, trace, fire, fade, src: [{x, y, z}], segs(t, out): the live beams at t (fire clock), traceSegs(out): the paths } */
  function laserGen(ctx, kind, R, o) { o = o || {}; const C = ctx.C, me = ctx.me, ext = C.r + 3.2, p = { kind };
    const gatherT = rr(R, FAIR.gather[0], FAIR.gather[1]), traceT = rr(R, FAIR.trace[0], FAIR.trace[1]), w = rr(R, FAIR.laserW[0], FAIR.laserW[1]);
    const L = { kind, gather: gatherT, trace: traceT, fire: 0, fade: 0.5, w, src: [], p, beams: [] };
    const clipLine = (x, y, a) => { // the line through (x, y) along a, clipped to the circle of radius ext about C
      const c = Math.cos(a), s = Math.sin(a), dx = x - C.x, dy = y - C.y, b = dx * c + dy * s, q = dx * dx + dy * dy - ext * ext, D = b * b - q; if (D <= 0) return null; const r = Math.sqrt(D); return [x + c * (-b - r), y + s * (-b - r), x + c * (-b + r), y + s * (-b + r)]; };
    L.clipLine = clipLine;
    if (kind === 'sweep') { const S0 = { x: ctx.boss.x, y: C.y - C.r - 0.3, z: ctx.boss.zEye || 5, kind: 'eyes' }; L.src.push(S0);
      const toC = Math.atan2(C.y - S0.y, C.x - S0.x), half = Math.asin(Math.min(0.999, C.r / Math.hypot(C.x - S0.x, C.y - S0.y))), n = o.n || (ctx.phase >= 7 ? 3 : 2);
      const ws = toC + (R() - 0.5) * 2 * (half - 0.32), h = rr(R, 0.13, 0.18), fire = rr(R, 2.0, 2.6), hold = 0.35; L.fire = fire + hold; Object.assign(p, { wedge: ws, half: h, n, dur: fire });
      // beam 0 from the left (toward the wedge's left edge), beam 1 from the right; beam 2 (later forms) short, crossing the near half
      L.beams.push({ a0: toC - half - 0.12, a1: ws - h, len: 40 }, { a0: toC + half + 0.12, a1: ws + h, len: 40 });
      if (n >= 3) { const side = ws > toC ? -1 : 1; L.beams.push({ a0: toC + side * (half + 0.12), a1: toC - side * (half + 0.12), len: Math.hypot(C.x - S0.x, C.y - S0.y) * 0.55 }); }
      L.segs = (t, out) => { out.length = 0; const u = eout(cl(t / fire)); for (const B of L.beams) { const a = lerp(B.a0, B.a1, u); out.push({ x0: S0.x, y0: S0.y, x1: S0.x + Math.cos(a) * B.len, y1: S0.y + Math.sin(a) * B.len, w, a }); } return out; };
      L.maxMove = t => { let m = 0; for (const B of L.beams) m = Math.max(m, Math.abs(B.a1 - B.a0) * B.len * 3 / fire); return m; }; }
    else if (kind === 'volley') { const n = 3 + (R() < 0.5 ? 1 : 0), live = 0.5, gap = rr(R, 0.6, 0.8); let a = R() * PI; const V = []; L.fire = n * live + (n - 1) * gap; Object.assign(p, { volleys: n, live, gap });
      for (let i = 0; i < n; i++) { const pitch = rr(R, 3.0, 3.6), off = R() * pitch, lines = [], nx = -Math.sin(a), ny = Math.cos(a); for (let q = -C.r - pitch + off; q <= C.r + pitch; q += pitch) { const cl2 = clipLine(C.x + nx * q, C.y + ny * q, a); if (cl2) lines.push(cl2); }
        V.push({ a, t0: i * (live + gap), t1: i * (live + gap) + live, lines, pitch }); a += (R() < 0.6 ? PI / 2 : PI / 4) + (R() - 0.5) * 0.35; }
      L.volleys = V; for (const v of V) for (const l of v.lines) L.src.push({ x: l[0], y: l[1], z: 0.4, kind: 'rim' }, { x: l[2], y: l[3], z: 0.4, kind: 'rim' });
      L.segs = (t, out) => { out.length = 0; for (const v of V) if (t >= v.t0 && t <= v.t1) for (const l of v.lines) out.push({ x0: l[0], y0: l[1], x1: l[2], y1: l[3], w, vol: v }); return out; };
      L.maxMove = () => 0; }
    else { // the rotating grid with sliding gaps
      const pitch = rr(R, 4.3, 5.0), om = (R() < 0.5 ? -1 : 1) * rr(R, 0.12, 0.2), a0 = R() * PI, ox = (R() - 0.5) * pitch, oy = (R() - 0.5) * pitch, fire = rr(R, 3.6, 4.4), gl = rr(R, 2.6, 3.2), lines = [];
      L.fire = fire; Object.assign(p, { pitch, omega: om, dur: fire, gapLen: gl });
      L.fams = [{ base: -C.r - pitch + ox, by: [], g: null }, { base: -C.r - pitch + oy, by: [], g: null }];
      for (const fam of [0, 1]) { let i = 0; for (let q = -C.r - pitch; q <= C.r + pitch; q += pitch, i++) { const off = q + (fam ? oy : ox); if (Math.abs(off) > C.r - 0.6) continue; const l = { fam, off, g0: (R() - 0.5) * (C.r - 3), gv: (R() < 0.5 ? -1 : 1) * rr(R, 1.4, 2.2) }; lines.push(l); L.fams[fam].by[i] = l; } }
      L.lines = lines; Object.assign(L, { pitch, om, a0, gl });
      const gapAt = (l, t) => { const span = Math.sqrt(Math.max(0, (C.r - 1.2) * (C.r - 1.2) - l.off * l.off)), lo = -span + gl * 0.5, hi = span - gl * 0.5; if (hi <= lo) return 0; const per = (hi - lo) * 2; let s = ((l.g0 - lo) + l.gv * t) % per; if (s < 0) s += per; return lo + (s <= hi - lo ? s : per - s); };
      L.gapAt = gapAt;
      L.segs = (t, out) => { out.length = 0; const ang = a0 + om * t; for (const l of lines) { const a = ang + (l.fam ? PI / 2 : 0), nx = -Math.sin(a), ny = Math.cos(a), cx = C.x + nx * l.off, cy = C.y + ny * l.off, c = Math.cos(a), s = Math.sin(a), g = gapAt(l, t), E = Math.sqrt(Math.max(0, ext * ext - l.off * l.off));
          out.push({ x0: cx - c * E, y0: cy - s * E, x1: cx + c * (g - gl / 2), y1: cy + s * (g - gl / 2), w, a, line: l }, { x0: cx + c * (g + gl / 2), y0: cy + s * (g + gl / 2), x1: cx + c * E, y1: cy + s * E, w, a, line: l }); } return out; };
      L.maxMove = () => Math.max(Math.abs(om) * ext, 2.2);
      L.src.push({ x: C.x, y: C.y, z: 0.3, kind: 'centre' }); }
    L.total = L.gather + L.trace + L.fire + L.fade; return L; }
  /* the ray as hazards (fire time only): at each step the live beams sampled through it (often enough that nothing slips between) */
  const SEGS = [];
  function laserHz(L, t0l, pr) { const R = L.w / 2 + pr + 0.42, f0 = t0l + L.gather + L.trace; return [{ t0: f0, t1: f0 + L.fire, mark(a, b, bad, G) { const s0 = Math.max(0, a - f0), s1 = Math.min(L.fire, b - f0); if (s1 < s0) return;
      if (L.kind === 'sweep') { // (rays from one source: exactly the angles swept through the step, widened by the margin at each distance)
        const S0 = L.src[0]; if (L.gridOf !== G) { L.gridOf = G; L.pa = new Float32Array(G.N); L.pd = new Float32Array(G.N); for (let k = 0; k < G.N; k++) { L.pa[k] = Math.atan2(G.py[k] - S0.y, G.px[k] - S0.x); L.pd[k] = Math.hypot(G.px[k] - S0.x, G.py[k] - S0.y); } }
        const fire = L.p.dur, u0 = eout(cl(s0 / fire)), u1 = eout(cl(s1 / fire));
        for (const B of L.beams) { const A0 = lerp(B.a0, B.a1, u0), A1 = lerp(B.a0, B.a1, u1), lo = Math.min(A0, A1), hi = Math.max(A0, A1);
          for (let k = 0; k < G.N; k++) { if (bad[k]) continue; const d = L.pd[k]; if (d > B.len + R) continue; if (d <= R) { bad[k] = 1; continue; } const m = Math.asin(Math.min(1, R / d)), ph = L.pa[k]; if (ph >= lo - m && ph <= hi + m) bad[k] = 1; } }
        return; }
      const ns = Math.max(2, Math.ceil(L.maxMove(s0) * (s1 - s0) / 0.25) + 1);
      if (L.kind === 'grid') { // (a lattice: each point's nearest line of each family found by arithmetic, not by testing every beam)
        for (let i = 0; i < ns; i++) { const t = lerp(s0, s1, i / Math.max(1, ns - 1)); for (const fam of [0, 1]) { const Fm = L.fams[fam], an = L.a0 + L.om * t + (fam ? PI / 2 : 0), ca = Math.cos(an), sa = Math.sin(an), C = G.C, gl2 = L.gl / 2, R2 = R * R;
            const nb2 = Fm.by.length; if (!Fm.g) Fm.g = new Float64Array(nb2 + 1); for (let k = 0; k < nb2; k++) if (Fm.by[k]) Fm.g[k] = L.gapAt(Fm.by[k], t);
            for (let k = 0; k < G.N; k++) { if (bad[k]) continue; const px = G.px[k] - C.x, py = G.py[k] - C.y, pj = -px * sa + py * ca, ii = Math.round((pj - Fm.base) / L.pitch), l = ii >= 0 && ii < nb2 ? Fm.by[ii] : null; if (!l) continue; const d = pj - l.off; if (d * d >= R2) continue;
              const al = px * ca + py * sa, g = Fm.g[ii]; if (al > g - gl2 && al < g + gl2) { const e = Math.min(al - (g - gl2), (g + gl2) - al); if (d * d + e * e >= R2) continue; } bad[k] = 1; } } }
        return; }
      if (L.kind !== 'volley') for (let i = 0; i < ns; i++) { const t = lerp(s0, s1, i / (ns - 1)); L.segs(t, SEGS); for (const S of SEGS) markLine(G, bad, S.x0, S.y0, S.x1, S.y1, R); }
      if (L.kind === 'volley') for (const v of L.volleys) if (s0 < v.t1 && s1 > v.t0) for (const l of v.lines) markLine(G, bad, l[0], l[1], l[2], l[3], R); } }]; }
  /* the distance from (x, y) to the segment S */
  function segD(S, x, y) { const dx = S.x1 - S.x0, dy = S.y1 - S.y0, L2 = dx * dx + dy * dy, px = x - S.x0, py = y - S.y0; let u = L2 > 1e-9 ? (px * dx + py * dy) / L2 : 0; u = cl(u); return Math.hypot(px - dx * u, py - dy * u); }

  /* ================= the drowned obelisks round the rim (the designated scenery the rays may shatter) ================= */
  function propsFor(C) { const out = [], n = 18, dA = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    for (let i = 0; i < n; i++) { const a = -PI / 2 + (i + 0.5) / n * TAU; if (dA(a, -PI / 2) < 0.62) continue;   // (not behind his body)
      if ([PI / 2 - 0.72, PI / 2, PI / 2 + 0.72].some(d => dA(a, d) < 0.26)) continue;   // (never over the three doors seen beneath the rim)
      const r = C.r + 1.1 + (i % 3) * 0.55;
      out.push({ x: C.x + Math.cos(a) * r, y: C.y + Math.sin(a) * r, a, h: 1.9 + (i % 4) * 0.45, w: 0.5 + (i % 2) * 0.12, v: i % 3, broken: false, brokeT: 0, lean: ((i * 37) % 7 - 3) * 0.04 }); } return out; }
  const propSpr = v => sprite('ob' + v, 128, (g, n) => { // a shaft of black-green stone: gold glyph lines, coral at its foot, a broken crown
    const w = n * 0.34, x0 = (n - w) / 2, gr = g.createLinearGradient(x0, 0, x0 + w, 0); gr.addColorStop(0, '#2C4038'); gr.addColorStop(0.45, '#1A2924'); gr.addColorStop(1, '#0A1210'); g.fillStyle = gr;
    g.beginPath(); g.moveTo(x0, n); g.lineTo(x0 + w * 0.06, n * 0.12); g.lineTo(x0 + w * 0.35, n * (0.02 + v * 0.03)); g.lineTo(x0 + w * 0.6, n * 0.1); g.lineTo(x0 + w * 0.8, n * 0.05); g.lineTo(x0 + w, n * 0.16); g.lineTo(x0 + w * 0.97, n); g.closePath(); g.fill(); g.strokeStyle = '#050A08'; g.lineWidth = 2; g.stroke();
    g.strokeStyle = 'rgba(217,179,95,.75)'; g.lineWidth = 2; for (let k = 0; k < 4; k++) { const y = n * (0.28 + k * 0.16); g.beginPath(); g.moveTo(x0 + w * 0.22, y); g.lineTo(x0 + w * 0.5, y - n * 0.03); g.lineTo(x0 + w * 0.78, y); g.stroke(); }
    g.fillStyle = '#7A3A4A'; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x0 + w * (0.1 + k * 0.2), n * (0.9 - (k % 2) * 0.05), n * 0.05, 0, TAU); g.fill(); } });
  const stumpSpr = v => sprite('st' + v, 128, (g, n) => { const w = n * 0.34, x0 = (n - w) / 2; g.fillStyle = '#16231F'; g.beginPath(); g.moveTo(x0, n); g.lineTo(x0 + w * 0.05, n * 0.72); g.lineTo(x0 + w * 0.3, n * 0.66); g.lineTo(x0 + w * 0.45, n * 0.78); g.lineTo(x0 + w * 0.7, n * 0.62); g.lineTo(x0 + w, n * 0.75); g.lineTo(x0 + w * 0.97, n); g.closePath(); g.fill(); g.strokeStyle = '#050A08'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#7A3A4A'; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x0 + w * (0.12 + k * 0.25), n * 0.92, n * 0.05, 0, TAU); g.fill(); } });
  function drawProps(c, X, props, t) { const T = X.Tz(); for (const p of props) { const x = X.sx(p.x), y = X.sy(p.y), s = p.broken ? stumpSpr(p.v) : propSpr(p.v); if (!s) continue; const rise = p.rise == null || p.broken ? 1 : eout(p.rise), hh = p.h * T * 1.25 * rise, ww = p.h * T * 1.25;   /* (the top of it first: a column coming up out of the water) */   // (rise: coming back up out of the sea)
      c.save(); c.globalAlpha = 0.35; c.fillStyle = '#000'; c.beginPath(); c.ellipse(x, y, p.w * T * 0.9, p.w * T * 0.35, 0, 0, TAU); c.fill(); c.globalAlpha = 1; c.translate(x, y); c.rotate(p.lean); if (rise >= 0.999) c.drawImage(s, -ww / 2, -hh, ww, hh); else if (rise > 0.01) c.drawImage(s, 0, 0, s.width, s.height * rise, -ww / 2, -hh, ww, hh);
      if (!p.broken && !lowFx()) { c.globalCompositeOperation = 'lighter'; glow(c, 0, -hh * 0.45, T * 0.6, '#D9B35F', 0.12 + 0.06 * Math.sin(t * 1.3 + p.a * 3)); }
      c.restore(); } }

  /* the loading screen's job: the route check and the generators run once on a dummy platform (so the first real cast pays no compile) */
  function warm() { const C = { x: 0, y: 0, r: 12.3 }, G = grid(C, 0.5), me = { x: 0, y: 4 }, ctx = { C, me, boss: { x: 0, z: 4, zEye: 5 }, phase: 7 }; let R0 = 1; const R = () => { R0 = (R0 * 16807) % 2147483647; return R0 / 2147483647; };
    for (const k of ['sweep', 'volley', 'grid']) { const L = laserGen(ctx, k, R), hz = laserHz(L, 0, 0.22); routeSim(G, hz, { start: me, speed: 3, react: 0.3 }); for (const p of PATTERNS) routeSim(G, hz.concat(waveHz(orbWave(ctx, p, R), 0.6, 0.22)), { start: me, speed: 3, react: 0.3, keep: p === 'ring' }); } }
  return { gfx, GP, K, FAIR, PATTERNS, warm, debris, decal, shock, gather, tick, reset, counts, STAT, drawGround, drawAir, glow, glowSpr, orbCore, grid, markSeg, markLine, routeSim, actHz, orbWave, waveHz, orbAt, laserGen, laserHz, segD, propsFor, drawProps };
})();
if (typeof window !== 'undefined') window.R13_CTHU_FX = R13_CTHU_FX;
