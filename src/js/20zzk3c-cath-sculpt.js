/* ---------- v486 ZP: CATH_SCULPT: fifteen abstract breakable sculptures in Rift 12's three elemental dungeons ----------
   (v487 ZP: TEN a dungeon now: five more, more elaborate, listed at 'FIFTEEN MORE' below.)
   Each dungeon (stage 0 the Radiant Nave 'cathlight', 3 the Eclipsed Crypt 'cathdark', 6 the Storm Belfry 'cathstorm') gets five
   sculptures of its own, original and abstract, built as true-3D GLM models in the element's matter (ZP-CATH-MAT 1640..1643 in
   20k5uz: marble / obsidian / slate, rose gold / violet silver / copper / brass / gold wire, prism glass / black glass / storm crystal,
   cores of light, voids full of stars, arcs):
     LIGHT    cxdiscs   a stack of offset white marble discs drifting round a rose-gold core
              cxmobius  a Moebius ribbon of white marble edged in rose gold, standing on a cradle, a pink light in its loop
              cxprism   glass prisms run through one another on a marble plinth, splitting a pink light into spectra on the floor
              cxwire    a hollow sphere of gold wire turning on a rose-gold tripod round a glowing pink core
              cxcolumn  a leaning column cut into drums slipped sideways, its cut faces lit rose (tall: a room's north rim)
     DARK     cxmono    an obsidian monolith hovering over its broken base, a slot through it full of stars (tall)
              cxtorus   a black torus standing on its rim, its hole a disc of stars, on a violet-silver cradle
              cxshards  a cracked dark core floating over a pedestal, three rings of black glass shards orbiting it
              cxmelt    a black cube melting UPWARD: its drips rise off its top, beads of violet light leaving them
              cxneedle  a frozen burst of black glass needles, violet light at their tips
     THUNDER  cxcoil    a slate drum, a copper mast through six copper rings, a brass ball: arcs leap between the rings
              cxovoid   a slate egg on a brass ring, crawling with electric gold cracks, chips of it hovering round
              cxcones   storm-grey cones balanced tip to tip, swaying, banded in copper (tall)
              cxgyro    a broken brass gyroscope: one hoop snapped open, two turning, a slate disc spinning in the middle
              cxspike   charged storm crystals bursting from a slate rock, the charge running from one to the next
   COST: never drawn live. On the loading screen (Rf.preload) each sculpture the stage holds is rendered ONCE into a loop of idle
   frames (v487: 10; 6 with fewer effects; 1 under reduced motion; up to 64 px a tile) at the screen's sharpness, the whole model in one GLM pass a frame
   (opaque parts, then glass). In play a sculpture is one or two drawImages a frame (the loop's two nearest frames cross-faded) plus
   its light in CATH_PROPS's one GPU ground / over pass (queued: no pass of its own). Only the current dungeon's five are made; all of
   it (pictures, meshes' GPU buffers) is let go when the stage closes.
   IN PLAY: an engine prop (DunWorld.PROPS kind on a solid tile: its health, hits, breaking, residue and coin are the engine's own);
   while its frames exist the engine's own picture of it is empty and a rift stage object of this file draws it in depth order with
   the pet and the monsters (H.obj, nothing to use). IDLE: its loop (float, drift, turn, sway, pulse), each instance at its own phase.
   HIT: it jolts, its turning parts spin up and slow again, a white flash runs over it, a flare of the element's light at its core.
   BREAK: BREAK_FX shatters ITS OWN current picture (glowing cracks in the element's light first, then the pieces, debris, dust), and
   a feathered GPU burst of the element's light leaves its core (a flash, rings, rays; Light: rose motes, the prism's spectra fanned
   out; Dark: a violet implosion then stars thrown out; Thunder: arcs flailing out), with sparks / motes / smoke in its colours.
   PLACEMENT (BIOMES[cath*].dress, after the land's own rim dressing): two to five a room by its size, only in the band along a
   room's rim (never its middle, where the fights are), never within two tiles of a corridor or bridge, never near the start, three
   and a half tiles apart at least and clear of every other prop; tall ones only on a north rim over the abyss; a sculpture never
   closes a way (its neighbours stay walkable; the engine's own flood fill runs after).
   WITHOUT the GPU (no WebGL, a software rasteriser, window.__ZP_GL = 0, a failed render): a plain 2D drawing of each (the engine's
   prop picture), the engine's own break; window.__CATHP = 0 (the whole Cathedral kit off) or window.__ZP = 0: nothing of this file
   (the sculptures stay as plain drawings, placement included unless __ZP_DRESS = 0). lowFx: fewer frames, a little lower
   resolution, less light; reduced motion: the sculptures hold still (one frame), no jolt, the light steady. */
var CATH_SCULPT = (() => {
  const TAU = Math.PI * 2, PI = Math.PI, GY = 0.72, ZK = 0.695, CW = [0, 0.6945, 0.7195], TILT = 0.42;
  const vadd = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], vsub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], vmul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const vdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], vlen = a => Math.sqrt(vdot(a, a)), vnrm = a => { const l = vlen(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const vcross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const M3 = (x, y, z) => ({ x, y, z }), I3 = () => M3([1, 0, 0], [0, 1, 0], [0, 0, 1]);
  const mv = (M, v) => [M.x[0] * v[0] + M.y[0] * v[1] + M.z[0] * v[2], M.x[1] * v[0] + M.y[1] * v[1] + M.z[1] * v[2], M.x[2] * v[0] + M.y[2] * v[1] + M.z[2] * v[2]], mm = (A, B) => M3(mv(A, B.x), mv(A, B.y), mv(A, B.z));
  const rx = a => { const c = Math.cos(a), s = Math.sin(a); return M3([1, 0, 0], [0, c, s], [0, -s, c]); }, ry = a => { const c = Math.cos(a), s = Math.sin(a); return M3([c, 0, -s], [0, 1, 0], [s, 0, c]); }, rz = a => { const c = Math.cos(a), s = Math.sin(a); return M3([c, s, 0], [-s, c, 0], [0, 0, 1]); };
  const R3 = (a, b, c) => mm(rz(c || 0), mm(ry(b || 0), rx(a || 0)));
  /* a frame whose z runs along d */
  const frameZ = d => { const z = vnrm(d); let x = vcross([0, 1, 0], z); if (vlen(x) < 1e-5) x = vcross([1, 0, 0], z); x = vnrm(x); return M3(x, vcross(z, x), z); };
  const HAS_W = typeof window !== 'undefined', win = k => { try { return HAS_W ? window[k] : undefined; } catch (e) { return undefined; } };
  const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const lowFx = () => !!(typeof st !== 'undefined' && st && st.lowFx);
  const stillFx = () => { try { return !!(typeof reduceMotion !== 'undefined' && reduceMotion) || win('__CATH_STILL') === 1; } catch (e) { return false; } };
  const hh = (x, y, s) => { let n = (x * 374761393 + y * 668265263 + (s | 0) * 982451653) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const R1 = sd => { let s = (sd * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
  const off = () => HAS_W && (window.__CATHP === 0 || window.__BELP === 0 || window.__ZP === 0);
  const STATS = { baked: 0, bakeMs: 0, fails: 0, frames: 0, px: 0, meshes: 0, tris: 0, draws: 0, xfades: 0, hits: 0, breaks: 0, bursts: 0, lights: 0, placed: 0, rooms: 0, released: 0, objs: 0, lazy: 0 };

  /* ======================= matter (ZP-CATH-MAT, 20k5uz) ======================= */
  const STONE = 1640, SEAM = 1640.1, CUT = 1640.2, RGOLD = 1641, VSILV = 1641.1, COPPER = 1641.2, BRASS = 1641.3, WIRE = 1641.4, PRISMG = 1642, BGLASS = 1642.1, CRYST = 1642.2, CORE = 1643, VOID = 1643.1, ARC = 1643.2;
  /* (v487 ZP: ten kinds a land now: a loop of 10 frames (6 with fewer effects) at up to 64 px a tile keeps a land's pictures near the v486 five's) */
  const NF_HI = 10, NF_LO = 6, PCAP = 64;
  const isGlass = m => Math.floor(m + 1e-4) === 1642;
  /* each element's light for its pictures (the brood's own for the same dungeons, 20zzk5) */
  const LIGHT_EL = { 1: { lk: vnrm([-0.45, 0.42, 0.8]), ls: vnrm([0.28, 0.28, 0.92]), lr: vnrm([0.5, -0.78, 0.4]), key: [1.62, 1.56, 1.58], rim: [1.28, 1.0, 1.18] },
    2: { lk: vnrm([-0.42, 0.45, 0.8]), ls: vnrm([0.3, 0.25, 0.9]), lr: vnrm([0.5, -0.75, 0.42]), key: [1.5, 1.4, 1.72], rim: [1.5, 1.2, 2.4] },   /* (v487 ZP: brighter, a stronger violet rim: the crypt's floor is near black) */
    3: { lk: vnrm([-0.5, 0.4, 0.78]), ls: vnrm([0.3, 0.25, 0.92]), lr: vnrm([-0.5, -0.78, 0.38]), key: [1.3, 1.34, 1.46], rim: [1.6, 1.32, 0.55] } };
  /* each element's colours on the screen: glow, hot heart, deep, motes, and the debris of a break */
  const ELC = { 1: { glow: '#FFB3E0', hi: '#FFF0F8', deep: '#E07AB8', mote: '#FFC4E6', gold: '#F2C9A8', shard: ['#FFFFFF', '#F2D88E', '#FFB3E0'], dust: 'rgba(240,220,226,', pool: '#FFC8E8' },
    2: { glow: '#9C88D6', hi: '#E4DAFF', deep: '#4A2F9E', mote: '#8E78D8', gold: '#B9A8E6', shard: ['#2A2140', '#120C1E', '#9C88D6'], dust: 'rgba(40,28,70,', pool: '#7A62D0' },
    3: { glow: '#FFD447', hi: '#FFFBE0', deep: '#C88A1A', mote: '#FFE79A', gold: '#E0A060', shard: ['#5A6474', '#3A4250', '#FFD447'], dust: 'rgba(90,96,112,', pool: '#FFD447' } };
  const SPEC = ['#FF6A8A', '#FFB060', '#FFF080', '#80FFB0', '#70C8FF', '#B48CFF'];
  const BIO_EL = { cathlight: 1, cathdark: 2, cathstorm: 3 };
  const OUTC = [0.045, 0.03, 0.07], OUTC_D = [0.42, 0.33, 0.66], OUTC_L = [0.3, 0.17, 0.24];   /* (Dark: a violet line, so black obsidian parts from the black floor; Light: a rose-brown one on white marble) */

  /* ======================= mesh helpers ======================= */
  const ZUP = B => B.push([0, 0, 1], [0, 1, 0], [-1, 0, 0]);   /* (a lathe round z: its axis x turned up) */
  const lathe = (B, prof, m, seg) => { ZUP(B); B.lathe(prof, m, { seg: seg || 24 }); return B.pop(); };
  function chain(B, pts, r, m, seg, closed) { for (let i = 1; i < pts.length; i++) B.tube(pts[i - 1], pts[i], r, r, m, { seg: seg || 5, cap0: !closed && i === 1 ? 'round' : false, cap1: !closed && i === pts.length - 1 ? 'round' : false }); return B; }
  /* a thick surface from a centre surface f(u, v) (v -1..1): two faces th apart along its normal */
  function thick(B, f, nu, nv, m, th, eFn) { const e = 1e-3, nrm = (u, v) => vnrm(vcross(vsub(f(u + e, v), f(u - e, v)), vsub(f(u, v + e), f(u, v - e))));
    for (const sg of [1, -1]) B.surf((u, w) => { const v = w * 2 - 1; return vadd(f(u, v), vmul(nrm(u, v), th * sg)); }, nu, nv, () => m, { flip: sg < 0, e: (u, w) => Math.abs(w * 2 - 1) * 0.9 }); return B; }

  /* ======================= the fifteen =======================
     Model units are tiles, z up, the feet on the floor at the origin; the picture is seen tipped back by TILT. Each: el (1 Light,
     2 Dark, 3 Thunder), hp, tall (a room's north rim only), ext (the engine's picture room), per (s, one idle loop), mat (what
     BREAK_FX breaks it as), fx (its light), build(q) -> { meshes }, pose(ph 0..1) -> { parts, occ, cores [[x, y, z, r]], arcs }, plain
     (its 2D drawing). A part: { m (mesh), o (its origin), R (its turn), s / sc (its scale), glow, glow2, kind (a seed), alpha } */
  const P_ = (m, o, R, ex) => Object.assign({ m, o: o || [0, 0, 0], R: R || I3() }, ex || {});
  const W2 = ph => Math.sin(ph * TAU), C2 = ph => Math.cos(ph * TAU);
  const DEF = {};
  /* ---- LIGHT ---- */
  DEF.cxdiscs = { el: 1, hp: 3, ext: [1.0, 2.6], per: 7, mat: 'stone', fx: 'halo', yaw: 0.3,
    build(q) { const B0 = () => GLM.builder(q), out = {};
      out.base = (() => { const B = B0(); lathe(B, [[0, 0, STONE], [0, 0.46, STONE], [0.12, 0.46, STONE], [0.12, 0.46, RGOLD], [0.15, 0.44, RGOLD], [0.15, 0.44, STONE], [0.22, 0.38, STONE], [0.24, 0.3, STONE], [0.21, 0.24, CUT], [0.21, 0, CUT]], STONE, 28); return B.done(); })();
      const disc = m => { const B = B0(); lathe(B, [[-0.04, 0.1, CUT], [-0.045, 0.85, m], [-0.03, 0.97, m], [-0.03, 0.97, RGOLD], [0, 1.0, RGOLD], [0.03, 0.97, RGOLD], [0.03, 0.97, m], [0.045, 0.85, m], [0.04, 0.1, CUT], [0.04, 0.1, RGOLD], [-0.04, 0.1, RGOLD]], m, 36); return B.done(); };
      out.disc = disc(STONE); out.discK = disc(SEAM);
      out.core = (() => { const B = B0(); B.sph([0, 0, 0], 0.16, CORE, 16); B.tor([0, 0, 0], 0.27, 0.014, RGOLD, { seg: 32, rseg: 5 }); return B.done(); })();
      return out; },
    pose(ph) { const parts = [P_('base')], bob = 0.05 * W2(ph), RS = [0.66, 0.74, 0.58, 0.7, 0.5], ZS = [0.62, 1.0, 1.42, 1.98, 2.36], cores = [];
      for (let i = 0; i < 5; i++) { const a = i * 1.37 + ph * TAU * (i % 2 ? 1 : -1), r = 0.1 + 0.03 * i, z = ZS[i] + bob * (0.6 + i * 0.2), tl = 0.09 * Math.sin(ph * TAU + i * 1.9);
        parts.push(P_(i === 1 || i === 3 ? 'discK' : 'disc', [r * Math.cos(a), r * Math.sin(a) * 0.7, z], R3(tl, 0.06 * Math.cos(ph * TAU + i), i * 0.4), { s: RS[i], glow: 0.4 })); }
      const cz = 1.7 + bob * 1.3; parts.push(P_('core', [0, 0, cz], R3(0.5 + 0.1 * W2(ph), 0.2, ph * TAU), { glow: 1.1 + 0.4 * W2(ph * 2) })); cores.push([0, 0, cz, 0.55]);
      return { parts, cores, occ: [[0, 0, cz, 0.18], [0, 0, 1.0, 0.5], [0, 0, 1.98, 0.48]] }; },
    plain(c, u, E) { pl.drum(c, u, 0.46, 0.24, '#F3ECEA'); for (let i = 0; i < 5; i++) pl.disc(c, u, (i % 2 ? 0.1 : -0.1), [0.62, 1.0, 1.42, 1.98, 2.36][i], [0.66, 0.74, 0.58, 0.7, 0.5][i], '#F6F0EE', '#E8B4A6'); pl.orb(c, u, 0, 1.7, 0.18, E.glow); } };
  const MOB_R = 0.64, MOB_W = 0.21, MOB_Z = 1.14;
  const mobF = (u, v) => { const th = u * TAU, c = Math.cos(th / 2), s = Math.sin(th / 2), w = v * MOB_W; return [(MOB_R + w * c) * Math.cos(th), w * s, MOB_Z + (MOB_R + w * c) * Math.sin(th)]; };
  DEF.cxmobius = { el: 1, hp: 3, ext: [1.0, 2.1], per: 8, mat: 'stone', fx: 'halo', yaw: 0.22,
    build(q) { const B0 = () => GLM.builder(q), out = {};
      out.band = (() => { const B = B0(); thick(B, mobF, Math.round(96 * q), 6, STONE, 0.032); const pts = []; for (let i = 0; i <= 2 * Math.round(64 * q); i++) { const t = i / Math.round(64 * q); pts.push(mobF(t % 1, t >= 1 ? -1 : 1)); } pts[pts.length - 1] = pts[0]; chain(B, pts, 0.036, RGOLD, 6, true); return B.done(); })();
      out.stand = (() => { const B = B0(); lathe(B, [[0, 0, STONE], [0, 0.52, STONE], [0.1, 0.52, STONE], [0.1, 0.52, RGOLD], [0.13, 0.48, RGOLD], [0.13, 0.4, CUT], [0.16, 0.12, CUT], [0.16, 0, CUT]], STONE, 28);
        for (const s of [-1, 1]) chain(B, [[s * 0.12, 0, 0.14], [s * 0.1, 0, 0.36], [s * 0.05, 0, MOB_Z - MOB_R - 0.02]], 0.03, RGOLD, 6); B.sph([0, 0, MOB_Z - MOB_R - 0.03], 0.06, RGOLD, 10); return B.done(); })();
      out.core = (() => { const B = B0(); B.sph([0, 0, 0], 0.12, CORE, 14); return B.done(); })();
      return out; },
    pose(ph) { const yaw = 0.34 * W2(ph), cz = MOB_Z + 0.06 * W2(ph * 2); return { parts: [P_('stand'), P_('band', [0, 0, 0], rz(yaw), { glow: 0.3 }), P_('core', [0, 0, cz], I3(), { glow: 1.2 + 0.3 * C2(ph) })], cores: [[0, 0, cz, 0.5]], occ: [[0, 0, cz, 0.13]] }; },
    plain(c, u, E) { pl.drum(c, u, 0.52, 0.16, '#F3ECEA'); c.save(); c.lineWidth = u * 0.16; c.strokeStyle = '#4A3040'; c.beginPath(); c.ellipse(0, -u * MOB_Z, u * 0.62, u * 0.62, 0, 0, TAU); c.stroke(); c.lineWidth = u * 0.12; c.strokeStyle = '#F6F0EE'; c.stroke(); c.lineWidth = u * 0.03; c.strokeStyle = '#E8A898'; c.beginPath(); c.ellipse(0, -u * MOB_Z, u * 0.22, u * 0.62, 0.5, 0, TAU); c.stroke(); c.restore(); pl.orb(c, u, 0, MOB_Z, 0.13, E.glow); } };
  const PRISMS = [[[0.02, 0, 1.15], [0.4, 0.2, 0.85], 2.2, 0], [[0, 0.05, 1.2], [-0.5, 0.15, 0.8], 1.9, 1], [[0.05, -0.05, 1.1], [0.1, -0.7, 0.62], 1.6, 2], [[-0.05, 0, 1.25], [-0.15, 0.35, -0.95], 1.4, 3], [[0.04, 0.02, 1.15], [0.75, -0.3, 0.3], 1.5, 4]];
  DEF.cxprism = { el: 1, hp: 3, ext: [1.4, 2.5], per: 9, mat: 'glass', fx: 'spectrum', yaw: 0.2,
    build(q) { const B0 = () => GLM.builder(q), out = {};
      out.base = (() => { const B = B0(); lathe(B, [[0, 0, STONE], [0, 0.5, STONE], [0.03, 0.53, STONE], [0.23, 0.53, STONE], [0.26, 0.5, STONE], [0.26, 0.5, RGOLD], [0.27, 0.38, RGOLD], [0.34, 0.36, RGOLD], [0.36, 0.3, RGOLD], [0.36, 0.3, CUT], [0.36, 0, CUT]], STONE, 6); return B.done(); })();
      out.prism = (() => { const B = B0(); B.prism([[0.2, 0], [-0.1, 0.17], [-0.1, -0.17]], -0.5, 0.5, PRISMG, { b: 0.015 }); return B.done(); })();
      out.core = (() => { const B = B0(); B.sph([0, 0, 0], 0.15, CORE, 14); return B.done(); })();
      return out; },
    pose(ph) { const yaw = 0.32 * W2(ph), Rw = rz(yaw), bob = 0.04 * W2(ph * 2), parts = [P_('base'), P_('core', [0, 0, 1.15 + bob], I3(), { glow: 1.3 + 0.3 * W2(ph * 3) })];
      for (const [o, d, L, k] of PRISMS) { const dd = mv(Rw, vnrm(d)); parts.push(P_('prism', vadd(mv(Rw, o), [0, 0, bob]), frameZ(dd), { sc: [1, 1, L], kind: k * 0.21 + 0.1, glow: 0.6, outline: false })); }
      return { parts, cores: [[0, 0, 1.15 + bob, 0.65]], yaw, occ: [] }; },
    plain(c, u, E) { pl.drum(c, u, 0.5, 0.3, '#F3ECEA'); c.save(); c.globalAlpha = 0.75; for (const [o, d, L] of PRISMS) { const x = o[0], z = o[2], dl = vnrm(d); c.strokeStyle = '#B8E0FF'; c.lineWidth = u * 0.2; c.beginPath(); c.moveTo(u * (x - dl[0] * L * 0.5), -u * (z - dl[2] * L * 0.5)); c.lineTo(u * (x + dl[0] * L * 0.5), -u * (z + dl[2] * L * 0.5)); c.stroke(); } c.restore(); pl.orb(c, u, 0, 1.0, 0.15, E.glow); } };
  const WIRE_Z = 1.48, WIRE_R = 0.66;
  DEF.cxwire = { el: 1, hp: 3, ext: [1.0, 2.3], per: 8, mat: 'iron', mix: 'stone', fx: 'halo', yaw: 0,
    build(q) { const B0 = () => GLM.builder(q), out = {};
      out.base = (() => { const B = B0(); lathe(B, [[0, 0.24, CUT], [0, 0.5, STONE], [0.08, 0.52, STONE], [0.12, 0.46, STONE], [0.12, 0.46, RGOLD], [0.14, 0.4, RGOLD], [0.14, 0.24, RGOLD]], STONE, 30);
        for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5; chain(B, [[0.36 * Math.cos(a), 0.36 * Math.sin(a), 0.12], [0.3 * Math.cos(a), 0.3 * Math.sin(a), 0.5], [0.12 * Math.cos(a), 0.12 * Math.sin(a), WIRE_Z - WIRE_R + 0.02]], 0.028, RGOLD, 6); } return B.done(); })();
      out.sphere = (() => { const B = B0(), R = WIRE_R;
        for (let i = 0; i < 6; i++) { B.push(rz(i / 6 * PI).x, rz(i / 6 * PI).y, [0, 0, 1], [0, 0, 0]); B.torX([0, 0, 0], R, 0.017, WIRE, { seg: 56, rseg: 5 }); B.pop(); }
        for (const z of [-0.55, -0.3, 0, 0.3, 0.55]) B.tor([0, 0, z * R], R * Math.sqrt(1 - z * z), z === 0 ? 0.026 : 0.015, z === 0 ? RGOLD : WIRE, { seg: 56, rseg: 5 });
        for (const z of [-1, 1]) B.sph([0, 0, z * R], 0.04, RGOLD, 8); return B.done(); })();
      out.core = (() => { const B = B0(); B.sph([0, 0, 0], 0.2, CORE, 16); B.tor([0, 0, 0], 0.3, 0.012, RGOLD, { seg: 36, rseg: 4 }); return B.done(); })();
      return out; },
    pose(ph) { const Rs = mm(rx(0.34), rz(ph * PI / 6)), g = 1.15 + 0.4 * W2(ph * 2); return { parts: [P_('base'), P_('sphere', [0, 0, WIRE_Z], Rs, { glow: 0.5 }), P_('core', [0, 0, WIRE_Z], R3(0.9, 0.3, -ph * TAU), { glow: g })], cores: [[0, 0, WIRE_Z, 0.7]], occ: [[0, 0, WIRE_Z, 0.21]] }; },
    plain(c, u, E) { pl.drum(c, u, 0.5, 0.14, '#F3ECEA'); c.save(); c.strokeStyle = '#E8B070'; c.lineWidth = Math.max(1, u * 0.04); for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(0, -u * WIRE_Z, u * WIRE_R * Math.abs(Math.cos(i * 0.8)) + 1, u * WIRE_R, 0, 0, TAU); c.stroke(); } c.beginPath(); c.ellipse(0, -u * WIRE_Z, u * WIRE_R, u * WIRE_R * 0.35, 0, 0, TAU); c.stroke(); c.restore(); pl.orb(c, u, 0, WIRE_Z, 0.2, E.glow); } };
  DEF.cxcolumn = { el: 1, hp: 4, tall: 1, ext: [1.1, 3.2], per: 8, mat: 'stone', fx: 'seams', yaw: 0.35,
    build(q) { const B0 = () => GLM.builder(q), out = {};
      out.plinth = (() => { const B = B0(); B.box([0, 0, 0.13], [0.5, 0.5, 0.13], 0.04, STONE); B.box([0, 0, 0.29], [0.42, 0.42, 0.03], 0.012, RGOLD); return B.done(); })();
      out.drum = (() => { const B = B0(); B.tube([0, 0, -0.24], [0, 0, 0.24], 0.31, 0.3, STONE, { seg: 28, cap0: 'flat', cap1: 'flat', capM: CUT }); return B.done(); })();
      out.cap = (() => { const B = B0(); B.box([0, 0, 0], [0.4, 0.4, 0.06], 0.02, RGOLD); B.box([0, 0, 0.1], [0.3, 0.3, 0.05], 0.02, STONE); return B.done(); })();
      return out; },
    pose(ph) { const parts = [P_('plinth')], lean = 0.16, ax = [Math.sin(lean), 0, Math.cos(lean)], cores = [];
      let z = 0.32 + 0.26; for (let i = 0; i < 5; i++) { const sl = (i % 2 ? 1 : -1) * (0.1 + 0.02 * i) + 0.05 * Math.sin(ph * TAU + i * 1.2), c0 = vadd(vmul(ax, z - 0.32), [sl, 0.02 * Math.cos(ph * TAU + i), 0.32]);
        parts.push(P_('drum', c0, mm(ry(lean), rz(i * 0.7)), { glow: 0.65 + 0.35 * Math.sin(ph * TAU * 2 + i) })); if (i) cores.push([c0[0], c0[1], c0[2] - 0.27, 0.3]); z += 0.54; }
      const top = vadd(vmul(ax, z - 0.32 - 0.22), [0.06 * W2(ph), 0, 0.32]); parts.push(P_('cap', top, mm(ry(lean + 0.05 * W2(ph)), rz(0.3))));
      return { parts, cores, occ: [] }; },
    plain(c, u, E) { c.save(); c.fillStyle = '#EFE6E4'; c.strokeStyle = '#4A3040'; c.lineWidth = Math.max(1, u * 0.04); c.fillRect(-u * 0.5, -u * 0.3, u, u * 0.3); c.strokeRect(-u * 0.5, -u * 0.3, u, u * 0.3);
      for (let i = 0; i < 5; i++) { const x = (i % 2 ? 1 : -1) * 0.12 + i * 0.09, y = 0.32 + i * 0.54; c.fillStyle = '#F6F0EE'; c.fillRect(u * (x - 0.3), -u * (y + 0.5), u * 0.6, u * 0.48); c.strokeRect(u * (x - 0.3), -u * (y + 0.5), u * 0.6, u * 0.48); c.fillStyle = E.glow; c.fillRect(u * (x - 0.3), -u * (y + 0.02), u * 0.6, u * 0.04); } c.restore(); } };
  /* ---- DARK ---- */
  DEF.cxmono = { el: 2, hp: 4, tall: 1, ext: [1.0, 3.1], per: 8, mat: 'glass', mix: 'stone', fx: 'void', yaw: 0.4,
    build(q) { const B0 = () => GLM.builder(q), out = {};
      out.base = (() => { const B = B0(); B.box([0, 0, 0.09], [0.52, 0.3, 0.09], 0.04, STONE); B.box([0.32, 0.05, 0.2], [0.16, 0.14, 0.08], 0.03, SEAM); B.box([-0.3, -0.06, 0.18], [0.14, 0.12, 0.06], 0.03, STONE); B.box([0, 0, 0.19], [0.36, 0.16, 0.015], 0.006, VSILV); return B.done(); })();
      out.slab = (() => { const B = B0(), w = 0.42, d = 0.16, h = 2.5, sw = 0.09, z0 = 0.5, z1 = 2.05;
        B.box([-(sw + (w - sw) / 2), 0, h / 2], [(w - sw) / 2, d, h / 2], 0.03, STONE); B.box([sw + (w - sw) / 2, 0, h / 2], [(w - sw) / 2, d, h / 2], 0.03, STONE);
        B.box([0, 0, z0 / 2], [sw + 0.01, d, z0 / 2], 0.02, STONE); B.box([0, 0, (z1 + h) / 2], [sw + 0.01, d, (h - z1) / 2], 0.02, STONE);
        B.box([0, 0, (z0 + z1) / 2], [sw, d * 0.55, (z1 - z0) / 2], 0, VOID);
        for (const s of [-1, 1]) B.box([s * (sw + 0.008), -d - 0.004, (z0 + z1) / 2], [0.012, 0.006, (z1 - z0) / 2 + 0.01], 0.004, VSILV);
        B.box([0, -d - 0.004, z1 + 0.012], [sw + 0.02, 0.006, 0.012], 0.004, VSILV); B.box([0, -d - 0.004, z0 - 0.012], [sw + 0.02, 0.006, 0.012], 0.004, VSILV); return B.done(); })();
      return out; },
    pose(ph) { const z = 0.3 + 0.07 * W2(ph), R = R3(0.03 * W2(ph), 0.05 + 0.02 * C2(ph), 0.08 * W2(ph)); return { parts: [P_('base'), P_('slab', [0, 0, z], R, { glow: 0.9 + 0.4 * W2(ph * 2), kind: 0.3 })], cores: [[0, -0.05, z + 1.28, 0.75]], occ: [] }; },
    plain(c, u, E) { c.save(); c.fillStyle = '#1A1428'; c.strokeStyle = '#8E78D8'; c.lineWidth = Math.max(1, u * 0.04); c.fillRect(-u * 0.5, -u * 0.18, u, u * 0.18); c.fillRect(-u * 0.42, -u * 2.8, u * 0.84, u * 2.5); c.strokeRect(-u * 0.42, -u * 2.8, u * 0.84, u * 2.5); c.fillStyle = E.glow; c.fillRect(-u * 0.09, -u * 2.35, u * 0.18, u * 1.55); c.fillStyle = '#FFFFFF'; for (let i = 0; i < 5; i++) c.fillRect(-u * 0.04 + (i % 2) * u * 0.06, -u * (0.9 + i * 0.3), 2, 2); c.restore(); } };
  const TOR_Z = 1.12;
  DEF.cxtorus = { el: 2, hp: 3, ext: [1.0, 2.1], per: 8, mat: 'glass', mix: 'stone', fx: 'void', yaw: 0.5,
    build(q) { const B0 = () => GLM.builder(q), out = {};
      out.stand = (() => { const B = B0(); lathe(B, [[0, 0, STONE], [0, 0.44, STONE], [0.1, 0.44, STONE], [0.1, 0.44, VSILV], [0.13, 0.4, VSILV], [0.13, 0.3, STONE], [0.16, 0.22, STONE], [0.16, 0, STONE]], STONE, 28);
        for (const s of [-1, 1]) chain(B, [[s * 0.2, 0, 0.14], [s * 0.3, 0, 0.3], [s * 0.26, 0, 0.42]], 0.032, VSILV, 6); return B.done(); })();
      out.torus = (() => { const B = B0(); B.torY([0, 0, 0], 0.6, 0.22, STONE, { seg: 48, rseg: 18 }); B.ell([0, 0, 0], [0.41, 0.025, 0.41], VOID, { seg: 32, rings: 8 });
        for (const a of [0.5, PI - 0.5]) { const c0 = [0.6 * Math.cos(a), 0, 0.6 * Math.sin(a)], t = [-Math.sin(a), 0, Math.cos(a)]; B.push(vcross([0, 1, 0], t), [0, 1, 0], t, c0); B.tor([0, 0, 0], 0.228, 0.018, VSILV, { seg: 24, rseg: 5 }); B.pop(); }
        return B.done(); })();
      return out; },
    pose(ph) { const yaw = 0.32 * W2(ph), z = TOR_Z + 0.04 * W2(ph * 2); return { parts: [P_('stand'), P_('torus', [0, 0, z], mm(rz(yaw), rx(0.06 * C2(ph))), { glow: 0.9, kind: 0.7 })], cores: [[0, 0, z, 0.65]], occ: [] }; },
    plain(c, u, E) { pl.drum(c, u, 0.44, 0.22, '#1A1428'); c.save(); c.lineWidth = u * 0.42; c.strokeStyle = '#120C1E'; c.beginPath(); c.ellipse(0, -u * TOR_Z, u * 0.6, u * 0.6, 0, 0, TAU); c.stroke(); c.lineWidth = Math.max(1, u * 0.04); c.strokeStyle = '#8E78D8'; c.beginPath(); c.ellipse(0, -u * TOR_Z, u * 0.82, u * 0.82, 0, 0, TAU); c.stroke(); c.fillStyle = '#05030A'; c.beginPath(); c.ellipse(0, -u * TOR_Z, u * 0.38, u * 0.38, 0, 0, TAU); c.fill(); c.fillStyle = E.hi; for (let i = 0; i < 6; i++) c.fillRect(u * (Math.cos(i * 2.3) * 0.25), -u * (TOR_Z + Math.sin(i * 1.7) * 0.25), 2, 2); c.restore(); } };
  const SH_Z = 1.42;
  DEF.cxshards = { el: 2, hp: 3, ext: [1.2, 2.3], per: 9, mat: 'glass', mix: 'stone', fx: 'void', yaw: 0,
    build(q) { const B0 = () => GLM.builder(q), out = {};
      out.base = (() => { const B = B0(); lathe(B, [[0, 0, STONE], [0, 0.44, STONE], [0.08, 0.44, STONE], [0.12, 0.3, STONE], [0.5, 0.13, STONE], [0.5, 0.13, VSILV], [0.58, 0.16, VSILV], [0.62, 0.1, VSILV], [0.62, 0.1, STONE], [0.68, 0.02, STONE]], STONE, 26); return B.done(); })();
      out.core = (() => { const B = B0(); B.sph([0, 0, 0], 0.36, SEAM, 24); B.tor([0, 0, 0], 0.46, 0.022, VSILV, { seg: 40, rseg: 5 }); return B.done(); })();
      out.shard = (() => { const B = B0(); B.crystal([-0.2, 0, 0], [0.22, 0, 0], 0.07, BGLASS, { n: 5, belly: 0.35, thin: 0.55, seed: 2, base: 0.3 }); return B.done(); })();
      return out; },
    pose(ph) { const parts = [P_('base'), P_('core', [0, 0, SH_Z + 0.05 * W2(ph)], rz(ph * TAU / 3), { glow: 1.0 + 0.4 * W2(ph * 3) })];
      for (let k = 0; k < 3; k++) { const Rr = R3(0.35 + k * 0.75, 0.25 * (k - 1), k * 1.3), rad = 0.68 + 0.13 * k;
        for (let j = 0; j < 3; j++) { const a = TAU * (j / 3 + ph / 3) * (k % 2 ? -1 : 1) + k * 1.1, pos = mv(Rr, [rad * Math.cos(a), rad * Math.sin(a), 0]), tan = mv(Rr, [-Math.sin(a), Math.cos(a), 0]);
          const F = frameZ(tan), R = M3(F.z, F.x, F.y); parts.push(P_('shard', vadd(pos, [0, 0, SH_Z]), mm(R, rx(a * 0.7 + j)), { s: 1.7 - 0.2 * k, glow: 0.8, kind: k * 3 + j })); } }
      return { parts, cores: [[0, 0, SH_Z, 0.7]], occ: [[0, 0, SH_Z, 0.36]] }; },
    plain(c, u, E) { pl.drum(c, u, 0.44, 0.13, '#1A1428'); c.save(); c.fillStyle = '#1A1428'; c.beginPath(); c.moveTo(-u * 0.12, -u * 0.13); c.lineTo(-u * 0.04, -u * 1.0); c.lineTo(u * 0.04, -u * 1.0); c.lineTo(u * 0.12, -u * 0.13); c.fill(); c.strokeStyle = '#6A58A8'; c.lineWidth = Math.max(1, u * 0.03); for (let k = 0; k < 3; k++) { c.beginPath(); c.ellipse(0, -u * SH_Z, u * (0.6 + 0.12 * k), u * (0.2 + 0.12 * k), k * 0.7, 0, TAU); c.stroke(); } c.restore(); pl.orb(c, u, 0, SH_Z, 0.3, '#2A1E44'); pl.orb(c, u, 0, SH_Z, 0.12, E.glow); } };
  const MELT = [[0.18, 0.12, 0.6], [-0.2, 0.05, 0.85], [0.02, -0.18, 0.5], [-0.05, 0.2, 0.72], [0.22, -0.15, 0.4], [-0.25, -0.2, 0.55]];
  DEF.cxmelt = { el: 2, hp: 3, ext: [1.0, 2.3], per: 7, mat: 'glass', mix: 'stone', fx: 'void', yaw: 0.6,
    build(q) { const B0 = () => GLM.builder(q), out = {};
      out.pool = (() => { const B = B0(); B.ell([0, 0, 0.02], [0.5, 0.42, 0.05], STONE, { seg: 28, rings: 6, th1: PI / 2 }); B.tor([0, 0, 0.015], 0.5, 0.02, VSILV, { seg: 40, rseg: 5 }); return B.done(); })();
      out.cube = (() => { const B = B0(); B.box([0, 0, 0], [0.34, 0.34, 0.34], 0.07, STONE); for (const [x, y] of MELT) B.ell([x, y, 0.34], [0.1, 0.1, 0.05], STONE, { seg: 12, rings: 4, th1: PI / 2 }); return B.done(); })();
      out.drip = (() => { const B = B0(); B.tube([0, 0, 0], [0, 0, 1], 0.075, 0.032, STONE, { seg: 10, cap0: false, cap1: 'round' }); return B.done(); })();
      out.bead = (() => { const B = B0(); B.ell([0, 0, 0], [0.05, 0.05, 0.075], CORE, { seg: 10, rings: 6 }); return B.done(); })();
      return out; },
    pose(ph) { const cz = 0.95 + 0.06 * W2(ph), Rc = mm(rz(0.5 + 0.12 * W2(ph)), rx(0.08)), parts = [P_('pool'), P_('cube', [0, 0, cz], Rc, { glow: 0.3 })], cores = [];
      MELT.forEach(([x, y, l], i) => { const L = l * (0.82 + 0.18 * Math.sin(ph * TAU + i * 1.3)), b = mv(Rc, [x, y, 0.36]), top = vadd([0, 0, cz], b), up = mv(Rc, [0, 0, 1]);
        parts.push(P_('drip', top, frameZ(up), { sc: [1, 1, L] }));
        const u = (ph + i / MELT.length) % 1, bz = L + 0.12 + u * 0.7, s = Math.sin(u * PI); if (s > 0.08) { parts.push(P_('bead', vadd(top, vmul(up, bz)), I3(), { s: 0.6 + 0.6 * s, glow: 1.2 })); if (i < 3) cores.push([top[0] + up[0] * bz, top[1] + up[1] * bz, top[2] + up[2] * bz, 0.22 * s]); }
        parts.push(P_('bead', vadd(top, vmul(up, L + 0.02)), I3(), { s: 0.7, glow: 0.9 })); });
      cores.push([0, 0, cz + 0.45, 0.55]); return { parts, cores, occ: [[0, 0, cz, 0.4]] }; },
    plain(c, u, E) { pl.drum(c, u, 0.5, 0.05, '#1A1428'); c.save(); c.fillStyle = '#120C1E'; c.strokeStyle = '#8E78D8'; c.lineWidth = Math.max(1, u * 0.04); c.fillRect(-u * 0.34, -u * 1.3, u * 0.68, u * 0.68); c.strokeRect(-u * 0.34, -u * 1.3, u * 0.68, u * 0.68); for (const [x, , l] of MELT) { c.fillStyle = '#120C1E'; c.fillRect(u * (x - 0.05), -u * (1.3 + l), u * 0.1, u * l); c.fillStyle = E.glow; c.beginPath(); c.arc(u * x, -u * (1.3 + l + 0.05), u * 0.05, 0, TAU); c.fill(); } c.restore(); } };
  const NEEDLES = (() => { const R = R1(71), out = []; for (let i = 0; i < 11; i++) { const a = i * 2.39996, z = 0.95 - (i / 11) * 1.5, r = Math.sqrt(Math.max(0, 1 - z * z)), d = vnrm([r * Math.cos(a), r * Math.sin(a), z * 0.9 + 0.15]); out.push([d, 0.75 + R() * 0.6, 0.3 + R() * 0.25, 0.06 + R() * 0.03]); }
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.3; out.push([vnrm([Math.cos(a), Math.sin(a), 0.05]), 0.9, 0.9, 0.05, [0.25 * Math.cos(a + 1.6), 0.25 * Math.sin(a + 1.6), 0.25 * ((i % 2) * 2 - 1)]]); } return out; })();
  const ND_Z = 1.2;
  DEF.cxneedle = { el: 2, hp: 3, ext: [1.4, 2.4], per: 9, mat: 'glass', mix: 'stone', fx: 'void', yaw: 0,
    build(q) { const B0 = () => GLM.builder(q), out = {};
      out.base = (() => { const B = B0(); B.ell([0, 0, 0.12], [0.42, 0.36, 0.2], STONE, { seg: 18, rings: 8 }); B.ell([0.2, 0.1, 0.2], [0.2, 0.18, 0.18], SEAM, { seg: 12, rings: 6 }); B.tube([0, 0, 0.25], [0, 0, ND_Z - 0.1], 0.07, 0.03, STONE, { seg: 8 }); return B.done(); })();
      out.burst = (() => { const B = B0(); for (const [d, L, Lb, r, off] of NEEDLES) { const o = off || [0, 0, 0]; B.crystal(vsub(o, vmul(d, Lb)), vadd(o, vmul(d, L)), r, BGLASS, { n: 4, belly: 0.5, base: 0.15, thin: 1, seed: L * 7, jit: 0.05 }); } return B.done(); })();
      out.tips = (() => { const B = B0(); for (const [d, L, , , off] of NEEDLES) { const o = off || [0, 0, 0]; B.sph(vadd(o, vmul(d, L + 0.03)), 0.065, CORE, 8); } B.sph([0, 0, 0], 0.16, CORE, 12); return B.done(); })();
      return out; },
    pose(ph) { const R = mm(rz(0.38 * W2(ph)), rx(0.06 * C2(ph))), z = ND_Z + 0.03 * W2(ph * 2); return { parts: [P_('base'), P_('tips', [0, 0, z], R, { glow: 0.9 + 0.5 * W2(ph * 3) }), P_('burst', [0, 0, z], R, { glow: 0.9, kind: 0.4 })], cores: [[0, 0, z, 0.55]], occ: [] }; },
    plain(c, u, E) { pl.drum(c, u, 0.42, 0.24, '#1A1428'); c.save(); c.lineCap = 'round'; for (const [d, L, Lb] of NEEDLES) { c.strokeStyle = '#2A2140'; c.lineWidth = Math.max(1.5, u * 0.06); c.beginPath(); c.moveTo(-u * d[0] * Lb, -u * (ND_Z - d[2] * Lb)); c.lineTo(u * d[0] * L, -u * (ND_Z + d[2] * L)); c.stroke(); c.fillStyle = E.glow; c.beginPath(); c.arc(u * d[0] * L, -u * (ND_Z + d[2] * L), u * 0.05, 0, TAU); c.fill(); } c.restore(); } };
  /* ---- THUNDER ---- */
  const COIL = [[0.62, 0.5], [0.88, 0.44], [1.14, 0.38], [1.4, 0.32], [1.66, 0.27], [1.92, 0.22]];
  DEF.cxcoil = { el: 3, hp: 4, tall: 1, ext: [1.0, 2.9], per: 6, mat: 'iron', mix: 'stone', fx: 'arcs', yaw: 0,
    build(q) { const B0 = () => GLM.builder(q), out = {};
      out.base = (() => { const B = B0(); lathe(B, [[0, 0, STONE], [0, 0.52, STONE], [0.06, 0.54, STONE], [0.06, 0.54, BRASS], [0.12, 0.52, BRASS], [0.12, 0.5, STONE], [0.3, 0.45, STONE], [0.34, 0.36, STONE], [0.36, 0.2, CUT], [0.36, 0, CUT]], STONE, 28);
        B.tube([0, 0, 0.34], [0, 0, 2.3], 0.06, 0.05, COPPER, { seg: 12, cap0: false, cap1: 'flat' }); for (const [z] of COIL) lathe(B, [[z - 0.1, 0.06, STONE], [z - 0.1, 0.11, STONE], [z - 0.06, 0.12, STONE], [z - 0.06, 0.06, STONE]], STONE, 14);
        B.sph([0, 0, 2.42], 0.2, BRASS, 18); B.tor([0, 0, 2.42], 0.21, 0.02, COPPER, { seg: 28, rseg: 5 }); return B.done(); })();
      out.ring = (() => { const B = B0(); B.tor([0, 0, 0], 1, 0.085, COPPER, { seg: 40, rseg: 8 }); return B.done(); })();
      return out; },
    pose(ph) { const parts = [P_('base', [0, 0, 0], I3(), { glow: 0.6 })], arcs = [];
      COIL.forEach(([z, r], i) => { const zz = z + 0.03 * Math.sin(ph * TAU + i * 0.9); parts.push(P_('ring', [0, 0, zz], rz(ph * TAU + i), { s: r, glow: 0.4 })); arcs.push([r, zz]); });
      return { parts, cores: [[0, 0, 2.42, 0.6]], arcs, occ: [[0, 0, 2.42, 0.2]] }; },
    plain(c, u, E) { pl.drum(c, u, 0.52, 0.36, '#4A5262'); c.save(); c.fillStyle = '#C8743E'; c.fillRect(-u * 0.05, -u * 2.3, u * 0.1, u * 2.0); c.strokeStyle = '#D88850'; c.lineWidth = Math.max(1.5, u * 0.08); for (const [z, r] of COIL) { c.beginPath(); c.ellipse(0, -u * z, u * r, u * r * 0.32, 0, 0, TAU); c.stroke(); } c.restore(); pl.orb(c, u, 0, 2.42, 0.2, '#D8B060'); } };
  const OV_Z = 1.0;
  DEF.cxovoid = { el: 3, hp: 3, ext: [1.0, 1.9], per: 6, mat: 'stone', fx: 'crawl', yaw: 0,
    build(q) { const B0 = () => GLM.builder(q), out = {};
      out.stand = (() => { const B = B0(); lathe(B, [[0, 0, STONE], [0, 0.42, STONE], [0.08, 0.42, STONE], [0.1, 0.36, STONE], [0.1, 0.36, COPPER], [0.13, 0.32, COPPER], [0.13, 0, COPPER]], STONE, 26);
        B.tor([0, 0, 0.32], 0.3, 0.045, BRASS, { seg: 36, rseg: 7 }); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; B.tube([0.3 * Math.cos(a), 0.3 * Math.sin(a), 0.32], [0.2 * Math.cos(a), 0.2 * Math.sin(a), 0.52], 0.03, 0.025, BRASS, { seg: 6 }); } return B.done(); })();
      out.egg = (() => { const B = B0(); B.ell([0, 0, 0], [0.5, 0.5, 0.74], SEAM, { seg: 30, rings: 20 }); return B.done(); })();
      out.chip = (() => { const B = B0(); B.crystal([-0.1, 0, 0], [0.13, 0.02, 0], 0.08, SEAM, { n: 4, belly: 0.4, thin: 0.5, base: 0.8, seed: 3 }); return B.done(); })();
      return out; },
    pose(ph) { const parts = [P_('stand'), P_('egg', [0, 0, OV_Z + 0.02 * W2(ph)], mm(ry(0.06 * W2(ph)), rz(0.4)), { glow: 0.9 + 0.5 * W2(ph * 2) })], arcs = [];
      for (let j = 0; j < 3; j++) { const a = TAU * (j / 3 + ph / 3) + 0.4, p = [0.72 * Math.cos(a), 0.62 * Math.sin(a), OV_Z + 0.25 + 0.25 * Math.sin(a * 2)]; parts.push(P_('chip', p, R3(a, a * 0.7, a * 1.3), { glow: 0.9 })); arcs.push(p); }
      return { parts, cores: [[0, 0, OV_Z, 0.6]], chips: arcs, occ: [[0, 0, OV_Z, 0.45]] }; },
    plain(c, u, E) { pl.drum(c, u, 0.42, 0.34, '#4A5262'); c.save(); c.fillStyle = '#3A4250'; c.strokeStyle = '#1E2430'; c.lineWidth = Math.max(1, u * 0.04); c.beginPath(); c.ellipse(0, -u * OV_Z, u * 0.5, u * 0.72, 0, 0, TAU); c.fill(); c.stroke(); c.strokeStyle = E.glow; c.lineWidth = Math.max(1, u * 0.035); c.beginPath(); c.moveTo(-u * 0.2, -u * 1.5); c.lineTo(u * 0.05, -u * 1.1); c.lineTo(-u * 0.12, -u * 0.8); c.lineTo(u * 0.15, -u * 0.5); c.stroke(); c.restore(); } };
  DEF.cxcones = { el: 3, hp: 4, tall: 1, ext: [1.0, 2.9], per: 8, mat: 'stone', mix: 'iron', fx: 'tip', yaw: 0.3,
    build(q) { const B0 = () => GLM.builder(q), out = {};
      out.base = (() => { const B = B0(); lathe(B, [[0, 0, STONE], [0, 0.56, STONE], [0.05, 0.58, STONE], [0.05, 0.58, COPPER], [0.09, 0.56, COPPER], [0.09, 0.5, STONE], [0.12, 0.44, STONE], [0.12, 0, STONE]], STONE, 30);
        lathe(B, [[0.12, 0.44, STONE], [0.14, 0.44, STONE], [0.14, 0.44, COPPER], [0.18, 0.41, COPPER], [0.18, 0.4, STONE], [1.02, 0.012, STONE], [1.04, 0, STONE]], STONE, 30); return B.done(); })();
      out.down = (() => { const B = B0(); lathe(B, [[0, 0, STONE], [0.02, 0.012, STONE], [0.7, 0.34, STONE], [0.7, 0.34, COPPER], [0.74, 0.36, COPPER], [0.78, 0.33, COPPER], [0.78, 0.33, STONE], [0.8, 0.28, STONE], [0.8, 0, STONE]], STONE, 30); return B.done(); })();
      out.up = (() => { const B = B0(); lathe(B, [[0, 0, STONE], [0, 0.27, STONE], [0.04, 0.29, COPPER], [0.08, 0.27, COPPER], [0.08, 0.26, STONE], [0.66, 0.01, STONE], [0.68, 0, STONE]], STONE, 28); B.sph([0, 0, 0.74], 0.09, BRASS, 12); return B.done(); })();
      return out; },
    pose(ph) { const tipA = [0, 0, 1.04], a1 = 0.07 * W2(ph), b1 = 0.05 * C2(ph), R1m = mm(rx(a1), ry(b1)), topB = vadd(tipA, mv(R1m, [0, 0, 0.8])), a2 = 0.08 * W2(ph + 0.3), R2m = mm(R1m, mm(rx(a2), ry(-0.04 * C2(ph + 0.2))));
      const ball = vadd(topB, mv(R2m, [0, 0, 0.74])); return { parts: [P_('base'), P_('down', tipA, R1m, { glow: 0.3 }), P_('up', topB, R2m, { glow: 0.5 })], cores: [[ball[0], ball[1], ball[2], 0.45], [tipA[0], tipA[1], tipA[2], 0.3]], occ: [] }; },
    plain(c, u, E) { c.save(); c.fillStyle = '#4A5262'; c.strokeStyle = '#1E2430'; c.lineWidth = Math.max(1, u * 0.04); const tri = (x0, y0, x1, y1, x2, y2) => { c.beginPath(); c.moveTo(u * x0, -u * y0); c.lineTo(u * x1, -u * y1); c.lineTo(u * x2, -u * y2); c.closePath(); c.fill(); c.stroke(); };
      tri(-0.44, 0.12, 0.44, 0.12, 0, 1.04); tri(-0.34, 1.82, 0.34, 1.82, 0, 1.04); tri(-0.27, 1.84, 0.27, 1.84, 0, 2.5); c.restore(); pl.orb(c, u, 0, 2.58, 0.1, '#D8B060'); } };
  const GY_Z = 1.48;
  DEF.cxgyro = { el: 3, hp: 3, ext: [1.1, 2.3], per: 8, mat: 'iron', mix: 'stone', fx: 'arcs2', yaw: 0.25,
    build(q) { const B0 = () => GLM.builder(q), out = {};
      out.base = (() => { const B = B0(); lathe(B, [[0, 0, STONE], [0, 0.46, STONE], [0.1, 0.46, STONE], [0.14, 0.38, STONE], [0.14, 0.38, BRASS], [0.18, 0.34, BRASS], [0.18, 0, BRASS]], STONE, 26); B.tube([0, 0, 0.16], [0, 0, GY_Z - 0.78], 0.05, 0.04, BRASS, { seg: 10, cap1: 'round' }); return B.done(); })();
      out.outer = (() => { const B = B0(); B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [0, 0, 0]); B.tor([0, 0, 0], 0.78, 0.045, BRASS, { seg: 56, rseg: 7, ph0: -1.25, ph1: 3.9 }); B.pop();
        for (const a of [-1.25, 3.9]) { const p = [0.78 * Math.cos(a), 0, 0.78 * Math.sin(a)]; B.crystal(p, vadd(p, [-0.08 * Math.sin(a) * (a < 0 ? -1 : 1), 0.02, 0.08 * Math.cos(a) * (a < 0 ? -1 : 1)]), 0.05, BRASS, { n: 4, seed: a }); }
        B.sph([0, 0, -0.78], 0.06, BRASS, 10); return B.done(); })();
      out.mid = (() => { const B = B0(); B.torX([0, 0, 0], 0.62, 0.035, BRASS, { seg: 48, rseg: 6 }); for (const s of [-1, 1]) B.sph([0, 0, s * 0.62], 0.045, COPPER, 8); return B.done(); })();
      out.inner = (() => { const B = B0(); B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [0, 0, 0]); B.tor([0, 0, 0], 0.47, 0.03, COPPER, { seg: 44, rseg: 6 }); B.pop(); for (const s of [-1, 1]) B.sph([s * 0.47, 0, 0], 0.04, BRASS, 8); return B.done(); })();
      out.disc = (() => { const B = B0(); B.push([1, 0, 0], [0, 0, 1], [0, -1, 0], [0, 0, 0]); lathe(B, [[-0.05, 0, CUT], [-0.05, 0.27, SEAM], [-0.03, 0.3, COPPER], [0.03, 0.3, COPPER], [0.05, 0.27, SEAM], [0.05, 0, CUT]], STONE, 32); B.pop(); B.tube([0, -0.08, 0], [0, 0.08, 0], 0.035, 0.035, BRASS, { seg: 8 }); return B.done(); })();
      return out; },
    pose(ph) { const c = [0, 0, GY_Z], Rm = rz(ph * PI), Ri = mm(Rm, rx(ph * PI)), Rd = mm(Ri, ry(ph * TAU * 2)); return { parts: [P_('base'), P_('outer', c, rz(0.2), {}), P_('mid', c, Rm), P_('inner', c, Ri), P_('disc', c, Rd, { glow: 0.9 + 0.4 * W2(ph * 2) })], cores: [[0, 0, GY_Z, 0.55]], gaps: [[0.78 * Math.cos(-1.25), 0, GY_Z + 0.78 * Math.sin(-1.25)], [0.78 * Math.cos(3.9), 0, GY_Z + 0.78 * Math.sin(3.9)]], occ: [[0, 0, GY_Z, 0.28]] }; },
    plain(c, u, E) { pl.drum(c, u, 0.46, 0.38, '#4A5262'); c.save(); c.fillStyle = '#C8A048'; c.fillRect(-u * 0.04, -u * (GY_Z - 0.7), u * 0.08, u * (GY_Z - 0.9)); c.strokeStyle = '#D8B060'; c.lineWidth = Math.max(1.5, u * 0.07); c.beginPath(); c.arc(0, -u * GY_Z, u * 0.78, 0.5, TAU - 0.4); c.stroke(); c.beginPath(); c.ellipse(0, -u * GY_Z, u * 0.25, u * 0.62, 0, 0, TAU); c.stroke(); c.strokeStyle = '#C8743E'; c.beginPath(); c.ellipse(0, -u * GY_Z, u * 0.47, u * 0.2, 0, 0, TAU); c.stroke(); c.restore(); pl.orb(c, u, 0, GY_Z, 0.28, '#3A4250'); } };
  const SPIKES = [[[0, 0, 0.3], [0.05, 0.02, 1.0], 1.6, 0.17], [[0.15, 0.05, 0.25], [0.55, 0.2, 0.8], 1.2, 0.13], [[-0.15, 0.05, 0.25], [-0.6, 0.1, 0.75], 1.25, 0.14], [[0.05, -0.12, 0.25], [0.2, -0.6, 0.75], 0.95, 0.12], [[-0.1, -0.1, 0.25], [-0.35, -0.5, 0.8], 0.85, 0.11], [[0.2, -0.05, 0.2], [0.9, -0.2, 0.4], 0.75, 0.1], [[-0.2, 0.1, 0.2], [-0.85, 0.35, 0.4], 0.7, 0.09]];
  DEF.cxspike = { el: 3, hp: 3, ext: [1.3, 2.0], per: 6, mat: 'crystal', mix: 'stone', fx: 'arcs3', yaw: 0.15,
    build(q) { const B0 = () => GLM.builder(q), out = {};
      out.rock = (() => { const B = B0(); B.ell([0, 0, 0.14], [0.52, 0.44, 0.26], STONE, { seg: 16, rings: 8 }); B.ell([0.3, 0.12, 0.1], [0.26, 0.22, 0.16], SEAM, { seg: 12, rings: 6 }); B.ell([-0.28, -0.12, 0.08], [0.22, 0.2, 0.14], STONE, { seg: 12, rings: 6 }); return B.done(); })();
      out.spikes = (() => { const B = B0(); SPIKES.forEach(([o, d, L, r], i) => B.crystal(o, vadd(o, vmul(vnrm(d), L)), r, CRYST, { n: 6, belly: 0.22, base: 0.75, seed: i * 1.7, jit: 0.12 })); return B.done(); })();
      return out; },
    pose(ph) { const R = rz(0.08 * W2(ph)), tips = SPIKES.map(([o, d, L]) => mv(R, vadd(o, vmul(vnrm(d), L)))); return { parts: [P_('rock', [0, 0, 0], R), P_('spikes', [0, 0, 0], R, { glow: 0.8 + 0.6 * Math.max(0, W2(ph * 2)), kind: 0.2 })], cores: [[0, 0, 0.75, 0.6]], tips, occ: [] }; },
    plain(c, u, E) { pl.drum(c, u, 0.5, 0.3, '#3A4250'); c.save(); for (const [o, d, L, r] of SPIKES) { const dn = vnrm(d); c.fillStyle = '#E8D890'; c.strokeStyle = '#5A5030'; c.lineWidth = Math.max(1, u * 0.03); c.beginPath(); c.moveTo(u * (o[0] - r), -u * o[2]); c.lineTo(u * (o[0] + dn[0] * L), -u * (o[2] + dn[2] * L)); c.lineTo(u * (o[0] + r), -u * o[2]); c.closePath(); c.fill(); c.stroke(); } c.restore(); } };
  /* ======================= (v487 ZP) FIFTEEN MORE: compound, nested, interlocking, several moving parts each =======================
     LIGHT    cxhalo    three nested halos (two marble rings turning on crossed axes, one precessing) round a pink core, pearls orbiting,
                        on a stepped dais
              cxlotus   a lotus of marble blades on a rose-gold stem: two whorls opening and closing and turning against each other
                        round a glowing heart (pearl inner blades)
              cxstair   a spiral of marble steps breathing round a glass column, beads of light rising up inside it (tall)
              cxorrery  a rose-gold orrery: glass prisms tumbling round a pink core on one ring, pearls on a tilted second ring
              cxknot    a trefoil knot of marble banded in rose gold, three beads of light running along it
     DARK     cxeclipse two obsidian discs sliding across a violet sun inside a silver corona of black-glass rays
              cxcage    a tesseract: a violet-silver cube frame balanced on its corner, a second turning inside it, a cracked
                        obsidian cube turning the other way inside that, a void of stars at the heart
              cxobelisk three black-pearl obelisks circling a void of stars, tips inward, rising and falling
              cxspiral  a nautilus horn of cracked obsidian wound in a spiral, violet-silver septa, rocking in its cradle
              cxphases  a silver hoop of black-pearl moons wheeling round a sphere of stars, a violet ring tilting across it
     THUNDER  cxtesla   twin slate pylons crowned with brass toroids, a charged brass ball shuttling between them
              cxdynamo  three meshing gears of brass and copper turning on a slate housing under a copper coil
              cxcloud   a slate storm cloud cracked with gold, crystal bolts hanging from it, arcs leaping down them
              cxpendul  three slate pendulums on copper wires swinging out of step under a brass gantry, sparks between them
              cxhelix   a copper double helix turning round a charged storm-crystal column (tall)
     Dark's set made readable on its black floor (v487): a brighter key and violet rim in its pictures, violet-silver edges, a lighter
     outline, a stronger inner glow, and a pale violet backlight laid under each one in the ground pass. */
  const NACRE = 1640.3;
  const gearPts = (R, n, d) => { const pts = [], w = TAU / n; for (let k = 0; k < n; k++) { const a = k * w; for (const [f, r] of [[-0.3, R - d], [-0.16, R], [0.16, R], [0.3, R - d]]) pts.push([r * Math.cos(a + f * w), r * Math.sin(a + f * w)]); } return pts; };
  const XZ = M3([1, 0, 0], [0, 0, 1], [0, -1, 0]);   /* (a frame whose z faces the viewer: things built in xy stand up in the xz plane) */
  /* ---- LIGHT ---- */
  const HA_Z = 1.5;
  DEF.cxhalo = { el: 1, hp: 4, ext: [1.2, 2.5], per: 9, mat: 'stone', mix: 'iron', fx: 'halo', yaw: 0.2,
    build(q) { const B0 = () => GLM.builder(q), out = {};
      out.dais = (() => { const B = B0(); lathe(B, [[0, 0, STONE], [0, 0.6, STONE], [0.12, 0.6, STONE], [0.12, 0.6, RGOLD], [0.14, 0.56, RGOLD], [0.14, 0.46, STONE], [0.25, 0.46, STONE], [0.25, 0.46, RGOLD], [0.27, 0.42, RGOLD], [0.27, 0.3, NACRE], [0.37, 0.3, NACRE], [0.37, 0.16, NACRE], [0.41, 0.12, NACRE], [0.41, 0, NACRE]], STONE, 30); return B.done(); })();
      const ring = (R, r, dash) => { const B = B0(); B.tor([0, 0, 0], R, r, STONE, { seg: 60, rseg: 10 }); for (let i = 0; i < dash; i++) { const a = i / dash * TAU; B.tor([0, 0, 0], R, r * 1.12, RGOLD, { seg: 8, rseg: 8, ph0: a, ph1: a + TAU / dash * 0.35 }); } return B.done(); };
      out.ringA = ring(0.72, 0.05, 6); out.ringB = ring(0.56, 0.042, 4); out.ringC = ring(0.42, 0.034, 6);
      out.core = (() => { const B = B0(); B.sph([0, 0, 0], 0.17, CORE, 18); B.tor([0, 0, 0], 0.24, 0.016, RGOLD, { seg: 32, rseg: 5 }); return B.done(); })();
      out.pearl = (() => { const B = B0(); B.sph([0, 0, 0], 0.075, NACRE, 12); return B.done(); })();
      return out; },
    pose(ph) { const c = [0, 0, HA_Z + 0.05 * W2(ph)], parts = [P_('dais'), P_('core', c, R3(0.6, 0, ph * TAU), { glow: 1.2 + 0.4 * W2(ph * 2) })];
      parts.push(P_('ringA', c, mm(rz(ph * PI), rx(PI / 2)), { glow: 0.3 })); parts.push(P_('ringB', c, mm(rx(0.55 * W2(ph)), ry(0.55 * C2(ph))), { glow: 0.3 })); parts.push(P_('ringC', c, mm(rz(-ph * PI + PI / 2), rx(PI / 2)), { glow: 0.3 }));
      for (let j = 0; j < 3; j++) { const a = TAU * (j / 3 + ph / 3); parts.push(P_('pearl', vadd(c, mv(rx(0.45), [0.92 * Math.cos(a), 0.92 * Math.sin(a), 0])), I3())); }
      return { parts, cores: [[c[0], c[1], c[2], 0.65]], occ: [[c[0], c[1], c[2], 0.18]] }; },
    plain(c, u, E) { pl.drum(c, u, 0.6, 0.3, '#F3ECEA'); c.save(); c.lineWidth = Math.max(1.5, u * 0.08); for (const [rx2, ry2, col] of [[0.72, 0.2, '#F6F0EE'], [0.2, 0.56, '#E8B4A6'], [0.42, 0.42, '#F6F0EE']]) { c.strokeStyle = col; c.beginPath(); c.ellipse(0, -u * HA_Z, u * rx2, u * ry2, 0, 0, TAU); c.stroke(); } c.restore(); pl.orb(c, u, 0, HA_Z, 0.17, E.glow); } };
  const LO_Z = 1.15;
  const petalF = (L, W, cup) => (u, v) => { const w = W * Math.sin(PI * Math.pow(u, 0.75)) * (1 - 0.15 * u); return [u * L, v * w, 0.18 * u * u * L + cup * v * v * w]; };
  DEF.cxlotus = { el: 1, hp: 3, ext: [1.4, 2.2], per: 8, mat: 'stone', fx: 'halo', yaw: 0,
    build(q) { const B0 = () => GLM.builder(q), out = {};
      out.base = (() => { const B = B0(); lathe(B, [[0, 0, STONE], [0, 0.42, STONE], [0.1, 0.42, STONE], [0.1, 0.42, RGOLD], [0.13, 0.38, RGOLD], [0.13, 0.2, STONE], [0.2, 0.14, STONE], [0.2, 0, STONE]], STONE, 26);
        chain(B, [[0, 0, 0.2], [0.04, 0, 0.5], [-0.02, 0, 0.8], [0, 0, LO_Z - 0.05]], 0.04, RGOLD, 8); B.tor([0, 0, LO_Z - 0.04], 0.11, 0.025, RGOLD, { seg: 24, rseg: 5 }); return B.done(); })();
      const petal = (L, W, m) => { const B = B0(), f = petalF(L, W, 0.35); thick(B, f, Math.round(14 * q) + 2, 6, m, 0.018); const pts = []; for (let i = 0; i <= 12; i++) pts.push(f(i / 12, 1)); for (let i = 11; i >= 0; i--) pts.push(f(i / 12, -1)); chain(B, pts, 0.016, RGOLD, 5); return B.done(); };
      out.outer = petal(0.78, 0.2, STONE); out.inner = petal(0.55, 0.16, NACRE);
      out.core = (() => { const B = B0(); B.sph([0, 0, 0], 0.13, CORE, 16); return B.done(); })();
      return out; },
    pose(ph) { const o = 0.5 + 0.5 * W2(ph), parts = [P_('base'), P_('core', [0, 0, LO_Z + 0.08], I3(), { glow: 1.0 + 0.8 * o })];
      for (let i = 0; i < 8; i++) parts.push(P_('outer', [0, 0, LO_Z], mm(rz(i / 8 * TAU + ph * TAU / 8), mm(rx(0), ry(-(0.15 + 0.55 * o)))), { glow: 0.3 }));
      for (let i = 0; i < 6; i++) parts.push(P_('inner', [0, 0, LO_Z + 0.02], mm(rz(i / 6 * TAU + PI / 6 - ph * TAU / 6), ry(-(0.85 + 0.45 * (1 - o)))), { glow: 0.5 }));
      return { parts, cores: [[0, 0, LO_Z + 0.1, 0.45 + 0.2 * o]], occ: [[0, 0, LO_Z + 0.08, 0.14]] }; },
    plain(c, u, E) { pl.drum(c, u, 0.42, 0.2, '#F3ECEA'); c.save(); c.strokeStyle = '#E8A898'; c.lineWidth = Math.max(1, u * 0.06); c.beginPath(); c.moveTo(0, -u * 0.2); c.lineTo(0, -u * LO_Z); c.stroke(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; c.fillStyle = '#F6F0EE'; c.strokeStyle = '#B08890'; c.beginPath(); c.ellipse(u * Math.cos(a) * 0.4, -u * (LO_Z + 0.12 + Math.sin(a) * 0.1), u * 0.36, u * 0.1, a, 0, TAU); c.fill(); c.stroke(); } c.restore(); pl.orb(c, u, 0, LO_Z + 0.1, 0.14, E.glow); } };
  DEF.cxstair = { el: 1, hp: 4, tall: 1, ext: [1.1, 3.0], per: 9, mat: 'stone', mix: 'glass', fx: 'seams', yaw: 0,
    build(q) { const B0 = () => GLM.builder(q), out = {};
      out.base = (() => { const B = B0(); lathe(B, [[0, 0, STONE], [0, 0.5, STONE], [0.1, 0.52, STONE], [0.1, 0.52, RGOLD], [0.13, 0.48, RGOLD], [0.13, 0.3, NACRE], [0.24, 0.26, NACRE], [0.24, 0, NACRE]], STONE, 30);
        B.sph([0, 0, 2.72], 0.1, RGOLD, 14); B.tor([0, 0, 2.6], 0.14, 0.03, RGOLD, { seg: 24, rseg: 5 }); return B.done(); })();
      out.col = (() => { const B = B0(); B.tube([0, 0, 0.24], [0, 0, 2.6], 0.13, 0.12, PRISMG, { seg: 16, cap0: false, cap1: 'flat' }); return B.done(); })();
      out.step = (() => { const B = B0(); B.box([0.2, 0, 0], [0.17, 0.09, 0.035], 0.02, STONE); B.box([0.36, 0, 0.012], [0.012, 0.09, 0.03], 0.006, RGOLD); return B.done(); })();
      out.bead = (() => { const B = B0(); B.sph([0, 0, 0], 0.07, CORE, 12); return B.done(); })();
      return out; },
    pose(ph) { const parts = [P_('base')], br = W2(ph), cores = [];
      for (let i = 0; i < 15; i++) { const a = i * (0.62 + 0.06 * br) + 0.3 * W2(ph + i / 15), z = 0.36 + i * 0.15; parts.push(P_('step', [0.11 * Math.cos(a), 0.11 * Math.sin(a), z], mm(rz(a), rx(0.06 * Math.sin(ph * TAU + i))), { s: 1 + 0.08 * Math.sin(ph * TAU * 2 + i * 0.7), glow: 0.3 })); }
      for (let j = 0; j < 3; j++) { const u = (ph + j / 3) % 1, z = 0.35 + u * 2.15, s = Math.sin(u * PI); parts.push(P_('bead', [0, 0, z], I3(), { s: 0.4 + 0.8 * s, glow: 1.3 })); cores.push([0, 0, z, 0.3 * s + 0.1]); }
      parts.push(P_('col', [0, 0, 0], I3(), { glow: 0.5, kind: 0.6, outline: false })); return { parts, cores, occ: [] }; },
    plain(c, u, E) { pl.drum(c, u, 0.5, 0.3, '#F3ECEA'); c.save(); c.fillStyle = 'rgba(200,230,255,.5)'; c.fillRect(-u * 0.12, -u * 2.6, u * 0.24, u * 2.3); for (let i = 0; i < 15; i++) { const a = i * 0.62, x = Math.cos(a) * 0.3; c.fillStyle = Math.sin(a) > 0 ? '#F6F0EE' : '#E0D4D4'; c.strokeStyle = '#8A6A70'; c.lineWidth = 1; c.fillRect(u * (x - 0.17), -u * (0.4 + i * 0.15), u * 0.34, u * 0.06); c.strokeRect(u * (x - 0.17), -u * (0.4 + i * 0.15), u * 0.34, u * 0.06); } c.restore(); pl.orb(c, u, 0, 1.4, 0.1, E.glow); } };
  const OR_Z = 1.45;
  DEF.cxorrery = { el: 1, hp: 3, ext: [1.3, 2.4], per: 9, mat: 'glass', mix: 'iron', fx: 'spectrum', yaw: 0.15,
    build(q) { const B0 = () => GLM.builder(q), out = {};
      out.base = (() => { const B = B0(); lathe(B, [[0, 0, STONE], [0, 0.46, STONE], [0.1, 0.46, STONE], [0.14, 0.34, NACRE], [0.4, 0.2, NACRE], [0.4, 0.2, RGOLD], [0.44, 0.24, RGOLD], [0.47, 0.2, RGOLD], [0.47, 0, RGOLD]], STONE, 28);
        chain(B, [[0, 0, 0.45], [0.05, 0, 0.8], [-0.1, 0, 1.0], [-0.32, 0, OR_Z - 0.62], [-0.55, 0, OR_Z - 0.38], [-0.72, 0, OR_Z - 0.03]], 0.035, RGOLD, 8);
        B.tor([0, 0, OR_Z], 0.74, 0.03, RGOLD, { seg: 64, rseg: 6 }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; B.sph([0.74 * Math.cos(a), 0.74 * Math.sin(a), OR_Z], 0.04, RGOLD, 6); } return B.done(); })();
      out.ring2 = (() => { const B = B0(); B.tor([0, 0, 0], 0.46, 0.022, RGOLD, { seg: 48, rseg: 5 }); return B.done(); })();
      out.core = (() => { const B = B0(); B.sph([0, 0, 0], 0.16, CORE, 16); return B.done(); })();
      out.prism = (() => { const B = B0(); B.prism([[0.1, 0], [-0.05, 0.087], [-0.05, -0.087]], -0.2, 0.2, PRISMG, { b: 0.012 }); return B.done(); })();
      out.pearl = (() => { const B = B0(); B.sph([0, 0, 0], 0.08, NACRE, 12); return B.done(); })();
      return out; },
    pose(ph) { const c = [0, 0, OR_Z], parts = [P_('base'), P_('core', c, I3(), { glow: 1.3 + 0.3 * W2(ph * 3) })], R2 = mm(rx(0.7), rz(-ph * PI));
      parts.push(P_('ring2', c, R2));
      for (let j = 0; j < 2; j++) { const a = j * PI; parts.push(P_('pearl', vadd(c, mv(R2, [0.46 * Math.cos(a), 0.46 * Math.sin(a), 0])), I3())); }
      for (let j = 0; j < 3; j++) { const a = TAU * (j / 3 + ph / 3), p = [0.74 * Math.cos(a), 0.74 * Math.sin(a), OR_Z + 0.16], tan = [-Math.sin(a), Math.cos(a), 0.4]; parts.push(P_('prism', p, mm(frameZ(tan), rz(ph * TAU / 3 + j)), { kind: j * 0.3, glow: 0.7, outline: false })); }
      return { parts, cores: [[0, 0, OR_Z, 0.6]], occ: [[0, 0, OR_Z, 0.17]] }; },
    plain(c, u, E) { pl.drum(c, u, 0.46, 0.2, '#F3ECEA'); c.save(); c.strokeStyle = '#E8B070'; c.lineWidth = Math.max(1.5, u * 0.05); c.beginPath(); c.ellipse(0, -u * OR_Z, u * 0.74, u * 0.26, 0, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(0, -u * 0.45); c.quadraticCurveTo(-u * 0.2, -u * 1.1, -u * 0.72, -u * OR_Z); c.stroke(); c.fillStyle = '#B8E0FF'; for (let j = 0; j < 3; j++) { const a = j / 3 * TAU; c.fillRect(u * (Math.cos(a) * 0.74 - 0.06), -u * (OR_Z + 0.1 + Math.sin(a) * 0.26), u * 0.12, u * 0.2); } c.restore(); pl.orb(c, u, 0, OR_Z, 0.16, E.glow); } };
  const KN_Z = 1.4, knot = t => [0.17 * (Math.sin(t) + 2 * Math.sin(2 * t)), 0.17 * (Math.cos(t) - 2 * Math.cos(2 * t)), -0.17 * Math.sin(3 * t)];
  DEF.cxknot = { el: 1, hp: 3, ext: [1.2, 2.3], per: 9, mat: 'stone', fx: 'halo', yaw: 0,
    build(q) { const B0 = () => GLM.builder(q), out = {};
      out.base = (() => { const B = B0(); lathe(B, [[0, 0, STONE], [0, 0.5, STONE], [0.08, 0.5, STONE], [0.08, 0.5, RGOLD], [0.11, 0.46, RGOLD], [0.11, 0.36, NACRE], [0.16, 0.3, NACRE], [0.16, 0, NACRE]], STONE, 28);
        for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5; chain(B, [[0.24 * Math.cos(a), 0.24 * Math.sin(a), 0.15], [0.18 * Math.cos(a), 0.18 * Math.sin(a), 0.55], [0.08 * Math.cos(a), 0.08 * Math.sin(a), KN_Z - 0.55]], 0.026, RGOLD, 6); } return B.done(); })();
      out.knot = (() => { const B = B0(), n = Math.round(90 * q); for (let i = 0; i < n; i++) { const a = knot(i / n * TAU), b = knot((i + 1) / n * TAU); B.tube(a, b, 0.085, 0.085, i % 15 < 2 ? RGOLD : STONE, { seg: 10, cap0: false, cap1: false }); } return B.done(); })();
      out.bead = (() => { const B = B0(); B.sph([0, 0, 0], 0.1, CORE, 12); return B.done(); })();
      return out; },
    pose(ph) { const R = mm(rz(0.3 * W2(ph)), rx(0.75)), c = [0, 0, KN_Z], parts = [P_('base'), P_('knot', c, R, { glow: 0.3 })], cores = [];
      for (let j = 0; j < 3; j++) { const p = vadd(c, mv(R, vmul(knot(TAU * (ph / 3 + j / 3)), 1.0))), q2 = vadd(p, mv(R, [0, 0, 0])); parts.push(P_('bead', q2, I3(), { glow: 1.3, s: 1.05 })); cores.push([q2[0], q2[1], q2[2], 0.3]); }
      cores.unshift([0, 0, KN_Z, 0.5]); return { parts, cores, occ: [] }; },
    plain(c, u, E) { pl.drum(c, u, 0.5, 0.16, '#F3ECEA'); c.save(); c.strokeStyle = '#F6F0EE'; c.lineWidth = u * 0.14; c.beginPath(); for (let i = 0; i <= 60; i++) { const p = knot(i / 60 * TAU); const x = u * p[0] * 1.0, y = -u * (KN_Z + p[1] * 0.55 + p[2] * 0.6); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); c.restore(); pl.orb(c, u, 0, KN_Z, 0.12, E.glow); } };
  /* ---- DARK ---- */
  const EC_Z = 1.5;
  DEF.cxeclipse = { el: 2, hp: 4, ext: [1.3, 2.5], per: 8, mat: 'glass', mix: 'stone', fx: 'void', yaw: 0.15,
    build(q) { const B0 = () => GLM.builder(q), out = {};
      out.stand = (() => { const B = B0(); lathe(B, [[0, 0, STONE], [0, 0.55, STONE], [0.1, 0.55, STONE], [0.1, 0.55, VSILV], [0.13, 0.5, VSILV], [0.13, 0.42, STONE], [0.22, 0.34, STONE], [0.22, 0, STONE]], STONE, 28);
        for (const s of [-1, 1]) chain(B, [[s * 0.18, 0, 0.2], [s * 0.42, 0, 0.55], [s * 0.66, 0, EC_Z - 0.45], [s * 0.7, 0, EC_Z]], 0.035, VSILV, 7); return B.done(); })();
      out.sun = (() => { const B = B0(); B.ell([0, 0, 0], [0.44, 0.05, 0.44], CORE, { seg: 32, rings: 8 }); B.torY([0, 0, 0], 0.56, 0.04, VSILV, { seg: 56, rseg: 7 }); B.torY([0, 0, 0], 0.7, 0.022, VSILV, { seg: 64, rseg: 5 }); return B.done(); })();
      out.rays = (() => { const B = B0(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, d = [Math.cos(a), 0, Math.sin(a)]; B.crystal(vmul(d, 0.6), vmul(d, 0.6 + (i % 2 ? 0.26 : 0.42)), 0.05, BGLASS, { n: 4, base: 0.4, seed: i, belly: 0.2 }); } return B.done(); })();
      out.disc = (() => { const B = B0(); B.push(XZ.x, XZ.y, XZ.z, [0, 0, 0]); lathe(B, [[-0.07, 0, STONE], [-0.07, 0.36, STONE], [-0.05, 0.4, VSILV], [0.05, 0.4, VSILV], [0.07, 0.36, STONE], [0.07, 0, STONE]], STONE, 36); B.pop(); return B.done(); })();
      return out; },
    pose(ph) { const c = [0, 0, EC_Z], s = W2(ph), parts = [P_('stand'), P_('sun', c, I3(), { glow: 1.5 + 0.5 * (1 - Math.abs(s)) }), P_('rays', c, rz(0), { glow: 1.0 })];
      { const a = ph * TAU / 6; parts[2].R = M3([Math.cos(a), 0, Math.sin(a)], [0, 1, 0], [-Math.sin(a), 0, Math.cos(a)]); }
      parts.push(P_('disc', [0.5 * s, -0.16, EC_Z + 0.05 * C2(ph)], I3(), { glow: 0.6 }), P_('disc', [-0.42 * s, 0.16, EC_Z - 0.04 * C2(ph)], I3(), { s: 0.85, glow: 0.6 }));
      return { parts, cores: [[0, 0, EC_Z, 0.8]], occ: [] }; },
    plain(c, u, E) { pl.drum(c, u, 0.55, 0.34, '#1A1428'); c.save(); c.strokeStyle = '#9C88D6'; c.lineWidth = Math.max(1.5, u * 0.06); c.beginPath(); c.arc(0, -u * EC_Z, u * 0.56, 0, TAU); c.stroke(); c.restore(); pl.orb(c, u, 0, EC_Z, 0.4, E.glow); c.save(); c.fillStyle = '#0A0612'; c.beginPath(); c.arc(u * 0.2, -u * EC_Z, u * 0.36, 0, TAU); c.fill(); c.restore(); } };
  const CG_Z = 1.3, CUBE_V = (() => { const v = []; for (let i = 0; i < 8; i++) v.push([i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1]); return v; })(), CUBE_E = (() => { const e = []; for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) { const d = (i ^ j); if (d === 1 || d === 2 || d === 4) e.push([i, j]); } return e; })();
  const ONC = (() => { const z = vnrm([1, 1, 1]), x = vnrm(vcross([0, 0, 1], z)), y = vcross(z, x); return M3([x[0], y[0], z[0]], [x[1], y[1], z[1]], [x[2], y[2], z[2]]); })();   /* (a cube stood on its corner: its diagonal (1,1,1) turned to z) */
  DEF.cxcage = { el: 2, hp: 4, ext: [1.2, 2.5], per: 9, mat: 'iron', mix: 'glass', fx: 'void', yaw: 0,
    build(q) { const B0 = () => GLM.builder(q), out = {};
      out.base = (() => { const B = B0(); lathe(B, [[0, 0, STONE], [0, 0.48, STONE], [0.08, 0.48, STONE], [0.08, 0.48, VSILV], [0.11, 0.44, VSILV], [0.11, 0.3, STONE], [0.2, 0.08, STONE], [0.24, 0, STONE]], STONE, 6); B.tube([0, 0, 0.22], [0, 0, CG_Z - 0.68], 0.035, 0.02, VSILV, { seg: 8, cap1: 'round' }); return B.done(); })();
      const frame = (h, r, m, bead) => { const B = B0(); for (const [i, j] of CUBE_E) B.tube(vmul(CUBE_V[i], h), vmul(CUBE_V[j], h), r, r, m, { seg: 7, cap0: false, cap1: false }); for (const v of CUBE_V) B.sph(vmul(v, h), r * (bead ? 1.9 : 1.4), bead || m, 8); return B.done(); };
      out.outer = frame(0.42, 0.028, VSILV); out.inner = frame(0.25, 0.022, VSILV, CORE);
      out.cube = (() => { const B = B0(); B.box([0, 0, 0], [0.12, 0.12, 0.12], 0.025, SEAM); return B.done(); })();
      out.voidS = (() => { const B = B0(); B.sph([0, 0, 0], 0.08, VOID, 14); return B.done(); })();
      return out; },
    pose(ph) { const c = [0, 0, CG_Z + 0.04 * W2(ph)], spin = a => mm(rz(a), ONC);
      return { parts: [P_('base'), P_('outer', c, spin(0.3 * W2(ph)), { glow: 0.8 }), P_('inner', c, spin(ph * TAU / 3), { glow: 1.4 }), P_('cube', c, spin(-ph * TAU / 3 + 0.4), { glow: 1.2 }), P_('voidS', vadd(c, [0, -0.2, 0.05]), I3(), { glow: 1, kind: 0.4 })], cores: [[c[0], c[1], c[2], 0.7]], occ: [] }; },
    plain(c, u, E) { pl.drum(c, u, 0.48, 0.3, '#1A1428'); c.save(); c.strokeStyle = '#B9A8E6'; c.lineWidth = Math.max(1, u * 0.04); for (const h of [0.7, 0.42]) { c.save(); c.translate(0, -u * CG_Z); c.rotate(PI / 4); c.strokeRect(-u * h / 1.41, -u * h / 1.41, u * h * 1.41, u * h * 1.41); c.restore(); } c.restore(); pl.orb(c, u, 0, CG_Z, 0.14, E.glow); } };
  const OB_Z = 1.4;
  DEF.cxobelisk = { el: 2, hp: 3, ext: [1.4, 2.5], per: 9, mat: 'glass', mix: 'stone', fx: 'void', yaw: 0,
    build(q) { const B0 = () => GLM.builder(q), out = {};
      out.base = (() => { const B = B0(); lathe(B, [[0, 0, STONE], [0, 0.62, STONE], [0.06, 0.64, VSILV], [0.12, 0.6, VSILV], [0.12, 0.5, STONE], [0.18, 0.3, STONE], [0.2, 0, STONE]], STONE, 30); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; B.crystal([0.4 * Math.cos(a), 0.4 * Math.sin(a), 0.16], [0.47 * Math.cos(a), 0.47 * Math.sin(a), 0.6], 0.05, VSILV, { n: 4, seed: i }); } return B.done(); })();
      out.ob = (() => { const B = B0(); lathe(B, [[0, 0, NACRE], [0, 0.11, NACRE], [0.1, 0.12, NACRE], [0.1, 0.12, VSILV], [0.15, 0.12, VSILV], [0.15, 0.115, NACRE], [0.72, 0.085, NACRE], [0.72, 0.085, VSILV], [0.76, 0.08, VSILV], [0.76, 0.08, NACRE], [0.98, 0, NACRE]], NACRE, 4); return B.done(); })();
      out.heart = (() => { const B = B0(); B.sph([0, 0, 0], 0.2, VOID, 20); B.tor([0, 0, 0], 0.27, 0.018, CORE, { seg: 36, rseg: 5 }); return B.done(); })();
      return out; },
    pose(ph) { const c = [0, 0, OB_Z], parts = [P_('base'), P_('heart', c, R3(0.9, 0.2, ph * TAU / 3), { glow: 1.2, kind: 0.9 })];
      for (let j = 0; j < 3; j++) { const a = TAU * (j / 3 + ph / 3), r = 0.66, bob = 0.12 * Math.sin(3 * a), p = [r * Math.cos(a), r * Math.sin(a), OB_Z + bob], dir = vnrm([-Math.cos(a), -Math.sin(a), 0.9 + 0.3 * Math.sin(3 * a)]);
        parts.push(P_('ob', vsub(p, vmul(dir, 0.45)), frameZ(dir), { glow: 0.7, s: 1.3 })); }
      return { parts, cores: [[0, 0, OB_Z, 0.75]], occ: [[0, 0, OB_Z, 0.2]] }; },
    plain(c, u, E) { pl.drum(c, u, 0.6, 0.3, '#1A1428'); c.save(); c.fillStyle = '#120C1E'; c.strokeStyle = '#B9A8E6'; c.lineWidth = Math.max(1, u * 0.03); for (const s of [-1, 0, 1]) { c.beginPath(); c.moveTo(u * (s * 0.6 - 0.1), -u * (OB_Z - 0.5 + Math.abs(s) * 0.1)); c.lineTo(u * s * 0.25, -u * (OB_Z + 0.4)); c.lineTo(u * (s * 0.6 + 0.1), -u * (OB_Z - 0.5 + Math.abs(s) * 0.1)); c.closePath(); c.fill(); c.stroke(); } c.restore(); pl.orb(c, u, 0, OB_Z, 0.2, E.glow); } };
  const SP_Z = 1.45, SPI = 3.2 * PI, spR = t => 0.07 * Math.exp(0.21 * t), spC = t => [spR(t) * Math.cos(t), 0, spR(t) * Math.sin(t)];
  DEF.cxspiral = { el: 2, hp: 4, ext: [1.3, 2.4], per: 9, mat: 'glass', mix: 'stone', fx: 'void', yaw: 0.35,
    build(q) { const B0 = () => GLM.builder(q), out = {};
      out.stand = (() => { const B = B0(); lathe(B, [[0, 0, STONE], [0, 0.5, STONE], [0.08, 0.5, STONE], [0.08, 0.5, VSILV], [0.11, 0.46, VSILV], [0.11, 0.32, STONE], [0.2, 0.22, STONE], [0.2, 0, STONE]], STONE, 26);
        for (const s of [-1, 1]) chain(B, [[s * 0.12, 0, 0.18], [s * 0.3, 0.05, 0.45], [s * 0.34, 0.1, 0.72]], 0.03, VSILV, 6); return B.done(); })();
      out.shell = (() => { const B = B0(), f = (u, v) => { const t = u * SPI + 0.4, c0 = spC(t), r = 0.42 * spR(t), ph = v * TAU, rad = [Math.cos(t), 0, Math.sin(t)]; return vadd(c0, vadd(vmul(rad, r * Math.cos(ph)), [0, r * Math.sin(ph), 0])); };
        B.surf(f, Math.round(80 * q), 14, (u, v) => (Math.abs(v - 0.5) < 0.12 ? NACRE : SEAM), { e: (u, v) => 0 });
        for (let k = 1; k < 9; k++) { const t = k / 9 * SPI + 0.4, c0 = spC(t), r = 0.42 * spR(t) * 1.04, tan = vnrm(vsub(spC(t + 0.01), c0)); B.push(vcross([0, 1, 0], tan), [0, 1, 0], tan, c0); B.tor([0, 0, 0], r, 0.012 + r * 0.06, VSILV, { seg: 20, rseg: 4 }); B.pop(); }
        const te = SPI + 0.4, ce = spC(te), re = 0.42 * spR(te); B.push([0, 1, 0], vcross(vnrm(vsub(spC(te + 0.01), ce)), [0, 1, 0]), vnrm(vsub(spC(te + 0.01), ce)), ce); B.ell([0, 0, 0], [re * 0.97, re * 0.97, 0.02], VOID, { seg: 24, rings: 4 }); B.pop(); return B.done(); })();
      return out; },
    pose(ph) { const R = mm(ry(0.3 * W2(ph)), rz(0.12 * C2(ph))); return { parts: [P_('stand'), P_('shell', [0, 0, SP_Z], R, { glow: 1.1 + 0.4 * W2(ph * 2), kind: 0.3 })], cores: [[0, 0, SP_Z, 0.7]], occ: [] }; },
    plain(c, u, E) { pl.drum(c, u, 0.5, 0.22, '#1A1428'); c.save(); c.strokeStyle = '#2A2140'; c.lineCap = 'round'; for (let i = 0; i < 40; i++) { const t = i / 40 * SPI + 0.4, p = spC(t), p2 = spC(t + SPI / 40); c.lineWidth = Math.max(1, u * 0.8 * spR(t)); c.beginPath(); c.moveTo(u * p[0], -u * (SP_Z + p[2])); c.lineTo(u * p2[0], -u * (SP_Z + p2[2])); c.stroke(); } c.restore(); pl.orb(c, u, 0, SP_Z, 0.12, E.glow); } };
  const PH_Z = 1.45;
  DEF.cxphases = { el: 2, hp: 3, ext: [1.2, 2.5], per: 9, mat: 'glass', mix: 'iron', fx: 'void', yaw: 0.2,
    build(q) { const B0 = () => GLM.builder(q), out = {};
      out.stand = (() => { const B = B0(); lathe(B, [[0, 0, STONE], [0, 0.5, STONE], [0.08, 0.5, STONE], [0.08, 0.5, VSILV], [0.11, 0.46, VSILV], [0.11, 0.3, STONE], [0.2, 0.22, STONE], [0.2, 0, STONE]], STONE, 26); chain(B, [[0, 0, 0.2], [0, 0, PH_Z - 0.78]], 0.05, VSILV, 8); return B.done(); })();
      out.hoop = (() => { const B = B0(); B.torY([0, 0, 0], 0.74, 0.03, VSILV, { seg: 64, rseg: 7 }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; B.sph([0.74 * Math.cos(a), 0, 0.74 * Math.sin(a)], 0.12, NACRE, 14); B.torY([0.74 * Math.cos(a), 0, 0.74 * Math.sin(a)], 0.135, 0.012, VSILV, { seg: 20, rseg: 4 }); } return B.done(); })();
      out.heart = (() => { const B = B0(); B.sph([0, 0, 0], 0.3, VOID, 22); return B.done(); })();
      out.band = (() => { const B = B0(); B.tor([0, 0, 0], 0.45, 0.025, CORE, { seg: 48, rseg: 5 }); B.tor([0, 0, 0], 0.5, 0.012, VSILV, { seg: 48, rseg: 4 }); return B.done(); })();
      return out; },
    pose(ph) { const c = [0, 0, PH_Z], a = ph * TAU / 8; return { parts: [P_('stand'), P_('heart', c, rz(ph * 0.5), { glow: 1.2, kind: 0.2 }), P_('hoop', c, M3([Math.cos(a), 0, Math.sin(a)], [0, 1, 0], [-Math.sin(a), 0, Math.cos(a)]), { glow: 0.7 }), P_('band', c, mm(rx(0.9 + 0.25 * W2(ph)), ry(0.3 * C2(ph))), { glow: 1.3 })], cores: [[0, 0, PH_Z, 0.85]], occ: [[0, 0, PH_Z, 0.3]] }; },
    plain(c, u, E) { pl.drum(c, u, 0.5, 0.3, '#1A1428'); c.save(); c.strokeStyle = '#B9A8E6'; c.lineWidth = Math.max(1, u * 0.05); c.beginPath(); c.arc(0, -u * PH_Z, u * 0.74, 0, TAU); c.stroke(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; c.fillStyle = '#2A2140'; c.beginPath(); c.arc(u * 0.74 * Math.cos(a), -u * (PH_Z + 0.74 * Math.sin(a)), u * 0.12, 0, TAU); c.fill(); c.stroke(); } c.restore(); pl.orb(c, u, 0, PH_Z, 0.28, E.glow); } };
  /* ---- THUNDER ---- */
  const TE_X = 0.46, TE_Z = 1.78;
  DEF.cxtesla = { el: 3, hp: 4, ext: [1.4, 2.4], per: 6, mat: 'iron', mix: 'stone', fx: 'link', yaw: 0.12,
    build(q) { const B0 = () => GLM.builder(q), out = {};
      out.base = (() => { const B = B0(); B.box([0, 0, 0.09], [0.72, 0.3, 0.09], 0.04, STONE); B.box([0, 0, 0.19], [0.64, 0.24, 0.02], 0.01, COPPER);
        for (const s of [-1, 1]) { const x = s * TE_X; B.push([1, 0, 0], [0, 1, 0], [0, 0, 1], [x, 0, 0]); lathe(B, [[0.2, 0, STONE], [0.2, 0.2, STONE], [0.3, 0.2, STONE], [0.34, 0.12, SEAM], [TE_Z - 0.18, 0.08, SEAM], [TE_Z - 0.18, 0.05, BRASS], [TE_Z, 0.05, BRASS]], STONE, 16); for (let k = 0; k < 4; k++) B.tor([0, 0, 0.62 + k * 0.24], 0.15 - k * 0.015, 0.03, COPPER, { seg: 24, rseg: 6 }); B.tor([0, 0, TE_Z], 0.2, 0.075, BRASS, { seg: 32, rseg: 10 }); B.pop(); }
        return B.done(); })();
      out.ball = (() => { const B = B0(); B.sph([0, 0, 0], 0.12, BRASS, 16); B.tor([0, 0, 0], 0.15, 0.015, COPPER, { seg: 24, rseg: 4 }); return B.done(); })();
      out.spark = (() => { const B = B0(); B.sph([0, 0, 0], 0.07, ARC, 10); return B.done(); })();
      return out; },
    pose(ph) { const bx = 0.27 * W2(ph), bz = TE_Z - 0.05 + 0.1 * Math.abs(C2(ph)), b = [bx, 0, bz];
      return { parts: [P_('base', [0, 0, 0], I3(), { glow: 0.8 }), P_('ball', b, rz(ph * TAU), { glow: 0.8 }), P_('spark', b, I3(), { glow: 1.2, s: 0.8 + 0.4 * Math.abs(W2(ph)) })], cores: [b.concat([0.45])], gaps: [[-TE_X, 0, TE_Z + 0.08], b, [TE_X, 0, TE_Z + 0.08]], occ: [] }; },
    plain(c, u, E) { c.save(); c.fillStyle = '#4A5262'; c.strokeStyle = '#1E2430'; c.lineWidth = Math.max(1, u * 0.04); c.fillRect(-u * 0.72, -u * 0.2, u * 1.44, u * 0.2); for (const s of [-1, 1]) { c.fillRect(u * (s * TE_X - 0.08), -u * TE_Z, u * 0.16, u * (TE_Z - 0.2)); c.strokeStyle = '#D8B060'; c.lineWidth = Math.max(2, u * 0.1); c.beginPath(); c.ellipse(u * s * TE_X, -u * TE_Z, u * 0.2, u * 0.08, 0, 0, TAU); c.stroke(); } c.restore(); pl.orb(c, u, 0, TE_Z, 0.12, E.glow); } };
  const DY = { A: [-0.12, 0, 1.0, 0.4, 10], B: [0.5, 0, 0.98, 0.24, 6], C: [-0.42, 0, 1.53, 0.24, 6] };
  DEF.cxdynamo = { el: 3, hp: 4, ext: [1.4, 2.4], per: 6, mat: 'iron', mix: 'stone', fx: 'arcs3', yaw: 0.25,
    build(q) { const B0 = () => GLM.builder(q), out = {};
      out.base = (() => { const B = B0(); B.box([0.08, 0, 0.18], [0.66, 0.32, 0.18], 0.06, STONE); B.box([0.08, 0, 0.39], [0.6, 0.27, 0.03], 0.015, BRASS); B.box([0.08, 0.33, 0.18], [0.5, 0.02, 0.06], 0.01, COPPER);
        for (const k of ['A', 'B', 'C']) { const [x, , z] = DY[k]; B.tube([x, -0.12, z], [x, 0.14, z], 0.045, 0.045, BRASS, { seg: 10 }); if (z < 1.3) B.box([x, 0.14, (z + 0.42) / 2], [0.05, 0.05, (z - 0.42) / 2], 0.015, BRASS); }
        B.tube([DY.A[0], 0.14, DY.A[2]], [DY.C[0], 0.14, DY.C[2]], 0.035, 0.035, BRASS, { seg: 8 });
        const coil = []; for (let i = 0; i <= 48; i++) { const t = i / 48 * 8 * PI; coil.push([0.62 + 0.07 * Math.cos(t), 0.07 * Math.sin(t), 0.45 + i / 48 * 0.32]); } chain(B, coil, 0.02, COPPER, 5); B.sph([0.62, 0, 0.85], 0.07, CRYST, 10); return B.done(); })();
      const gear = (R, n, m) => { const B = B0(); B.push(XZ.x, XZ.y, XZ.z, [0, 0, 0]); B.prism(gearPts(R, n, 0.065), -0.05, 0.05, m, { b: 0.012 }); B.pop(); B.ell([0, 0, 0], [R * 0.42, 0.09, R * 0.42], SEAM, { seg: 18, rings: 8 }); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; B.tube([R * 0.45 * Math.cos(a), -0.055, R * 0.45 * Math.sin(a)], [R * 0.72 * Math.cos(a), -0.055, R * 0.72 * Math.sin(a)], 0.022, 0.022, m === BRASS ? COPPER : BRASS, { seg: 5 }); } return B.done(); };
      out.gA = gear(DY.A[3], DY.A[4], BRASS); out.gB = gear(DY.B[3], DY.B[4], COPPER); out.gC = gear(DY.C[3], DY.C[4], COPPER);
      return out; },
    pose(ph) { const rot = a => M3([Math.cos(a), 0, Math.sin(a)], [0, 1, 0], [-Math.sin(a), 0, Math.cos(a)]), parts = [P_('base', [0, 0, 0], I3(), { glow: 0.7 })];
      parts.push(P_('gA', DY.A.slice(0, 3), rot(ph * TAU / 10), { glow: 0.9 }), P_('gB', DY.B.slice(0, 3), rot(-ph * TAU / 6 + 0.26), { glow: 0.9 }), P_('gC', DY.C.slice(0, 3), rot(-ph * TAU / 6 + 0.1), { glow: 0.9 }));
      return { parts, cores: [[DY.A[0], 0, DY.A[2], 0.5], [0.62, 0, 0.85, 0.3]], tips: [[0.27, -0.05, 0.99], [-0.3, -0.05, 1.3], [0.62, 0, 0.85], [DY.A[0], -0.1, DY.A[2]]], occ: [] }; },
    plain(c, u, E) { c.save(); c.fillStyle = '#4A5262'; c.strokeStyle = '#1E2430'; c.lineWidth = Math.max(1, u * 0.04); c.fillRect(-u * 0.58, -u * 0.42, u * 1.32, u * 0.42); c.strokeRect(-u * 0.58, -u * 0.42, u * 1.32, u * 0.42); for (const k of ['A', 'B', 'C']) { const [x, , z, R] = DY[k]; c.fillStyle = k === 'A' ? '#C8A048' : '#C8743E'; c.beginPath(); c.arc(u * x, -u * z, u * R, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#3A4250'; c.beginPath(); c.arc(u * x, -u * z, u * R * 0.4, 0, TAU); c.fill(); } c.restore(); } };
  const CL_Z = 1.75, CLOUD = [[0, 0, 0, 0.34], [0.32, 0.05, -0.05, 0.26], [-0.33, -0.04, -0.04, 0.27], [0.12, 0.12, 0.18, 0.24], [-0.14, -0.1, 0.16, 0.22], [0.5, -0.06, -0.14, 0.16], [-0.52, 0.06, -0.12, 0.17]];
  const BOLTS = [[[-0.2, 0, -0.2], [-0.32, 0.02, -0.5], [-0.18, 0.04, -0.72], [-0.3, 0.02, -1.02]], [[0.08, 0, -0.25], [0.2, -0.02, -0.55], [0.06, 0, -0.8], [0.18, -0.03, -1.12]], [[0.36, 0, -0.18], [0.5, 0.02, -0.42], [0.42, 0, -0.62]]];
  DEF.cxcloud = { el: 3, hp: 3, ext: [1.3, 2.4], per: 6, mat: 'stone', mix: 'crystal', fx: 'crawl', yaw: 0.1,
    build(q) { const B0 = () => GLM.builder(q), out = {};
      out.base = (() => { const B = B0(); B.ell([0, 0, 0.03], [0.52, 0.42, 0.06], STONE, { seg: 24, rings: 6, th1: PI / 2 }); B.tor([0, 0, 0.03], 0.5, 0.025, BRASS, { seg: 40, rseg: 5 }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; B.crystal([0.3 * Math.cos(a), 0.25 * Math.sin(a), 0.03], [0.34 * Math.cos(a), 0.28 * Math.sin(a), 0.2], 0.05, CRYST, { n: 5, seed: i }); } return B.done(); })();
      out.cloud = (() => { const B = B0(); CLOUD.forEach(([x, y, z, r], i) => B.ell([x, y, z], [r, r * 0.9, r * 0.8], i % 2 ? STONE : SEAM, { seg: 18, rings: 10 })); return B.done(); })();
      out.bolts = (() => { const B = B0(); for (const b of BOLTS) for (let i = 1; i < b.length; i++) B.crystal(b[i - 1], b[i], 0.045, CRYST, { n: 4, belly: 0.5, base: 0.9, seed: i, jit: 0.05 }); return B.done(); })();
      return out; },
    pose(ph) { const c = [0, 0, CL_Z + 0.07 * W2(ph)], R = mm(rz(0.2 * W2(ph)), rx(0.05 * C2(ph))), flick = 0.8 + 0.8 * Math.max(0, Math.sin(ph * TAU * 3));
      return { parts: [P_('base'), P_('cloud', c, R, { glow: 0.9 + 0.5 * flick }), P_('bolts', c, R, { glow: flick, kind: 0.5 })], cores: [[c[0], c[1], c[2] - 0.2, 0.7]], chips: BOLTS.map(b => vadd(c, mv(R, b[b.length - 1]))), occ: [[0, 0, c[2], 0.34]] }; },
    plain(c, u, E) { pl.drum(c, u, 0.52, 0.05, '#4A5262'); c.save(); c.fillStyle = '#3A4250'; c.strokeStyle = '#1E2430'; c.lineWidth = Math.max(1, u * 0.04); for (const [x, , z, r] of CLOUD) { c.beginPath(); c.arc(u * x, -u * (CL_Z + z), u * r, 0, TAU); c.fill(); c.stroke(); } c.strokeStyle = E.glow; c.lineWidth = Math.max(1.5, u * 0.05); for (const b of BOLTS) { c.beginPath(); b.forEach((p, i) => (i ? c.lineTo(u * p[0], -u * (CL_Z + p[2])) : c.moveTo(u * p[0], -u * (CL_Z + p[2])))); c.stroke(); } c.restore(); } };
  const PE_Z = 2.15, PE_L = 1.15, PE_X = [-0.42, 0, 0.42];
  DEF.cxpendul = { el: 3, hp: 3, ext: [1.3, 2.4], per: 6, mat: 'iron', mix: 'stone', fx: 'arcs3', yaw: 0.2,
    build(q) { const B0 = () => GLM.builder(q), out = {};
      out.frame = (() => { const B = B0(); B.box([0, 0, 0.08], [0.72, 0.3, 0.08], 0.04, STONE); for (const s of [-1, 1]) { B.tube([s * 0.66, 0, 0.16], [s * 0.62, 0, PE_Z], 0.05, 0.04, BRASS, { seg: 10 }); B.sph([s * 0.62, 0, PE_Z + 0.02], 0.08, BRASS, 12); }
        B.tube([-0.62, 0, PE_Z], [0.62, 0, PE_Z], 0.035, 0.035, BRASS, { seg: 10, cap0: false, cap1: false }); for (const x of PE_X) B.tor([x, 0, PE_Z], 0.05, 0.015, COPPER, { seg: 14, rseg: 4 }); return B.done(); })();
      out.pend = (() => { const B = B0(); B.tube([0, 0, 0], [0, 0, -PE_L + 0.16], 0.012, 0.012, COPPER, { seg: 5, cap0: false, cap1: false }); B.ell([0, 0, -PE_L], [0.16, 0.16, 0.16], SEAM, { seg: 18, rings: 10 }); B.tor([0, 0, -PE_L], 0.165, 0.018, BRASS, { seg: 24, rseg: 4 }); B.crystal([0, 0, -PE_L - 0.14], [0, 0, -PE_L - 0.3], 0.04, CRYST, { n: 4 }); return B.done(); })();
      return out; },
    pose(ph) { const parts = [P_('frame')], tips = [];
      PE_X.forEach((x, i) => { const a = 0.42 * Math.sin(ph * TAU + i * 2.1), R = M3([Math.cos(a), 0, Math.sin(a)], [0, 1, 0], [-Math.sin(a), 0, Math.cos(a)]); parts.push(P_('pend', [x, 0, PE_Z], R, { glow: 0.8 + 0.5 * Math.abs(Math.sin(ph * TAU + i * 2.1)) })); tips.push(vadd([x, 0, PE_Z], mv(R, [0, 0, -PE_L]))); });
      return { parts, cores: [tips[1].concat([0.4])], tips, occ: [] }; },
    plain(c, u, E) { c.save(); c.fillStyle = '#4A5262'; c.fillRect(-u * 0.72, -u * 0.16, u * 1.44, u * 0.16); c.strokeStyle = '#D8B060'; c.lineWidth = Math.max(1.5, u * 0.06); c.beginPath(); c.moveTo(-u * 0.66, 0); c.lineTo(-u * 0.62, -u * PE_Z); c.lineTo(u * 0.62, -u * PE_Z); c.lineTo(u * 0.66, 0); c.stroke(); c.lineWidth = 1; for (const x of PE_X) { c.strokeStyle = '#C8743E'; c.beginPath(); c.moveTo(u * x, -u * PE_Z); c.lineTo(u * x, -u * (PE_Z - PE_L)); c.stroke(); c.fillStyle = '#3A4250'; c.beginPath(); c.arc(u * x, -u * (PE_Z - PE_L), u * 0.16, 0, TAU); c.fill(); } c.restore(); } };
  DEF.cxhelix = { el: 3, hp: 4, tall: 1, ext: [1.0, 2.9], per: 6, mat: 'crystal', mix: 'iron', fx: 'arcs3', yaw: 0,
    build(q) { const B0 = () => GLM.builder(q), out = {};
      out.base = (() => { const B = B0(); lathe(B, [[0, 0, STONE], [0, 0.48, STONE], [0.08, 0.5, STONE], [0.08, 0.5, BRASS], [0.12, 0.46, BRASS], [0.12, 0.4, STONE], [0.3, 0.3, SEAM], [0.36, 0.2, SEAM], [0.36, 0, SEAM]], STONE, 28);
        B.tor([0, 0, 0.42], 0.34, 0.035, BRASS, { seg: 36, rseg: 6 }); B.tor([0, 0, 2.42], 0.3, 0.03, BRASS, { seg: 36, rseg: 6 }); B.sph([0, 0, 2.62], 0.08, BRASS, 12); return B.done(); })();
      out.col = (() => { const B = B0(); B.crystal([0, 0, 0.35], [0, 0, 2.55], 0.17, CRYST, { n: 6, belly: 0.5, base: 0.85, jit: 0.05 }); return B.done(); })();
      out.helix = (() => { const B = B0(); for (const o of [0, PI]) { const pts = []; for (let i = 0; i <= 72; i++) { const t = i / 72, a = o + t * 3 * TAU; pts.push([0.32 * Math.cos(a), 0.32 * Math.sin(a), 0.45 + t * 1.95]); } chain(B, pts, 0.032, COPPER, 6); } for (let i = 0; i < 9; i++) { const z = 0.6 + i * 0.2, a = (z - 0.45) / 1.95 * 3 * TAU; B.tube([0.32 * Math.cos(a), 0.32 * Math.sin(a), z], [-0.32 * Math.cos(a), -0.32 * Math.sin(a), z], 0.012, 0.012, BRASS, { seg: 5 }); } return B.done(); })();
      return out; },
    pose(ph) { const R = rz(ph * PI), tips = []; for (let i = 0; i < 4; i++) { const z = 0.7 + i * 0.5, a = (z - 0.45) / 1.95 * 3 * TAU + ph * PI; tips.push([0.32 * Math.cos(a), 0.32 * Math.sin(a), z]); }
      return { parts: [P_('base', [0, 0, 0], I3(), { glow: 0.6 }), P_('helix', [0, 0, 0], R, { glow: 0.5 }), P_('col', [0, 0, 0], I3(), { glow: 1.0 + 0.6 * Math.max(0, W2(ph * 2)), kind: 0.3 })], cores: [[0, 0, 1.5, 0.6], [0, 0, 2.62, 0.3]], tips, occ: [] }; },
    plain(c, u, E) { pl.drum(c, u, 0.48, 0.4, '#4A5262'); c.save(); c.fillStyle = '#E8D890'; c.globalAlpha = 0.8; c.fillRect(-u * 0.14, -u * 2.55, u * 0.28, u * 2.2); c.globalAlpha = 1; c.strokeStyle = '#C8743E'; c.lineWidth = Math.max(1.5, u * 0.06); for (const o of [0, PI]) { c.beginPath(); for (let i = 0; i <= 60; i++) { const t = i / 60, a = o + t * 3 * TAU; const x = u * 0.32 * Math.cos(a), y = -u * (0.45 + t * 1.95 + 0.1 * Math.sin(a)); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); } c.restore(); } };
  const KINDS = Object.keys(DEF);
  const KIND_OF = { 1: KINDS.filter(k => DEF[k].el === 1), 2: KINDS.filter(k => DEF[k].el === 2), 3: KINDS.filter(k => DEF[k].el === 3) };

  /* ======================= the plain 2D (no GPU): simple, readable shapes ======================= */
  const pl = {
    drum(c, u, r, h, col) { c.save(); c.fillStyle = 'rgba(8,6,14,.32)'; c.beginPath(); c.ellipse(0, 0, u * (r + 0.1), u * (r + 0.1) * 0.34, 0, 0, TAU); c.fill(); c.fillStyle = col; c.strokeStyle = 'rgba(23,18,34,.85)'; c.lineWidth = Math.max(1, u * 0.04);
      c.beginPath(); c.ellipse(0, 0, u * r, u * r * 0.34, 0, 0, PI); c.lineTo(-u * r, -u * h); c.ellipse(0, -u * h, u * r, u * r * 0.34, 0, PI, 0, true); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.ellipse(0, -u * h, u * r, u * r * 0.34, 0, 0, TAU); c.stroke(); c.restore(); },
    disc(c, u, x, z, r, col, rim) { c.save(); c.fillStyle = col; c.strokeStyle = rim; c.lineWidth = Math.max(1, u * 0.04); c.beginPath(); c.ellipse(u * x, -u * z, u * r, u * r * 0.3, 0, 0, TAU); c.fill(); c.stroke(); c.restore(); },
    orb(c, u, x, z, r, col) { c.save(); const g = c.createRadialGradient(u * x, -u * z, 0, u * x, -u * z, u * r * 2.2); g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.35, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(u * x, -u * z, u * r * 2.2, 0, TAU); c.fill(); c.restore(); } };
  function plainProp(kind) { return function (c, P, v) { const D = DEF[kind]; c.save(); try { if (v & 1) c.scale(-1, 1); D.plain(c, P, ELC[D.el]); } catch (e) {} c.restore(); }; }

  /* ======================= the GPU's pictures ======================= */
  const forced = () => win('__CATH_GL') === 1 || win('__NG_GL') === 1;
  let NOGL = false;
  function glOK() { if (NOGL || off() || win('__ZP_GL') === 0 || win('__CATH_GL') === 0 || typeof GLM === 'undefined') return false; try { if (!GLM.ok()) return false; if (GLM.soft && !forced()) return false; } catch (e) { return false; } return true; }
  const MESH = {}, MB = {};   /* (meshes by kind, built once a stage; their bounds) */
  function meshes(kind) { let M = MESH[kind]; if (M) return M; const t0 = nowMs(); try { M = DEF[kind].build(lowFx() ? 0.7 : 1); } catch (e) { NOGL = true; if (typeof console !== 'undefined') console.warn('CATH_SCULPT mesh ' + kind, e); return null; }
    MESH[kind] = M; for (const k in M) { STATS.meshes++; STATS.tris += M[k].ntri; } STATS.meshMs = (STATS.meshMs || 0) + nowMs() - t0; return M; }
  function bnd(kind, key) { const id = kind + '.' + key; let b = MB[id]; if (b) return b; const p = MESH[kind][key].pos; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
    for (let i = 0; i < p.length; i += 3) { if (p[i] < x0) x0 = p[i]; if (p[i] > x1) x1 = p[i]; if (p[i + 1] < y0) y0 = p[i + 1]; if (p[i + 1] > y1) y1 = p[i + 1]; if (p[i + 2] < z0) z0 = p[i + 2]; if (p[i + 2] > z1) z1 = p[i + 2]; } return (MB[id] = [[x0, y0, z0], [x1, y1, z1]]); }
  const VK = {}, VIEW = kind => VK[kind] || (VK[kind] = mm(rx(TILT), rz((DEF[kind] && DEF[kind].yaw) || 0)));
  const proj = (V, p) => { const w = mv(V, p); return [w[0], w[1] * GY - w[2] * ZK]; };   /* (screen tiles from the feet) */
  const sc3 = pt => { const s = pt.s || 1, c = pt.sc || [1, 1, 1]; return [s * c[0], s * c[1], s * c[2]]; };
  function partBox(kind, pt, V, acc) { const [lo, hi] = bnd(kind, pt.m), s = sc3(pt); for (let qd = 0; qd < 8; qd++) { const lc = [(qd & 1 ? hi[0] : lo[0]) * s[0], (qd & 2 ? hi[1] : lo[1]) * s[1], (qd & 4 ? hi[2] : lo[2]) * s[2]], w = proj(V, vadd(pt.o, mv(pt.R, lc)));
      if (w[0] < acc[0]) acc[0] = w[0]; if (w[0] > acc[2]) acc[2] = w[0]; if (w[1] < acc[1]) acc[1] = w[1]; if (w[1] > acc[3]) acc[3] = w[1]; } }
  const GLI = [], OCC = new Float32Array(48);
  const mkc = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; };
  let BLOB = null;
  function blob(c, x, y, rx2, ry2, a, el) { if (!BLOB) { BLOB = mkc(64, 64); const g = BLOB.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(6,4,12,1)'); gr.addColorStop(0.5, 'rgba(6,4,12,.55)'); gr.addColorStop(1, 'rgba(6,4,12,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
    c.save(); c.globalAlpha = a; c.drawImage(BLOB, x - rx2, y - ry2, rx2 * 2, ry2 * 2); c.restore(); }
  /* one picture: the posed parts in ONE GLM pass (opaque first, then glass), laid into c at (X0, Y0) = the feet, P px a tile */
  function pass(kind, Ps, el, P, X0, Y0, W, H, t, c) { const V = VIEW(kind), LT = LIGHT_EL[el], M = MESH[kind];
    const S = { px: [1, 0, 0], py: [0, GY, -ZK], pd: CW, cl: [2 * P / W, 2 * X0 / W - 1, -2 * P / H, 1 - 2 * Y0 / H], v: CW, lk: LT.lk, ls: LT.ls, lr: LT.lr, up: [0, 0, 1], low: lowFx(), rim: LT.rim, amb: LT.key, t: t % 600, outline: Math.max(1, P / 42), outlineCol: el === 2 ? OUTC_D : el === 1 ? OUTC_L : OUTC, keep: 1 };
    if (Ps.occ && Ps.occ.length && !lowFx()) { let j = 0; for (const q of Ps.occ) { if (j >= 12) break; const w = mv(V, q); OCC[j * 4] = w[0]; OCC[j * 4 + 1] = w[1]; OCC[j * 4 + 2] = w[2]; OCC[j * 4 + 3] = q[3]; j++; } S.occ = OCC; S.nocc = j; }
    const items = []; let n = 0; const order = Ps.parts.filter(p => !isGlassPart(kind, p)).concat(Ps.parts.filter(p => isGlassPart(kind, p)));
    for (const it of order) { const mesh = M[it.m]; if (!mesh) continue; const Rw = mm(V, it.R), s = sc3(it), Tt = mv(V, it.o);
      const g = GLI[n] || (GLI[n] = { R0: new Float32Array(3), R1: new Float32Array(3), R2: new Float32Array(3), T: new Float32Array(3) }); n++;
      g.mesh = mesh; for (let i = 0; i < 3; i++) { g.R0[i] = Rw.x[i] * s[0]; g.R1[i] = Rw.y[i] * s[1]; g.R2[i] = Rw.z[i] * s[2]; g.T[i] = Tt[i]; }
      g.alpha = it.alpha || 1; g.glow = (it.glow || 0) * (el === 2 ? 1.4 : 1); g.glow2 = it.glow2 || 0; g.spill = el; g.kind = it.kind || 0; g.wear = 0.4; g.fx = 0; g.outline = it.outline; g.first = 0; g.cnt = 0; items.push(g); }
    const cvs = GLM.render(W, H, S, items); if (!cvs) return false; c.drawImage(cvs, 0, 0, W, H, 0, 0, W, H); return true; }
  const GLASS_C = {}; const isGlassPart = (kind, p) => { const k = kind + '.' + p.m; let v = GLASS_C[k]; if (v == null) { const M = MESH[kind][p.m]; v = GLASS_C[k] = !!(M && M.att && isGlass(M.att[0])); } return v; };
  /* a sculpture's loop: every frame's pose, the one box that holds them all, each frame rendered once (one job a frame) */
  const PICS = {};   /* kind -> { P, el, nf, W, H, ax, ay, cv: [frames], cores: [[[dx, dy, r] ...] a frame], arcs, ready } */
  function plan(kind, P, el) { const D = DEF[kind]; if (!meshes(kind)) return null; const nf = stillFx() ? 1 : lowFx() ? NF_LO : NF_HI, V = VIEW(kind), acc = [1e9, 1e9, -1e9, -1e9], poses = [];
    for (let f = 0; f < nf; f++) { const Ps = D.pose(f / nf); poses.push(Ps); for (const pt of Ps.parts) partBox(kind, pt, V, acc); }
    const pad = 3 + P * 0.06, res = lowFx() ? 0.85 : 1, Pr = Math.max(12, Math.round(P * res)), k = Pr / P;
    const X0 = Math.ceil(-acc[0] * Pr + pad), Y0 = Math.ceil(-acc[1] * Pr + pad), W = Math.ceil((acc[2] - acc[0]) * Pr + pad * 2), H = Math.ceil(Math.max(acc[3], 0.3) * Pr - acc[1] * Pr + pad * 2);
    if (W > 520 || H > 620) return null;
    const pr = q => { const w = proj(V, q); return [w[0], w[1]]; };
    const cores = poses.map(Ps => (Ps.cores || []).map(q => { const w = pr(q); return [w[0], w[1], q[3]]; })), extra = poses.map(Ps => ({ arcs: Ps.arcs || null, chips: (Ps.chips || []).map(pr), tips: (Ps.tips || []).map(pr), gaps: (Ps.gaps || []).map(pr), yaw: Ps.yaw || 0 }));
    void k; return PICS[kind] = { kind, P: Pr, el, nf, W, H, ax: X0, ay: Y0, cv: new Array(nf).fill(null), poses, cores, extra, done: 0, ready: false, failed: false }; }
  function bakeFrame(kind, f) { const K = PICS[kind]; if (!K || K.failed || K.cv[f]) return true; if (!glOK()) return false; const t0 = nowMs(), D = DEF[kind];
    let ok = false; const cv = mkc(K.W, K.H), c = cv.getContext('2d');
    try { blob(c, K.ax, K.ay, K.P * (D.tall ? 0.62 : 0.66), K.P * 0.24, DEF[kind].el === 1 ? 0.5 : 0.7); ok = pass(kind, K.poses[f], K.el, K.P, K.ax, K.ay, K.W, K.H, f / K.nf * D.per, c); }
    catch (e) { ok = false; if (typeof console !== 'undefined') console.warn('CATH_SCULPT bake ' + kind, e); }
    STATS.bakeMs += nowMs() - t0; if (!ok) { cv.width = cv.height = 1; K.failed = true; STATS.fails++; if (STATS.fails >= 3) NOGL = true; return false; }
    K.cv[f] = cv; K.done++; STATS.frames++; STATS.px += K.W * K.H; if (K.done >= K.nf) { K.ready = true; STATS.baked++; K.poses = null; } return true; }
  const ready = kind => { const K = PICS[kind]; return !!(K && K.ready && !off() && win('__ZP_GL') !== 0); };
  function releasePics() { for (const k in PICS) { const K = PICS[k]; for (const cv of K.cv) if (cv) cv.width = cv.height = 1; delete PICS[k]; }
    for (const k in MESH) { const M = MESH[k]; if (typeof GLM !== 'undefined' && GLM.free) for (const n in M) if (M[n]) GLM.free(M[n]); delete MESH[k]; } for (const k in MB) delete MB[k]; for (const k in GLASS_C) delete GLASS_C[k]; STATS.px = 0; STATS.released++; }
  const gpuBuffers = () => { let n = 0; for (const k in MESH) for (const m in MESH[k]) if (MESH[k][m] && MESH[k][m].gl) n++; return n; };

  /* ======================= in play ======================= */
  let LIVE = null;   /* { X, el, list: [state], t, P } for the current dungeon stage */
  const EMPTY = (() => { try { const cv = mkc(8, 8); return { cv, ax: 4, ay: 8 }; } catch (e) { return null; } })();
  function stateOf(p) { const D = DEF[p.kind]; if (!p.zpHp && !p.broken) { p.zpHp = 1; p.hp = Math.max(p.hp || 0, D.hp); } return { p, ph: hh(p.k | 0, 7, 3), sp: 1, hit: 0, jolt: 0, jd: 1, hp0: p.hp, fl0: 0, vis: false, gone: false, t: 0 }; }
  function update(dt) { const L = LIVE; if (!L) return; L.t += dt; const still = stillFx();
    if (L.queue.length && glOK()) { const t0 = nowMs(); while (L.queue.length && nowMs() - t0 < 5) { const k = L.queue[0]; let K = PICS[k]; if (!K || K.el !== L.el) { delete PICS[k]; if (!L.P) { let tz = 40; try { tz = L.X.Tz(); } catch (e) {} L.P = Math.max(16, Math.min(PCAP, Math.round(tz * (HAS_W ? window.devicePixelRatio || 1 : 1) * DRAWK.world))); } K = plan(k, LIVE_P || L.P, L.el); } if (!K || K.failed || K.ready) { L.queue.shift(); continue; }
        const f = K.cv.indexOf(null); if (f < 0 || !bakeFrame(k, f)) { if (!K.failed) break; } else STATS.lazy++; } }
    for (const s of L.list) { const p = s.p; if (s.gone) continue; if (p.broken) { s.gone = true; continue; }
      const D = DEF[p.kind], hp = p.hp, struck = (p.flash || 0) > s.fl0 + 0.01 || (hp != null && s.hp0 != null && hp < s.hp0);
      if (struck && s.hit < 0.7) { s.hit = 1; s.jd = Math.random() < 0.5 ? -1 : 1; STATS.hits++; if (!still) s.sp = 7; }
      s.fl0 = p.flash || 0; s.hp0 = hp;
      if (s.hit > 0) s.hit = Math.max(0, s.hit - dt * 2.2); s.sp = 1 + (s.sp - 1) * Math.exp(-dt * 2.6); if (!still) s.ph = (s.ph + dt / D.per * s.sp) % 1; } }
  function drawObj(c, Xs, Ys, T, o) { const s = o.zp, p = s.p, L = LIVE; s.vis = false; if (!L || p.broken || s.gone || off()) return; const K = PICS[p.kind]; if (!K || !K.ready) return;
    const X = L.X; if (X.isExp && !(X.isExp(p.x, p.y) || X.isExp(p.x, p.y + 1))) return;
    const q = T / K.P, w = K.W * q, h = K.H * q, x0 = -K.ax * q, y0 = -K.ay * q, hw = Math.max(-x0, x0 + w); if (Xs - hw > X.W() || Xs + hw < 0 || Ys + y0 > X.H() || Ys + y0 + h < 0) return;
    s.vis = true; const still = stillFx(), f = still ? 0 : s.ph * K.nf, i0 = Math.floor(f) % K.nf, i1 = (i0 + 1) % K.nf, u = f - Math.floor(f), flip = (p.v | 0) & 1;
    const jolt = still ? 0 : s.hit * s.hit * 0.075 * Math.sin((1 - s.hit) * 26) * s.jd, lift = still ? 0 : s.hit * s.hit * T * 0.07;
    c.save(); c.translate(Xs, Ys - lift); if (jolt) { const cy = -T * 0.9; c.translate(0, cy); c.rotate(jolt); c.translate(0, -cy); } if (flip) c.scale(-1, 1);
    c.drawImage(K.cv[i0], x0, y0, w, h); STATS.draws++;
    if (!still && u > 0.03 && K.nf > 1) { c.globalAlpha = u; c.drawImage(K.cv[i1], x0, y0, w, h); STATS.xfades++; }
    if (s.hit > 0.02) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, s.hit * s.hit * 0.6); c.drawImage(K.cv[i0], x0, y0, w, h); }
    c.restore(); s.fi = i0; s.flip = flip; }

  /* ---- their light, laid in CATH_PROPS's one GPU over / ground pass ---- */
  const arcPath = (Q, ax, ay, bx, by, T, seed, col, a, wid) => { let x = ax, y = ay; const n = 4, dx = (bx - ax) / n, dy = (by - ay) / n, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    for (let s = 1; s <= n; s++) { const j = s === n ? 0 : (hh(seed, s, 31) - 0.5) * l * 0.9, x2 = ax + dx * s + nx * j, y2 = ay + dy * s + ny * j; Q.beam(x, y, x2, y2, wid, col, a); x = x2; y = y2; } };
  function layOver(Q, X) { const L = LIVE; if (!L || L.X !== X || off()) return 0; const T = X.Tz(), t = L.t, still = stillFx(), lf = lowFx(), E = ELC[L.el], me = X.me; let n = 0;
    for (const s of L.list) { if (!s.vis || s.gone) continue; const p = s.p, D = DEF[p.kind], K = PICS[p.kind]; if (!K) continue; const fi = s.fi | 0, cs = K.cores[fi] || K.cores[0], ex = K.extra[fi] || K.extra[0], sg = s.flip ? -1 : 1, Xs = X.sx(p.x), Ys = X.sy(p.y);
      const d = me ? Math.hypot(p.x - me.x, p.y - me.y) : 0, dim = clamp(1.35 - d / 12, 0.35, 1), pul = still ? 0.85 : 0.75 + 0.25 * Math.sin(t * 1.7 + s.ph * TAU * 3 + p.k), hk = s.hit * s.hit;
      for (const [dx, dy, r] of cs) { const x = Xs + sg * dx * T, y = Ys + dy * T, R = T * r; const gk = L.el === 2 ? 1.5 : 1; Q.glow(x, y, R * 1.9, E.glow, (0.13 + 0.06 * pul) * dim * gk + hk * 0.3); Q.glow(x, y, R * 0.7, E.hi, (0.16 + 0.08 * pul) * dim * gk + hk * 0.35); n += 2;
        if (hk > 0.01) { Q.ring(x, y, R * (0.9 + (1 - s.hit) * 2.2), E.glow, 0.5 * hk, R * 0.35 * (0.5 + s.hit)); Q.star(x, y, Math.min(T * 0.3, R * (0.4 + 0.4 * hk)), 0.7 * hk, E.hi); n += 2; } }
      const c0 = cs[0]; if (!c0) continue; const cx = Xs + sg * c0[0] * T, cy = Ys + c0[1] * T;
      if (D.fx === 'halo' && !lf) { Q.star(cx, cy, T * Math.min(0.24, c0[2] * (0.3 + 0.1 * pul)), 0.42 * dim, E.hi); Q.ring(cx, cy, T * c0[2] * 1.25, E.gold, 0.12 * dim * pul, T * 0.05); n += 2; }
      else if (D.fx === 'spectrum') { const yaw = (ex.yaw || 0) * sg; for (let i = 0; i < (lf ? 3 : 6); i++) { const a = 0.35 + i * 0.32 + yaw * 0.8 + (still ? 0 : 0.05 * Math.sin(t * 0.6 + i)), L2 = T * (1.6 + 0.25 * i); Q.beam(cx, cy, cx + Math.cos(a) * L2 * sg, cy + Math.sin(a) * L2 * 0.62 + T * 0.55, T * 0.16, SPEC[i], 0.085 * dim * (0.8 + 0.2 * pul)); n++; } if (!lf) { Q.star(cx, cy, T * 0.2, 0.5 * dim, '#FFFFFF'); n++; } }
      else if (D.fx === 'void' && !lf) { Q.ring(cx, cy, T * c0[2] * (1.05 + 0.1 * pul), E.deep, 0.22 * dim, T * c0[2] * 0.3); n++; if (!still) for (let j = 0; j < 3; j++) { const ph = (t * 0.45 + j / 3 + s.ph) % 1, a = j * 2.1 + p.k, rr = T * c0[2] * (0.6 + 0.9 * ph); Q.star(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.8, T * 0.08 * Math.sin(ph * PI), 0.7 * dim, E.hi); n++; } }
      else if (D.fx === 'seams' && !lf) { for (const [dx, dy, r] of cs) { Q.glow(Xs + sg * dx * T, Ys + dy * T, T * r * 1.6, E.glow, 0.1 * dim * pul); n++; } }
      else if (D.fx === 'arcs' && ex.arcs) { Q.glow(cx, cy, T * 1.1, E.glow, 0.1 * dim); n++; if (!still && !lf) { const fr = Math.floor(t * 9 + p.k), A = ex.arcs; for (let j = 0; j < 2; j++) { const i = Math.floor(hh(fr, j, p.k) * (A.length - 1)), [r0, z0] = A[i], [r1, z1] = A[i + 1], a0 = hh(fr, j, 5) * TAU, P0 = proj(VIEW(p.kind), [r0 * Math.cos(a0), r0 * Math.sin(a0), z0]), P1 = proj(VIEW(p.kind), [r1 * Math.cos(a0 + 0.6), r1 * Math.sin(a0 + 0.6), z1]);
            arcPath(Q, Xs + sg * P0[0] * T, Ys + P0[1] * T, Xs + sg * P1[0] * T, Ys + P1[1] * T, T, fr * 7 + j, E.hi, 0.75 * dim, Math.max(1, T * 0.028)); n += 4; } if (hh(fr, 9, p.k) < 0.5) { const P0 = proj(VIEW(p.kind), [0, 0, 2.42]), a = hh(fr, 3, 1) * TAU; arcPath(Q, Xs + sg * P0[0] * T, Ys + P0[1] * T, Xs + sg * (P0[0] + Math.cos(a) * 0.6) * T, Ys + (P0[1] - 0.3 + Math.sin(a) * 0.3) * T, T, fr * 3, E.hi, 0.6 * dim, Math.max(1, T * 0.022)); n += 4; } } }
      else if (D.fx === 'crawl') { if (!lf) Q.glow(cx, cy, T * 0.9, E.glow, 0.08 * dim * pul); if (!still && !lf) { const fr = Math.floor(t * 7 + p.k); for (const ch of ex.chips) { if (hh(fr, ch[0] * 99 | 0, 4) < 0.45) continue; arcPath(Q, cx, cy, Xs + sg * ch[0] * T, Ys + ch[1] * T, T, fr + (ch[1] * 77 | 0), E.hi, 0.6 * dim, Math.max(1, T * 0.022)); n += 4; } } }
      else if (D.fx === 'tip') { if (!still && !lf) { Q.star(cx, cy, T * 0.22 * (0.7 + 0.3 * pul), 0.6 * dim, E.hi); n++; } }
      else if (D.fx === 'arcs2' && !still && !lf && ex.gaps.length === 2) { const fr = Math.floor(t * 8 + p.k); if (hh(fr, 1, p.k) < 0.6) { const [g0, g1] = ex.gaps; arcPath(Q, Xs + sg * g0[0] * T, Ys + g0[1] * T, Xs + sg * g1[0] * T, Ys + g1[1] * T, T, fr, E.hi, 0.8 * dim, Math.max(1, T * 0.03)); Q.glow(Xs + sg * g0[0] * T, Ys + g0[1] * T, T * 0.3, E.glow, 0.2 * dim); Q.glow(Xs + sg * g1[0] * T, Ys + g1[1] * T, T * 0.3, E.glow, 0.2 * dim); n += 6; } }
      else if (D.fx === 'link' && !still && !lf && ex.gaps.length > 1) { const fr = Math.floor(t * 10 + p.k), G2 = ex.gaps; for (let i = 0; i + 1 < G2.length; i++) { if (hh(fr, i, p.k) < 0.25) continue; arcPath(Q, Xs + sg * G2[i][0] * T, Ys + G2[i][1] * T, Xs + sg * G2[i + 1][0] * T, Ys + G2[i + 1][1] * T, T, fr * 5 + i, E.hi, 0.85 * dim, Math.max(1, T * 0.03)); n += 4; } for (const g2 of G2) { Q.glow(Xs + sg * g2[0] * T, Ys + g2[1] * T, T * 0.35, E.glow, 0.18 * dim); n++; } }
      else if (D.fx === 'arcs3' && !still && !lf && ex.tips.length > 1) { const fr = Math.floor(t * 6 + p.k), A = ex.tips, i = Math.floor(hh(fr, 2, p.k) * A.length), j = (i + 1 + Math.floor(hh(fr, 3, p.k) * (A.length - 1))) % A.length; arcPath(Q, Xs + sg * A[i][0] * T, Ys + A[i][1] * T, Xs + sg * A[j][0] * T, Ys + A[j][1] * T, T, fr, E.hi, 0.7 * dim, Math.max(1, T * 0.025)); for (const k2 of [i, j]) Q.star(Xs + sg * A[k2][0] * T, Ys + A[k2][1] * T, T * 0.12, 0.6 * dim, E.hi); n += 6; }
      STATS.lights++; }
    n += burstsDraw(Q, X); return n; }
  /* the floor's light under each: a soft pool of the element's light (and the prism's spectra laid on the floor) */
  function layGround(Q, X) { const L = LIVE; if (!L || L.X !== X || off()) return 0; const T = X.Tz(), E = ELC[L.el], me = X.me, lf = lowFx(); let n = 0;
    for (const s of L.list) { if (!s.vis || s.gone) continue; const p = s.p, D = DEF[p.kind], Xs = X.sx(p.x), Ys = X.sy(p.y), d = me ? Math.hypot(p.x - me.x, p.y - me.y) : 0, dim = clamp(1.3 - d / 12, 0.3, 1);
      Q.glow(Xs, Ys - T * 0.05, T * 1.5, E.pool, (L.el === 1 ? 0.1 : 0.13) * dim, 0.42); n++;
      if (L.el === 2) { const K = PICS[p.kind], c0 = K && (K.cores[s.fi | 0] || K.cores[0] || [])[0]; if (c0) { Q.glow(Xs + (s.flip ? -1 : 1) * c0[0] * T, Ys + c0[1] * T * 0.8, T * 1.7, '#8A74D8', 0.2 * dim); n++; } }   /* (v487 ZP) */
      if (D.fx === 'spectrum' && !lf) { const sg = s.flip ? -1 : 1; for (let i = 0; i < 6; i++) { Q.glow(Xs + sg * T * (0.6 + i * 0.22), Ys + T * (0.25 + i * 0.07), T * 0.35, SPEC[i], 0.12 * dim, 0.5); n++; } } }
    return n; }

  /* ---- breaking ---- */
  const BURSTS = [];
  function burst(X, p, K, s) { const D = DEF[p.kind], E = ELC[D.el], c0 = (K && K.cores[(s && s.fi) | 0] || [])[0] || [0, -1.2, 0.6], sg = s && s.flip ? -1 : 1, lf = lowFx(), still = stillFx();
    if (BURSTS.length < 16) BURSTS.push({ X, x: p.x + sg * c0[0], y: p.y, dy: c0[1], r: c0[2], el: D.el, fx: D.fx, t: 0, life: 0.85, seed: (p.k | 0) + 1 }); STATS.bursts++;
    if (!X.part) return; const R = Math.random, k = lf ? 0.45 : 1, yy = p.y + c0[1] * 0.75, n = Math.round(14 * k);
    for (let i = 0; i < n; i++) { const a = R() * TAU, v = 1 + R() * 2.4, col = E.shard[i % 3]; X.part({ kind: 'shard', x: p.x + (R() - 0.5) * 0.5, y: yy + (R() - 0.5) * 0.6, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.6, g: 8, life: 0.45 + R() * 0.25, max: 0.7, size: 2 + R() * 2.5, rot: R() * 6, vr: (R() - 0.5) * 10, color: col }); }
    for (let i = 0; i < Math.round(10 * k); i++) { const a = R() * TAU, v = 0.5 + R() * 1.4; X.part({ kind: 'glow', x: p.x + (R() - 0.5) * 0.4, y: yy + (R() - 0.5) * 0.5, vx: Math.cos(a) * v * 0.6, vy: -0.3 - R() * (still ? 0.1 : 0.6), drag: 1, life: 0.7 + R() * 0.5, max: 1.1, size: 0.07 + R() * 0.07, color: i % 2 ? E.mote : E.hi }); }
    if (D.el === 3) for (let i = 0; i < Math.round(10 * k); i++) { const a = R() * TAU, v = 2 + R() * 3; X.part({ kind: 'spark', x: p.x, y: yy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, g: 2, life: 0.3 + R() * 0.2, max: 0.5, size: 2 + R() * 1.5, color: i % 2 ? E.hi : E.glow }); }
    for (let i = 0; i < Math.round(4 * k); i++) X.part({ kind: 'smoke', x: p.x + (R() - 0.5) * 0.6, y: p.y - 0.2, vx: (R() - 0.5) * 0.5, vy: -0.2 - R() * 0.2, life: 0.6, max: 0.6, size: 0.22 + R() * 0.15, color: E.dust }); }
  function burstsTick(dt) { for (let i = BURSTS.length - 1; i >= 0; i--) { BURSTS[i].t += dt; if (BURSTS[i].t >= BURSTS[i].life) BURSTS.splice(i, 1); } }
  function burstsDraw(Q, X) { const T = X.Tz(), lf = lowFx(), still = stillFx(); let n = 0;
    for (const b of BURSTS) { if (b.X !== X) continue; const u = b.t / b.life, E = ELC[b.el], Xs = X.sx(b.x), Ys = X.sy(b.y) + b.dy * T, f = Math.pow(1 - u, 1.5), R = T * Math.max(0.5, b.r);
      const imp = b.el === 2 ? (u < 0.18 ? 1 - u / 0.18 : 0) : 0, grow = b.el === 2 ? Math.max(0, (u - 0.15) / 0.85) : u;   /* (Dark: drawn in, then thrown out) */
      Q.glow(Xs, Ys, R * (1.4 + grow * 2.4) * (1 - imp * 0.5), E.glow, 0.42 * f + imp * 0.2); Q.glow(Xs, Ys, R * (0.6 + grow * 0.8), E.hi, 0.55 * f); n += 2;
      Q.ring(Xs, Ys, R * (0.5 + grow * 3.2), E.glow, 0.36 * f, R * (0.5 - grow * 0.3)); n++;
      if (!lf) { Q.ring(Xs, Ys + T * 0.5, R * (0.4 + grow * 2.4), E.hi, 0.2 * f, R * 0.35); Q.star(Xs, Ys, Math.min(T * 0.4, R * 0.6) * (u < 0.3 ? 1 : f), 0.8 * f, E.hi); n += 2; }
      const nr = lf ? 5 : 9; for (let i = 0; i < nr; i++) { const a = i / nr * TAU + hh(b.seed, i, 3) * 0.5, l0 = R * (0.3 + grow * 1.6), l1 = R * (0.7 + grow * 3.4) * (0.7 + 0.5 * hh(b.seed, i, 9));
        const col = b.fx === 'spectrum' ? SPEC[i % SPEC.length] : i % 2 ? E.hi : E.glow; if (b.el === 3 && !still) arcPath(Q, Xs + Math.cos(a) * l0, Ys + Math.sin(a) * l0 * 0.8, Xs + Math.cos(a) * l1, Ys + Math.sin(a) * l1 * 0.8, T, b.seed * 13 + i + Math.floor(b.t * 14), E.hi, 0.7 * f, Math.max(1, T * 0.03));
        else Q.beam(Xs + Math.cos(a) * l0, Ys + Math.sin(a) * l0 * 0.8, Xs + Math.cos(a) * l1, Ys + Math.sin(a) * l1 * 0.8, T * (b.fx === 'spectrum' ? 0.12 : 0.07) * (1 - u * 0.5), col, 0.5 * f); n++; }
      if (b.el === 2 && !lf) for (let i = 0; i < 6; i++) { const a = hh(b.seed, i, 21) * TAU, rr = R * (0.4 + grow * 2.8 * (0.5 + hh(b.seed, i, 23))); Q.star(Xs + Math.cos(a) * rr, Ys + Math.sin(a) * rr * 0.8, T * 0.1 * f, 0.8 * f, E.hi); n++; } }
    return n; }

  /* ======================= hooks ======================= */
  const isMine = k => !!DEF[k];
  function install() { if (typeof DunWorld === 'undefined' || !DunWorld.PROPS) return false; const PR = DunWorld.PROPS, EXT = (HAS_W && (window.PROP_EXT = window.PROP_EXT || {})) || {};
    for (const k of KINDS) { if (!PR[k]) PR[k] = plainProp(k); EXT[k] = DEF[k].ext; }
    if (typeof PROP_EL !== 'undefined') for (const k of KINDS) PROP_EL[k] = DEF[k].el === 1 ? 'prism' : DEF[k].el === 2 ? 'shadow' : 'spark';
    if (typeof BREAK_FX !== 'undefined' && BREAK_FX.KIND) for (const k of KINDS) BREAK_FX.KIND[k] = Object.assign({}, BREAK_FX.KIND[k] || {}, { mat: DEF[k].mat, mix: DEF[k].mix, size: DEF[k].tall ? 2.6 : 1.9 });
    if (!DunWorld.propSprite.__zp) { const op = DunWorld.propSprite; const f = function (kind) { if (isMine(kind) && EMPTY && LIVE && ready(kind)) return EMPTY; return op.apply(this, arguments); }; for (const k in op) f[k] = op[k]; f.__zp = 1; DunWorld.propSprite = f; }
    if (DunWorld.dropProps && !DunWorld.dropProps.__zp) { const od = DunWorld.dropProps; const f = function () { try { return od.apply(this, arguments); } finally { release(); } }; for (const k in od) f[k] = od[k]; f.__zp = 1; DunWorld.dropProps = f; }
    if (typeof BREAK_FX !== 'undefined' && BREAK_FX.prop && !BREAK_FX.prop.__zp) { const op = BREAK_FX.prop; const f = function (Xa, p, o) { if (!p || !isMine(p.kind) || !LIVE || !ready(p.kind) || off()) return op.apply(this, arguments);
        const K = PICS[p.kind], s = LIVE.list.find(q => q.p === p), E = ELC[DEF[p.kind].el], fi = s ? s.fi | 0 : 0, flip = s && s.flip;
        let spr = null; try { const cv = mkc(K.W, K.H), c = cv.getContext('2d'); if (flip) { c.translate(K.W, 0); c.scale(-1, 1); } c.drawImage(K.cv[fi], 0, 0); spr = { cv, ax: flip ? K.W - K.ax : K.ax, ay: K.ay }; } catch (e) { spr = null; }
        let r = false; try { const X = LIVE.X, sk = X && X.Tz ? X.Tz() / K.P : undefined; r = op.call(this, Xa, p, Object.assign({}, o || {}, spr ? { sprite: spr, spriteK: sk } : {}, { cols: E.shard, hot: E.glow, rubble: true })); } catch (e) { r = false; }
        try { burst(LIVE.X, p, K, s); STATS.breaks++; } catch (e) {} if (s) s.gone = true; return r; };
      for (const k in op) f[k] = op[k]; f.__zp = 1; BREAK_FX.prop = f; }
    return true; }
  /* the dungeons' rooms dressed (after the land's own dress: BIOMES[bio].dress, called by genFloor for each room before its flood fill) */
  function dressRoom(bio, o) { const el = BIO_EL[bio]; if (!el || win('__ZP_DRESS') === 0 || (HAS_W && window.__ZP === 0)) return 0; const { rm, i, G, RM, props, R, id, CORR, MW, MH } = o; if (!rm || !G || !props || !RM || !id) return 0;
    const TF = typeof T_FLOOR !== 'undefined' ? T_FLOOR : 1, TG = typeof T_GAP !== 'undefined' ? T_GAP : 2, TS = typeof T_SOLID !== 'undefined' ? T_SOLID : 0, inb = (x, y) => x > 1 && y > 1 && x < MW - 2 && y < MH - 2;
    const fl = (x, y) => inb(x, y) && G[id(x, y)] === TF && RM[id(x, y)] === i && !props.has(id(x, y)), gp = (x, y) => !inb(x, y) || G[id(x, y)] === TG || (RM[id(x, y)] !== i && G[id(x, y)] !== TF && !props.has(id(x, y)));
    const nearC = (x, y) => { if (!CORR) return false; for (let yy = y - 2; yy <= y + 2; yy++) for (let xx = x - 2; xx <= x + 2; xx++) if (inb(xx, yy) && CORR[id(xx, yy)]) return true; return false; };
    const crowd = (x, y) => { for (let yy = y - 2; yy <= y + 2; yy++) for (let xx = x - 2; xx <= x + 2; xx++) if (inb(xx, yy) && props.has(id(xx, yy))) return true; return false; };
    const cx = rm.x + rm.w / 2, cy = rm.y + rm.h / 2, north = [], band = [], cells = rm.cells || [];
    for (const [x, y] of cells) { if (!fl(x, y) || nearC(x, y) || (o.first && Math.hypot(x + 0.5 - cx, y + 0.5 - cy) < 4.5)) continue;
      const ring8 = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]], free8 = ring8.every(([dx, dy]) => fl(x + dx, y + dy));
      if (gp(x, y - 1) && gp(x - 1, y - 1) && gp(x + 1, y - 1) && fl(x - 1, y) && fl(x + 1, y) && fl(x, y + 1) && fl(x - 1, y + 1) && fl(x + 1, y + 1)) north.push([x, y]);
      else if (free8) { let edge = false; for (let yy = y - 2; yy <= y + 2 && !edge; yy++) for (let xx = x - 2; xx <= x + 2; xx++) if (!fl(xx, yy) && !props.has(id(xx, yy)) && gp(xx, yy)) { edge = true; break; } if (edge) band.push([x, y]); } }
    const nT = rm.tiles || cells.length || 80, want = nT < 70 ? 2 : nT < 140 ? 3 : nT < 240 ? 5 : 6, list = KIND_OF[el], placed = []; let n = 0;
    if (FLOOR.G !== G) FLOOR = { G, n: {} }; const cnt = FLOOR.n;
    const far = (x, y) => placed.every(q => Math.hypot(q[0] - x, q[1] - y) >= 3.5);
    /* (the kind this floor has least of, the room's own turn breaking ties; a tall one only where nothing of the room stands behind it) */
    const pick = tallOK => { let best = null, bn = 1e9; for (let t = 0; t < list.length; t++) { const kd = list[(t + i) % list.length]; if (DEF[kd].tall && !tallOK) continue; const c2 = cnt[kd] || 0; if (c2 < bn) { bn = c2; best = kd; } } return best; };
    const take = (C, isN) => { while (C.length && n < want) { const k0 = Math.floor(R() * C.length), [x, y] = C[k0]; C.splice(k0, 1); if (!far(x, y) || crowd(x, y) || !fl(x, y)) continue;
        const tl = isN ? list.filter(k2 => DEF[k2].tall && !cnt[k2]) : [], kind = tl.length ? tl[i % tl.length] : pick(isN || !fl(x, y - 2)); if (!kind) continue;   /* (v487 ZP: a north rim goes first to a tall kind the floor has none of) */ cnt[kind] = (cnt[kind] || 0) + 1;
        const k = id(x, y); G[k] = TS; props.set(k, kind); placed.push([x, y]); n++; } };
    take(north, true); take(band, false); STATS.placed += n; STATS.rooms++; return n; }
  let FLOOR = { G: null, n: {} };
  function hookDress() { if (typeof BIOMES === 'undefined') return; for (const bio in BIO_EL) { const B = BIOMES[bio]; if (!B || B.__zpDress) continue; B.__zpDress = 1; const od = B.dress;
      B.dress = function (o) { if (od) { try { od.apply(this, arguments); } catch (e) {} } try { if (!(HAS_W && (window.__CATHP === 0 || window.__BELP === 0))) dressRoom(bio, o); } catch (e) { if (typeof console !== 'undefined') console.warn('CATH_SCULPT dress', e); } }; } }
  function release() { LIVE = null; BURSTS.length = 0; FLOOR = { G: null, n: {} }; releasePics(); }
  let REG = false;
  function reg() { if (REG) return; const CP = typeof CATH_PROPS !== 'undefined' ? CATH_PROPS : null; if (!CP || !CP.onOver) return; REG = true; CP.onOver.push((Q, X) => layOver(Q, X)); CP.onGround.push((Q, X) => layGround(Q, X)); }
  function hookRift() { try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.threshold; if (!Rf || Rf.__zp || !Rf.stages) return false; Rf.__zp = 1; install(); hookDress();
    const oe = Rf.everyStage; Rf.everyStage = function (X, self, H) { let a = {}; try { a = oe ? oe.apply(this, arguments) || {} : {}; } catch (e) { a = {}; }
      if (off() || !X || !X.F) return a; const el = BIO_EL[X.F.biome]; if (!el || !X.props) return a;
      const list = []; for (const p of X.props) if (isMine(p.kind)) list.push(stateOf(p)); if (!list.length) return a;
      if (LIVE && LIVE.X !== X) releaseLive();
      /* (frames not made on the loading screen: made in play, a few ms a frame; until a kind's loop is whole the engine's plain picture stands) */
      LIVE = { X, el, list, t: 0, queue: [...new Set(list.map(s => s.p.kind))], P: 0 }; reg();
      try { if (H && H.obj) for (const s of list) H.obj({ x: s.p.x, y: s.p.y, r: 0, zp: s, draw: drawObj, cathSculpt: 1 }); STATS.objs += list.length; } catch (e) { if (typeof console !== 'undefined') console.warn('CATH_SCULPT objs', e); }
      return Object.assign({}, a, { update(dt) { if (a.update) a.update(dt); update(dt); burstsTick(dt); } }); };
    const op = Rf.preload; Rf.preload = function (P) { let a = []; try { a = op ? op.apply(this, arguments) || [] : []; } catch (e) { a = []; } let b = []; try { b = warm(P); } catch (e) { b = []; STATS.warm = 'threw ' + e.message; } return a.concat(b); };
    return true; } catch (e) { return false; } }
  let LIVE_P = 0;
  function releaseLive() { LIVE = null; BURSTS.length = 0; }
  /* the loading screen: the stage's sculptures' meshes, then their frames, one job a frame */
  function warm(P) { LIVE_P = 0; STATS.warm = 'no stage'; if (!P || !P.F || off()) return []; const el = BIO_EL[P.F.biome]; STATS.warm = 'not a dungeon'; if (!el || !P.M || !P.M.props) return []; const kinds = new Set(); P.M.props.forEach(k => { if (isMine(k)) kinds.add(k); }); STATS.warm = 'none here'; if (!kinds.size) return [];
    STATS.warm = 'no GPU'; if (!(P.gl || forced()) || !glOK()) return []; STATS.warm = 'warmed ' + kinds.size;
    const Pp = Math.max(16, Math.min(lowFx() ? 52 : PCAP, Math.round(P.T * P.k * DRAWK.world))); LIVE_P = Pp; const jobs = [];
    for (const k of kinds) { jobs.push(() => { if (!PICS[k] || PICS[k].el !== el || PICS[k].P !== Math.round(Pp * (lowFx() ? 0.85 : 1))) { delete PICS[k]; plan(k, Pp, el); } });
      const nf = stillFx() ? 1 : lowFx() ? NF_LO : NF_HI; for (let f = 0; f < nf; f++) jobs.push(() => { const K = PICS[k]; if (K && f < K.nf) bakeFrame(k, f); }); }
    return jobs; }
  install(); hookDress();
  if (!hookRift() && typeof setTimeout === 'function') setTimeout(() => { hookRift(); }, 0);

  const API = { DEF, KINDS, KIND_OF, ELC, STATS, PICS, MESH, plan, bakeFrame, ready, warm, release, install, hook: hookRift, dressRoom, burst, layOver, layGround, glOK, gpuBuffers,
    get live() { return LIVE; }, get mem() { let px = 0, n = 0; for (const k in PICS) for (const cv of PICS[k].cv) if (cv) { px += cv.width * cv.height; n++; } return { n, px, MB: +(px * 4 / 1048576).toFixed(2) }; } };
  if (HAS_W) window.CATH_SCULPT = API;
  return API;
})();
