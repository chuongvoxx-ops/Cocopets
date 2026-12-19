/* ---------- (R13 IM) R13_FX: Rift 13's impacts — every brood attack and stage hazard seen through wind-up, travel, impact and recovery ----------
   The brief (docs/RIFT13-BRIEF-3.md section 4): "Keep readable warning indicators, then show the actual danger through anticipation,
   motion, impact and recovery. A marked strike should visibly land. A shockwave should travel across the floor. A hazard should visibly
   activate and subside. Match effect timing, reach and direction to the damage hitbox, even on walls and ceilings." Fear: wind,
   splintering stone, embers. Love: thorn lashes, luminous pollen. Sadness: glass fractures, rippling water.
   ONE SHARED, POOLED MODULE (the boss files may use it too; it depends on none of them):
     particles   a fixed pool (struct of arrays, oldest overwritten): embers, stone splinters, dust, wind streaks, petals, pollen motes,
                 thorns, glass shards, water drops, sparks. Each is a closed-form path from its spawn (no per-frame update): its ground point
                 drifts with drag, its height rises and falls along the LOCAL UP of the surface it was born on (a wall's up is sideways, a
                 ceiling's is down in the world: the camera's roll turns it upright on screen), it settles where it lands and fades.
                 Drawn as cached sprites, the plain ones in one pass and the glowing ones in one additive pass.
     waves       shockwave rings crossing the floor from a centre to a radius (stone crest, water ripples, glass rim, pollen), as true
                 world circles (the warnings and the hitboxes are circles in the world: the ring's last radius IS the hitbox's edge).
     marks       a lane's or a cone's strike, the exact rectangle / wedge the attack tested, flashing and fading; a lane's trace that
                 follows a moving body (a pounce, a dash, a charge) frame by frame.
     decals      ground marks that fade: cracks, scorch, petal stains, amber, glass fractures, wet ripples, gouges along a lane.
   THE BROOD (R13_FX.brood(type, spec), the specs in the brood files 20zzm2 / 20zzm6 / 20zzm8): each kind's rule (DunAI.mon, in the stage
   files) is wrapped once, when the first Rift 13 stage starts. While a creature attacks, its call is watched: the warning it lays
   (X.warn) is kept as the attack's geometry; the frame it strikes (its state's done/hit turns, or its motion begins or ends) the
   spec's strike runs, and if the pet was struck in that call (X.hurtPet called) the spec's hit runs IN THAT SAME CALL, so the impact is
   spawned on the very frame the damage is dealt, at the very place the rule tested. The wind-up is drawn each frame from the live
   state (its progress S.t / wind), so a falling bell or drop lands exactly as the warning locks.
   Shots (eshots) of every kind in these stages (the herons' rain, an arcane elite's homing orbs) are watched too: one that vanishes at
   the pet bursts there in the stage's flavour, one that breaks on a wall shatters there.
   Layers: the stage's ground (Rf.everyStage, chained: under the creatures) and one air layer laid among the stage's objects with the
   deepest depth (after every creature and the pet, in the rolled world, under the darkness, the HUD and the shots).
   Load: lowFx keeps a third of the decorative particles and half the decals; reduced motion keeps every strike, wave and mark but sends
   fewer pieces flying. Never trimmed: the strike marks, the waves that show a hitbox's edge, the warnings (the engine's own).
   window.__R13_FX = 0: off (the stages exactly as before). R13_FX.log: the last events (strike / hit / hazard / shot), for tests. */
const R13_FX = (() => {
  const TAU = Math.PI * 2, PI = Math.PI, HAS_W = typeof window !== 'undefined';
  const win = k => { try { return HAS_W ? window[k] : undefined; } catch (e) { return undefined; } };
  const off = () => win('__R13_FX') === 0;
  const lowFx = () => typeof st !== 'undefined' && st && !!st.lowFx;
  const calm = () => typeof reduceMotion !== 'undefined' && !!reduceMotion;
  const cl = (v, a, b) => (v < a ? a : v > b ? b : v), sm = u => { u = cl(u, 0, 1); return u * u * (3 - 2 * u); }, eout = u => { u = cl(u, 0, 1); return 1 - (1 - u) * (1 - u); };
  const hexRGB = h => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const rgba = (h, a) => { const [r, g, b] = hexRGB(h); return `rgba(${r},${g},${b},${a})`; };
  let SEED = 12345; const rnd = () => { SEED = (SEED * 16807) % 2147483647; return (SEED - 1) / 2147483646; };
  const doc = () => (typeof document !== 'undefined' ? document : null);

  /* ======================= the stages' flavours ======================= */
  const FLAV = {
    r13fear: { name: 'fear', dust: '#8C7A86', stone: '#3E3250', stoneHi: '#9A86A8', ember: '#FF7A3A', emberHi: '#FFD08A', hot: '#FF3A4E', wind: '#E8DCFF', crack: '#160A12', glow: '#FF6A3A', ring: '#F0D8C8', bronze: '#D9A85A' },
    r13love: { name: 'love', dust: '#E6F0C8', thorn: '#2E5A2A', thornHi: '#7FD08A', petal: '#FFB8D2', petal2: '#FFF6F0', pollen: '#FFF2A8', hot: '#FF4FA8', sap: '#FFB84A', sapHi: '#FFE2A0', glow: '#FFD6E6', ring: '#FFE6F2', vine: '#D2304A' },
    r13sad: { name: 'sad', dust: '#AAB8D0', glass: '#E8F4FF', glassHi: '#FFFFFF', water: '#9FD0FF', waterD: '#2A3C70', hot: '#C8D8F0', amber: '#FFB648', glow: '#BFE6FF', ring: '#DDEEFF', rain: '#C8D8F0' },
  };
  FLAV.r13hall = FLAV.r13fear; FLAV.r13deep = FLAV.r13sad;
  let FL = FLAV.r13fear, BIO = 'r13fear';

  /* ======================= sprites (made once per colour) ======================= */
  const SPR = new Map();
  function spr(key, w, h, paint) { let s = SPR.get(key); if (s) return s; const D = doc(); if (!D) return null; s = D.createElement('canvas'); s.width = w; s.height = h; try { paint(s.getContext('2d'), w, h); } catch (e) { /* */ } SPR.set(key, s); return s; }
  const glow = col => (typeof glowSprite === 'function' ? glowSprite(col) : spr('g' + col, 64, 64, (g) => { const [r, gg, b] = hexRGB(col), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, `rgba(${r},${gg},${b},1)`); gr.addColorStop(0.3, `rgba(${r},${gg},${b},.5)`); gr.addColorStop(1, `rgba(${r},${gg},${b},0)`); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }));
  const puff = col => spr('p' + col, 48, 48, (g) => { const [r, gg, b] = hexRGB(col), gr = g.createRadialGradient(24, 24, 0, 24, 24, 24); gr.addColorStop(0, `rgba(${r},${gg},${b},.55)`); gr.addColorStop(0.6, `rgba(${r},${gg},${b},.25)`); gr.addColorStop(1, `rgba(${r},${gg},${b},0)`); g.fillStyle = gr; g.fillRect(0, 0, 48, 48); });
  const shard = (col, hi, v) => spr('s' + col + hi + v, 24, 24, (g) => { const R = [[0.5, 0.05], [0.78, 0.4], [0.62, 0.95], [0.28, 0.7], [0.2, 0.3]], k = v % 3; g.beginPath(); R.forEach(([x, y], i) => { const jx = x + (k === 1 ? (i % 2 ? 0.08 : -0.06) : k === 2 ? (i % 2 ? -0.05 : 0.07) : 0); i ? g.lineTo(jx * 24, y * 24) : g.moveTo(jx * 24, y * 24); }); g.closePath(); g.fillStyle = col; g.fill(); g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1; g.stroke(); g.beginPath(); g.moveTo(12, 1.5); g.lineTo(18.5, 9.5); g.strokeStyle = hi; g.lineWidth = 1.6; g.stroke(); });
  const petal = (col, edge) => spr('l' + col + edge, 20, 20, (g) => { g.translate(10, 10); g.beginPath(); g.moveTo(0, -9); g.quadraticCurveTo(7, -3, 0, 9); g.quadraticCurveTo(-7, -3, 0, -9); g.fillStyle = col; g.fill(); g.strokeStyle = edge; g.lineWidth = 0.8; g.stroke(); g.beginPath(); g.moveTo(0, -6); g.lineTo(0, 6); g.strokeStyle = 'rgba(255,255,255,.5)'; g.stroke(); });
  const thorn = (col, hi) => spr('t' + col + hi, 24, 12, (g) => { g.beginPath(); g.moveTo(1, 6); g.quadraticCurveTo(10, 1.5, 23, 6); g.quadraticCurveTo(10, 10.5, 1, 6); g.fillStyle = col; g.fill(); g.strokeStyle = hi; g.lineWidth = 1; g.beginPath(); g.moveTo(4, 5); g.lineTo(20, 5.6); g.stroke(); });
  const streak = col => spr('k' + col, 64, 8, (g) => { const [r, gg, b] = hexRGB(col), gr = g.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, `rgba(${r},${gg},${b},0)`); gr.addColorStop(0.7, `rgba(${r},${gg},${b},.75)`); gr.addColorStop(1, `rgba(255,255,255,.95)`); g.fillStyle = gr; g.beginPath(); g.moveTo(0, 4); g.quadraticCurveTo(40, 0.5, 64, 4); g.quadraticCurveTo(40, 7.5, 0, 4); g.fill(); });
  const drop = col => spr('d' + col, 12, 20, (g) => { const [r, gg, b] = hexRGB(col); g.beginPath(); g.moveTo(6, 0); g.quadraticCurveTo(12, 12, 6, 19); g.quadraticCurveTo(0, 12, 6, 0); g.fillStyle = `rgba(${r},${gg},${b},.85)`; g.fill(); g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(4.5, 8, 2, 5); });
  /* ground stamps (64 px, a few variants each): cracks radiating from a pit, a glass fracture (a star of straight white cracks and rings), a
     petal stain, a wet disc with ripples, a scorch with an ember rim */
  function stamp(kind, v) { const F = FL; return spr('m' + kind + F.name + v, 96, 96, (g) => { let s = 1000 + v * 7919; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; g.translate(48, 48); g.lineCap = 'round'; g.lineJoin = 'round';
    if (kind === 'crack' || kind === 'glassfrac') { const glass = kind === 'glassfrac', n = glass ? 9 : 7;
      if (!glass) { const gr = g.createRadialGradient(0, 0, 0, 0, 0, 20); gr.addColorStop(0, 'rgba(10,4,10,.75)'); gr.addColorStop(1, 'rgba(10,4,10,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 20, 0, TAU); g.fill(); }
      for (let i = 0; i < n; i++) { let a = i / n * TAU + r() * 0.5, x = 0, y = 0; g.beginPath(); g.moveTo(0, 0); const L = 30 + r() * 16; for (let d = 0; d < L; d += glass ? 15 : 7) { a += (r() - 0.5) * (glass ? 0.12 : 0.7); x += Math.cos(a) * (glass ? 15 : 7); y += Math.sin(a) * (glass ? 15 : 7); g.lineTo(x, y); if (!glass && r() < 0.25) { const b = a + (r() - 0.5) * 2; g.moveTo(x + Math.cos(b) * 7, y + Math.sin(b) * 7); g.lineTo(x, y); } }
        g.strokeStyle = glass ? 'rgba(255,255,255,.9)' : 'rgba(14,6,12,.9)'; g.lineWidth = glass ? 1.4 : 2.6 - i * 0.12; g.stroke(); if (!glass) { g.strokeStyle = rgba(F.ember || '#FF7A3A', 0.55); g.lineWidth = 0.9; g.stroke(); } }
      if (glass) { g.strokeStyle = 'rgba(220,240,255,.7)'; g.lineWidth = 1; for (const R0 of [10, 22, 35]) { g.beginPath(); for (let i = 0; i <= n; i++) { const a = i / n * TAU + 0.2; i ? g.lineTo(Math.cos(a) * R0, Math.sin(a) * R0) : g.moveTo(Math.cos(a) * R0, Math.sin(a) * R0); } g.stroke(); } } }
    else if (kind === 'scorch') { const gr = g.createRadialGradient(0, 0, 4, 0, 0, 46); gr.addColorStop(0, 'rgba(20,6,8,.75)'); gr.addColorStop(0.6, 'rgba(40,10,10,.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 46, 0, TAU); g.fill(); for (let i = 0; i < 16; i++) { const a = r() * TAU, d = 8 + r() * 30; g.fillStyle = rgba(i % 3 ? (F.ember || '#FF7A3A') : '#FFD08A', 0.7); g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, 0.8 + r() * 1.4, 0, TAU); g.fill(); } }
    else if (kind === 'petals') { for (let i = 0; i < 22; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 40; g.save(); g.translate(Math.cos(a) * d, Math.sin(a) * d); g.rotate(r() * TAU); g.fillStyle = i % 3 ? rgba(F.petal || '#FFB8D2', 0.75) : rgba(F.petal2 || '#FFF6F0', 0.75); g.beginPath(); g.ellipse(0, 0, 5, 2.6, 0, 0, TAU); g.fill(); g.restore(); } for (let i = 0; i < 14; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 44; g.fillStyle = rgba(F.pollen || '#FFF2A8', 0.8); g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, 1.4, 0, TAU); g.fill(); } }
    else if (kind === 'amber') { const gr = g.createRadialGradient(-10, -10, 2, 0, 0, 46); gr.addColorStop(0, 'rgba(255,240,190,.8)'); gr.addColorStop(0.35, rgba(F.sap || '#FFB84A', 0.65)); gr.addColorStop(0.9, rgba('#B86A10', 0.55)); gr.addColorStop(1, 'rgba(120,60,0,0)'); g.fillStyle = gr; g.beginPath(); for (let i = 0; i <= 20; i++) { const a = i / 20 * TAU, R0 = 40 + Math.sin(a * 3 + v) * 4 + r() * 3; i ? g.lineTo(Math.cos(a) * R0, Math.sin(a) * R0) : g.moveTo(Math.cos(a) * R0, Math.sin(a) * R0); } g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc((r() - 0.5) * 50, (r() - 0.5) * 50, 1.5 + r() * 2.5, 0, TAU); g.fill(); } }
    else if (kind === 'wet') { const gr = g.createRadialGradient(0, 0, 4, 0, 0, 46); gr.addColorStop(0, 'rgba(20,30,60,.45)'); gr.addColorStop(0.8, 'rgba(30,50,90,.3)'); gr.addColorStop(1, 'rgba(30,50,90,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 46, 0, TAU); g.fill(); g.strokeStyle = 'rgba(200,225,255,.5)'; g.lineWidth = 1.2; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc((r() - 0.5) * 50, (r() - 0.5) * 50, 2 + r() * 4, 0, TAU); g.stroke(); } }
    else if (kind === 'gouge') { g.setTransform(1, 0, 0, 1, 0, 0); const gr = g.createLinearGradient(0, 0, 0, 96); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.3, 'rgba(14,6,12,.45)'); gr.addColorStop(0.5, 'rgba(8,2,6,.7)'); gr.addColorStop(0.7, 'rgba(14,6,12,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 96, 96); g.strokeStyle = 'rgba(6,2,6,.8)'; g.lineWidth = 1.6; for (let k = 0; k < 4; k++) { g.beginPath(); let y = 30 + r() * 36; g.moveTo(0, y); for (let x = 0; x <= 96; x += 8) { y += (r() - 0.5) * 6; g.lineTo(x, cl(y, 26, 70)); } g.stroke(); } } }); }

  /* ======================= the particle pool ======================= */
  const PN = 420, PX = new Float32Array(PN), PY = new Float32Array(PN), PZ = new Float32Array(PN), VX = new Float32Array(PN), VY = new Float32Array(PN), VZ = new Float32Array(PN), GZ = new Float32Array(PN), DR = new Float32Array(PN),
    T0 = new Float64Array(PN), LF = new Float32Array(PN), SZ = new Float32Array(PN), RO = new Float32Array(PN), VR = new Float32Array(PN), UX = new Float32Array(PN), UY = new Float32Array(PN), KD = new Uint8Array(PN), CI = new Uint16Array(PN), PV = new Uint8Array(PN);
  let PC = 0; const COLS = [], colIx = h => { let i = COLS.indexOf(h); if (i < 0) { COLS.push(h); i = COLS.length - 1; } return i; };
  const K = { EMBER: 1, SHARD: 2, DUST: 3, STREAK: 4, PETAL: 5, MOTE: 6, THORN: 7, GLASS: 8, DROP: 9, SPARK: 10 };
  const ADD = new Uint8Array(16); ADD[K.EMBER] = ADD[K.STREAK] = ADD[K.MOTE] = ADD[K.SPARK] = 1;
  const now = () => (CUR && CUR.X && CUR.X.g ? CUR.X.g.t : 0);
  /* one piece: x,y its ground point (tiles), z its height, v its velocity (tiles/s; vz along the surface's up), g its fall (tiles/s²; <0 rises) */
  function emit(kind, x, y, z, vx, vy, vz, g, life, size, col, o) { const i = PC; PC = (PC + 1) % PN; const th = o && o.th != null ? o.th : surf(x, y);
    PX[i] = x; PY[i] = y; PZ[i] = z; VX[i] = vx; VY[i] = vy; VZ[i] = vz; GZ[i] = g; DR[i] = o && o.drag || 0; T0[i] = now() + (o && o.delay || 0); LF[i] = life; SZ[i] = size; RO[i] = rnd() * TAU; VR[i] = o && o.vr != null ? o.vr : (rnd() - 0.5) * 14; UX[i] = Math.sin(th); UY[i] = -Math.cos(th); KD[i] = kind; CI[i] = colIx(col); PV[i] = (o && o.v) || (rnd() * 3) | 0; ST.parts++; return i; }
  /* how many of n a burst gets now (decoration only: lowFx a third, reduced motion half; at least one) */
  /* the live budget: past it, new decorative pieces thin out (the crowd's own effects, never the strikes' marks and waves) */
  const CAP = () => (lowFx() ? 70 : 170), load = () => { const d = ST.drawn || 0, c = CAP(); return d <= c * 0.6 ? 1 : Math.max(0.12, 1 - (d - c * 0.6) / (c * 0.6)); };
  const share = (n, keep) => { if (keep) return n; let k = n * load(); if (lowFx()) k *= 0.34; if (calm()) k *= 0.5; return Math.max(1, Math.round(k)); };

  /* ======================= the ground lists ======================= */
  const WAVES = [], MARKS = [], DECALS = [], FLASH = [];
  function capPush(L, o, cap) { if (L.length >= cap) { let i = 0; for (let j = 0; j < L.length; j++) if (L[j].deco) { i = j; break; } if (o.deco && !L[i].deco) return o; L.splice(i, 1); } L.push(o); return o; }
  /* a shockwave crossing the floor from r0 to r1 in dur (its last radius the hitbox's edge); sty 'shock' | 'ripple' | 'glass' | 'pollen' | 'wind' */
  function wave(x, y, r0, r1, dur, col, sty, o) { ST.waves++; return capPush(WAVES, Object.assign({ x, y, r0, r1, dur, col, sty: sty || 'shock', t0: now(), w: 0.22, sd: rnd() * 50 }, o || {}), 28); }
  /* a strike's own area flashing: 'line' (x,y,a,len,w) | 'cone' (x,y,a,len,spread) | 'disc' (x,y,r); fade its life */
  function mark(sh, o, col, life, sty) { ST.marks++; return capPush(MARKS, Object.assign({ sh, col, life: life || 0.45, t0: now(), sty: sty || '', sd: rnd() * 50 }, o), 40); }
  function decal(kind, x, y, r, life, o) { const cap = lowFx() ? 14 : 30; ST.decals++; return capPush(DECALS, Object.assign({ kind, x, y, r, life, t0: now(), rot: rnd() * TAU, v: (rnd() * 3) | 0, a: 0, len: 0, w: 0 }, o || {}), cap); }

  /* ======================= the stage now running ======================= */
  let CUR = null;   // { X (the rift's), GX (the game's, from the brood's calls), self, surfAt, air }
  let EID = 0; const LOG = [], logE = e => { e.t = now(); e.f = FRAME; e.id = ++EID; if (LOG.length > 300) LOG.shift(); LOG.push(e); return e; };
  const ST = { parts: 0, waves: 0, marks: 0, decals: 0, strikes: 0, hits: 0, shots: 0, drawn: 0, ms: 0 };
  let FRAME = 0;
  function surf(x, y) { try { const f = CUR && CUR.surfAt; return f ? f(x, y) || 0 : 0; } catch (e) { return 0; } }
  const upOf = th => [Math.sin(th), -Math.cos(th)];

  /* ======================= the brood: each kind's rule watched ======================= */
  const SPECS = {}, ACTIVE = new Map();   // m -> { S, sp, W (the warning: its geometry), launched, landed }
  function brood(type, spec) { SPECS[type] = spec; wrapType(type); }
  function wrapType(type) { if (typeof DunAI === 'undefined' || !DunAI.mon) return false; const f0 = DunAI.mon[type]; if (typeof f0 !== 'function' || f0.__r13fx) return !!f0; const sp = SPECS[type];
    const w = function (m, A, X) {
      if (off() || !CUR) return f0.apply(this, arguments);
      if (X && X.eshots) CUR.GX = X;
      const S0 = m.r13a, watch = !!S0 || m.cd <= 0;
      if (!watch) return f0.apply(this, arguments);
      const P = S0 ? { t: S0.t, done: !!S0.done, hit: !!S0.hit, mode: m.mode, x: m.x, y: m.y } : null;
      const sp2 = spies(X), h0 = X.hurtPet, w0 = X.warn; SPY.m = m; SPY.hurt = null; SPY.warned = null; X.hurtPet = sp2.h; X.warn = sp2.w;
      let out; try { out = f0.apply(this, arguments); } finally { X.hurtPet = h0; X.warn = w0; SPY.m = null; }
      const hurt = SPY.hurt, warned = SPY.warned;
      try { step(m, X, sp, S0, P, hurt, warned); } catch (e) { if (typeof console !== 'undefined' && !step.__w) { step.__w = 1; console.warn('R13_FX ' + type, e); } }
      return out; };
    w.__r13fx = 1; w.__orig = f0; DunAI.mon[type] = w; return true; }
  /* the watch on a creature's call: X.hurtPet and X.warn stood in for while it runs (one pair of stand-ins per X, made again only if
     someone else has wrapped them since; no allocation a call) */
  const SPY = { m: null, hurt: null, warned: null };
  function spies(X) { let S = X.__r13spy; if (S && S.bh === X.hurtPet && S.bw === X.warn) return S; const bh = X.hurtPet, bw = X.warn;
    S = { bh, bw, h: function (d, src, o) { const me = X.me, safe = !!me.dodge || me.inv > 0, r = bh.apply(this, arguments); if (!SPY.hurt) SPY.hurt = { d, landed: !!r || (godMode() && !safe), x: me.x, y: me.y }; return r; },
      w: function (o) { if (!SPY.warned && o && o.src === SPY.m) SPY.warned = Object.assign({}, o); return bw.apply(this, arguments); } };
    try { Object.defineProperty(X, '__r13spy', { value: S, writable: true, configurable: true, enumerable: false }); } catch (e) { X.__r13spy = S; } return S; }
  function wrapAll() { for (const t in SPECS) wrapType(t); }
  const API_FOR_SPEC = () => FXA;
  function step(m, X, sp, S0, P, hurt, warned) {
    const S1 = m.r13a; let A = S0 ? ACTIVE.get(m) : null;
    if (S0 && A && A.S === S0) {
      const W = A.W;
      // the strike: an instant attack resolving (done), a moving one starting (its motion mode) and ending
      if (P && !P.done && S0.done && sp.strike) { ST.strikes++; sp.strike(FXA, m, S0, W, hurt); logE({ k: 'strike', type: m.type, sh: W && W.shape || 'disc', x: W ? W.x : S0.x, y: W ? W.y : S0.y, r: W && W.r, a: W && W.a, len: W && W.len, w: W && W.w, spread: W && W.spread, th: surf(S0.x != null ? S0.x : m.x, S0.y != null ? S0.y : m.y), m }); }
      if (sp.motion && m.mode === sp.motion && !A.launched) { A.launched = true; A.lx = P ? P.x : m.x; A.ly = P ? P.y : m.y; if (sp.launch) sp.launch(FXA, m, S0, W); logE({ k: 'launch', type: m.type, x: A.lx, y: A.ly, a: W && W.a, m }); }
      if (A.launched && sp.motion && sp.tick && m.mode === sp.motion) sp.tick(FXA, m, S0, W, A, P);
      if (A.launched && !A.landed && sp.motion && m.mode !== sp.motion) { A.landed = true; if (sp.land) sp.land(FXA, m, S0, W, A); logE({ k: 'land', type: m.type, x: m.x, y: m.y, m }); }
      if (sp.tickAll) sp.tickAll(FXA, m, S0, W, A, P);
      if (hurt) { ST.hits++; const hx = hurt.x, hy = hurt.y; (sp.hit || petHit)(FXA, m, S0, W, hurt); logE({ k: 'hit', type: m.type, x: hx, y: hy, landed: hurt.landed, sh: W && W.shape || 'disc', wx: W ? W.x : S0.x, wy: W ? W.y : S0.y, r: W && W.r, a: W && W.a, len: W && W.len, w: W && W.w, spread: W && W.spread, mx: m.x, my: m.y, mr: m.r, th: surf(hx, hy), m }); }
      if (S1 !== S0) { ACTIVE.delete(m); if (sp.end) sp.end(FXA, m, S0, W, A); }
    } else if (S0 && !A && hurt) { petHit(FXA, m, S0, null, hurt); }
    if (S1 && S1 !== S0) { const W = warned || (S1.x != null ? { x: S1.x, y: S1.y, a: S1.a, len: S1.len } : null); ACTIVE.set(m, { S: S1, sp, W, t0: now(), launched: false, landed: false, type: m.type }); if (sp.start) sp.start(FXA, m, S1, W); logE({ k: 'aim', type: m.type, sh: W && W.shape || 'disc', x: W ? W.x : m.x, y: W ? W.y : m.y, m }); }
  }

  /* ======================= shared pieces the specs use ======================= */
  /* the pet struck: a flash and a ring on it, pieces of the stage's own matter thrown from the blow, a streak from where it came */
  const godMode = () => { try { return typeof st !== 'undefined' && st && st.dun && !!st.dun.god; } catch (e) { return false; } };
  /* a blow the pet slipped (a dodge, its moment of safety after a hit): only a glancing ring and a few sparks, no burst */
  function graze(x, y) { const fl = FL; wave(x, y, 0.2, 0.75, 0.2, fl.ring, 'wind', { w: 0.08 }); for (let i = 0; i < share(3); i++) { const a = rnd() * TAU; emit(K.SPARK, x, y, 0.3, Math.cos(a) * 2.5, Math.sin(a) * 2.5, 1, 6, 0.3, 0.06, fl.glow, { drag: 3 }); } }
  function petHit(F, m, S, W, hurt) { if (hurt && hurt.landed === false) { graze(hurt.x, hurt.y); return; } const x = hurt.x, y = hurt.y, th = surf(x, y), fl = FL, me = CUR.X.me, z = 0.35;
    const from = m ? Math.atan2(y - m.y, x - m.x) : rnd() * TAU;
    FLASH.push({ x, y, z, t0: now(), life: 0.32, col: fl.hot, r: 0.95, th });
    wave(x, y, 0.15, 1.05, 0.28, fl.ring, fl.name === 'sad' ? 'glass' : fl.name === 'love' ? 'pollen' : 'shock', { w: 0.16 });
    const n = share(9);
    for (let i = 0; i < n; i++) { const a = from + (rnd() - 0.5) * 1.9, v = 2.5 + rnd() * 4;
      if (fl.name === 'fear') emit(i % 3 ? K.SHARD : K.EMBER, x, y, z, Math.cos(a) * v, Math.sin(a) * v, 2 + rnd() * 3, i % 3 ? 14 : -1.5, i % 3 ? 0.7 : 0.6, i % 3 ? 0.22 : 0.13, i % 3 ? fl.stone : fl.ember, { drag: 2 });
      else if (fl.name === 'love') emit(i % 3 ? K.THORN : K.MOTE, x, y, z, Math.cos(a) * v, Math.sin(a) * v, 1.5 + rnd() * 3, i % 3 ? 12 : -1, i % 3 ? 0.6 : 0.9, i % 3 ? 0.28 : 0.12, i % 3 ? fl.thorn : fl.pollen, { drag: 2.5 });
      else emit(i % 3 ? K.GLASS : K.DROP, x, y, z, Math.cos(a) * v, Math.sin(a) * v, 2 + rnd() * 3, 14, 0.65, i % 3 ? 0.2 : 0.13, i % 3 ? fl.glass : fl.water, { drag: 2 }); }
    for (let i = 0; i < share(3); i++) { const a = from + (rnd() - 0.5) * 0.5; emit(K.STREAK, x - Math.cos(a) * 0.6, y - Math.sin(a) * 0.6, z, Math.cos(a) * 9, Math.sin(a) * 9, 0, 0, 0.16, 0.5, fl.name === 'fear' ? fl.emberHi : fl.glow, { drag: 6 }); }
    if (me) me.__r13hit = now(); }
  /* a burst of the stage's matter at x,y (ground), n pieces, speed v, thrown up vz */
  function debris(x, y, n, o) { o = o || {}; const fl = FL, nn = share(n, o.keep), v0 = o.v || 3, vz0 = o.vz || 3.5, th = surf(x, y), z = o.z || 0, r0 = o.r || 0;
    for (let i = 0; i < nn; i++) { const a = o.a != null ? o.a + (rnd() - 0.5) * (o.spread || 1) : rnd() * TAU, v = v0 * (0.4 + rnd() * 0.8), px = x + Math.cos(a) * r0 * rnd(), py = y + Math.sin(a) * r0 * rnd();
      const kind = o.kind || (fl.name === 'fear' ? K.SHARD : fl.name === 'love' ? (i % 2 ? K.PETAL : K.THORN) : K.GLASS), col = o.col || (fl.name === 'fear' ? (i % 3 ? fl.stone : fl.stoneHi) : fl.name === 'love' ? (i % 2 ? fl.petal : fl.thorn) : fl.glass);
      emit(kind, px, py, z, Math.cos(a) * v, Math.sin(a) * v, vz0 * (0.5 + rnd() * 0.8), kind === K.PETAL ? 3 : 15, o.life || (kind === K.PETAL ? 1.3 : 0.9), (o.size || (kind === K.PETAL || kind === K.THORN ? 0.3 : 0.24)) * (0.7 + rnd() * 0.6), col, { drag: kind === K.PETAL ? 3 : 1.6, th }); } }
  function dust(x, y, n, o) { o = o || {}; const nn = share(n), th = surf(x, y); for (let i = 0; i < nn; i++) { const a = o.a != null ? o.a + (rnd() - 0.5) * (o.spread || 1.2) : rnd() * TAU, v = (o.v || 1.4) * (0.4 + rnd()), r0 = (o.r || 0) * Math.sqrt(rnd());
    emit(K.DUST, x + Math.cos(a) * r0, y + Math.sin(a) * r0, 0.05, Math.cos(a) * v, Math.sin(a) * v, 0.5 + rnd() * 0.6, -0.2, o.life || 0.8, (o.size || 0.45) * (0.7 + rnd() * 0.6), o.col || FL.dust, { drag: 2.5, th }); } }
  function motes(x, y, n, o) { o = o || {}; const nn = share(n), th = surf(x, y); for (let i = 0; i < nn; i++) { const a = rnd() * TAU, v = (o.v || 1) * (0.3 + rnd()), r0 = (o.r || 0) * Math.sqrt(rnd());
    emit(o.kind || K.MOTE, x + Math.cos(a) * r0, y + Math.sin(a) * r0, o.z || 0.1, Math.cos(a) * v, Math.sin(a) * v, (o.vz != null ? o.vz : 1.2) * (0.5 + rnd()), o.g != null ? o.g : -0.6, (o.life || 1.1) * (0.7 + rnd() * 0.6), (o.size || 0.09) * (0.7 + rnd() * 0.6), o.col || FL.glow, { drag: 1.5, th }); } }
  /* streaks of wind (or light) flowing along a lane a, from s0 to s1 tiles along it, w wide */
  function lanestreaks(x, y, a, s0, s1, w, n, col, spd, life) { const ca = Math.cos(a), sa = Math.sin(a), nn = share(n); for (let i = 0; i < nn; i++) { const s = s0 + (s1 - s0) * rnd(), o = (rnd() - 0.5) * w; emit(K.STREAK, x + ca * s - sa * o, y + sa * s + ca * o, 0.2 + rnd() * 0.5, ca * spd, sa * spd, 0, 0, life || 0.28, 0.45 + rnd() * 0.4, col || FL.wind, { drag: 1, delay: rnd() * 0.06 }); } }
  const FXA = { K, FLAV: () => FL, emit, load: () => load() * (lowFx() ? 0.4 : 1) * (calm() ? 0.6 : 1), wave, mark, decal, debris, dust, motes, lanestreaks, petHit, surf, upOf, now, rnd, share, flash: (x, y, r, col, life, z) => FLASH.push({ x, y, z: z || 0, t0: now(), life: life || 0.3, col, r, th: surf(x, y) }), log: logE, lowFx, calm };

  /* ======================= hazards (the stages' own: amber patches, rain marks, rings) ======================= */
  /* a hazard laid at x,y radius r for life s: it activates (a splash, its edge drawn crisply), holds, and subsides (shrinking, drying) */
  const HAZ = [];
  function hazard(kind, x, y, r, life, o) { const h = capPush(HAZ, Object.assign({ kind, x, y, r, life, t0: now(), sd: rnd() * 50 }, o || {}), 24); logE({ k: 'hazard', kind, x, y, r, life }); return h; }
  FXA.hazard = hazard;

  /* ======================= shots: every eshot watched; one gone at the pet bursts there, one gone on a wall shatters there ======================= */
  const SEEN = [];
  let LASTHP = null;
  function scanShots() { const GX = CUR && CUR.GX; if (!GX || !GX.eshots) return; const E = GX.eshots, me = CUR.X.me, fr = FRAME, hpDrop = LASTHP != null && me.hp < LASTHP - 1e-6; LASTHP = me.hp;
    for (let i = 0; i < E.length; i++) { const b = E[i]; if (b.mine) continue; if (b.__fxf == null) SEEN.push(b); b.__fxf = fr; b.__fx = b.x; b.__fy = b.y; }
    for (let i = SEEN.length - 1; i >= 0; i--) { const b = SEEN[i]; if (b.__fxf === fr) continue; SEEN.splice(i, 1); if (b.lob) continue;
      const OY = 0.25, dP = Math.hypot(me.x - b.__fx, me.y - OY * 0.5 - b.__fy), hitPet = !me.dead && dP < (me.r || 0.4) + (b.r || 0.16) + 0.45;
      const tx = Math.floor(b.__fx + (b.vx || 0) * 0.03), ty = Math.floor(b.__fy + (b.vy || 0) * 0.03), solid = typeof T_SOLID !== 'undefined' && CUR.X.tileAt ? CUR.X.tileAt(tx, ty) === T_SOLID : false;
      if (hitPet) { ST.shots++; shotBurst(b.__fx, b.__fy, b, true); petHit(FXA, null, null, null, { x: me.x, y: me.y, d: b.dmg, landed: hpDrop || (godMode() && !me.dodge) }); logE({ k: 'shot', at: 'pet', x: b.__fx, y: b.__fy, px: me.x, py: me.y, col: b.color }); }
      else if (solid || (b.life > -0.05 && b.t < 3.9 && b.life <= 0)) { shotBurst(b.__fx, b.__fy, b, false); logE({ k: 'shot', at: solid ? 'wall' : 'gone', x: b.__fx, y: b.__fy, col: b.color }); } }
    if (SEEN.length > 400) SEEN.splice(0, SEEN.length - 400); }
  function shotBurst(x, y, b, pet) { const fl = FL, a = Math.atan2(b.vy || 0, b.vx || 1) + PI, col = b.color || fl.hot;
    FLASH.push({ x, y, z: 0.25, t0: now(), life: 0.22, col, r: pet ? 0.7 : 0.45, th: surf(x, y) });
    wave(x, y, 0.1, pet ? 0.8 : 0.55, 0.24, fl.name === 'sad' ? fl.ring : col, fl.name === 'sad' ? 'glass' : fl.name === 'love' ? 'pollen' : 'shock', { w: 0.12 });
    const n = share(pet ? 7 : 4); for (let i = 0; i < n; i++) { const aa = a + (rnd() - 0.5) * 2.2, v = 2 + rnd() * 3;
      emit(fl.name === 'sad' ? K.GLASS : fl.name === 'love' ? K.MOTE : K.EMBER, x, y, 0.25, Math.cos(aa) * v, Math.sin(aa) * v, 1 + rnd() * 2, fl.name === 'love' ? -0.5 : 9, 0.5, 0.11, fl.name === 'sad' ? fl.glass : fl.name === 'love' ? fl.pollen : col, { drag: 2.5 }); }
    if (!pet) decal(fl.name === 'sad' ? 'glassfrac' : fl.name === 'love' ? 'petals' : 'scorch', x, y, 0.4, 1.2); }

  /* ======================= drawing ======================= */
  function drawGround(c) { if (off() || !CUR) return; const t0 = typeof performance !== 'undefined' ? performance.now() : 0; FRAME++;
    try { scanShots(); } catch (e) { /* */ }
    const X = CUR.X, T = X.Tz(), t = now(), W = X.W ? X.W() : 2000, H = X.H ? X.H() : 2000, vis = (sx, sy, R) => sx + R > -60 && sx - R < W + 60 && sy + R > -60 && sy - R < H + 60;
    // the decals (under everything of ours)
    for (let i = DECALS.length - 1; i >= 0; i--) { const d = DECALS[i], age = t - d.t0; if (age > d.life || age < -1) { DECALS.splice(i, 1); continue; } const k = Math.min(1, age / 0.06) * (1 - sm((age - d.life * 0.55) / (d.life * 0.45)));
      const Xs = X.sx(d.x), Ys = X.sy(d.y); if (!vis(Xs, Ys, (d.r + d.len) * T)) continue;
      c.save(); c.globalAlpha = k * (d.alpha || 0.85);
      if (d.kind === 'gouge') { const len = d.grow ? d.len * cl(d.grow(), 0, 1) : d.len; if (len > 0.05) { const im = stamp('gouge', d.v); c.translate(Xs, Ys); c.rotate(d.a); if (im) c.drawImage(im, 0, -d.w * T / 2, len * T, d.w * T); } }
      else { const im = stamp(d.kind, d.v), R = d.r * T * (d.grow ? 0.7 + 0.3 * eout(age / 0.25) : 1); c.translate(Xs, Ys); c.rotate(d.rot); if (im) c.drawImage(im, -R, -R, R * 2, R * 2); }
      c.restore(); }
    // the hazards (each its own life)
    for (let i = HAZ.length - 1; i >= 0; i--) { const h = HAZ[i], age = t - h.t0; if (age > h.life + 0.6) { HAZ.splice(i, 1); continue; } if (h.alive && !h.alive()) { if (!h.endT) h.endT = t; if (t - h.endT > 0.6) { HAZ.splice(i, 1); continue; } } drawHazard(c, X, T, h, age, t); }
    // the marks: a strike's own area (a lane, a wedge, a disc), a trace behind a moving body
    for (let i = MARKS.length - 1; i >= 0; i--) { const q = MARKS[i], age = t - q.t0; if (age > q.life) { MARKS.splice(i, 1); continue; } drawMark(c, X, T, q, age); }
    // the waves crossing the floor
    for (let i = WAVES.length - 1; i >= 0; i--) { const w = WAVES[i], age = t - w.t0; if (age > w.dur + (w.tail || 0.25)) { WAVES.splice(i, 1); continue; } if (age < 0) continue; drawWave(c, X, T, w, age, vis); }
    // the wind-ups' ground parts (shadows of what falls, a lane kindling)
    for (const [m, A] of ACTIVE) { if (m.dead || m.r13a !== A.S) { ACTIVE.delete(m); continue; } if (A.sp.ground) { c.save(); try { A.sp.ground(c, GA, m, A.S, A.W, A); } catch (e) { /* */ } c.restore(); } }
    if (t0) ST.ms = ST.ms * 0.95 + ((performance.now() - t0)) * 0.05; }
  function drawWave(c, X, T, w, age, vis) { const u = cl(age / w.dur, 0, 1), R = (w.r0 + (w.r1 - w.r0) * eout(u)) * T, Xs = X.sx(w.x), Ys = X.sy(w.y); if (!vis(Xs, Ys, R + 10)) return;
    const fade = age > w.dur ? 1 - (age - w.dur) / (w.tail || 0.25) : 1, lw = Math.max(1.5, w.w * T);
    c.save();
    if (w.sty === 'ripple') { for (let k = 0; k < (w.n || 3); k++) { const rr = R - k * T * 0.22; if (rr <= 2) continue; c.globalAlpha = (0.75 - k * 0.2) * fade * (1 - u * 0.4); c.strokeStyle = k ? rgba(w.col, 0.7) : '#FFFFFF'; c.lineWidth = Math.max(1, lw * (k ? 0.35 : 0.5)); c.beginPath(); c.arc(Xs, Ys, rr, 0, TAU); c.stroke(); } }
    else if (w.sty === 'glass') { c.globalAlpha = 0.9 * fade; c.strokeStyle = '#FFFFFF'; c.lineWidth = Math.max(1, lw * 0.45); c.beginPath(); c.arc(Xs, Ys, R, 0, TAU); c.stroke(); c.strokeStyle = rgba(w.col, 0.8); c.lineWidth = Math.max(1, lw * 0.25); const n = 12; c.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * TAU + w.sd, l = T * (0.12 + 0.12 * ((i * 7 + (w.sd | 0)) % 3)); c.moveTo(Xs + Math.cos(a) * R, Ys + Math.sin(a) * R); c.lineTo(Xs + Math.cos(a + 0.05) * (R - l), Ys + Math.sin(a + 0.05) * (R - l)); } c.stroke(); }
    else if (w.sty === 'pollen') { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5 * fade; c.strokeStyle = rgba(w.col, 0.9); c.lineWidth = lw * 1.4; c.beginPath(); c.arc(Xs, Ys, R, 0, TAU); c.stroke(); c.globalAlpha = 0.9 * fade; c.strokeStyle = '#FFFFFF'; c.lineWidth = Math.max(1, lw * 0.3); c.stroke(); const im = glow(FL.pollen || w.col); if (im) { const n = 10, s = T * 0.22; for (let i = 0; i < n; i++) { const a = i / n * TAU + w.sd + u; c.drawImage(im, Xs + Math.cos(a) * R - s / 2, Ys + Math.sin(a) * R - s / 2, s, s); } } }
    else if (w.sty === 'wind') { const a0 = w.arc ? w.arc[0] : 0, a1 = w.arc ? w.arc[1] : TAU; c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.globalAlpha = 0.85 * fade * (1 - u * 0.5); c.strokeStyle = rgba(w.col, 0.9); c.lineWidth = Math.max(1.2, lw * 0.6); c.beginPath(); c.arc(Xs, Ys, R, a0, a1); c.stroke(); c.strokeStyle = '#FFFFFF'; c.lineWidth = Math.max(1, lw * 0.22); c.stroke(); }
    else { // 'shock': a dark crest of grit, a bright rim just inside it, a faint wash behind
      c.globalAlpha = 0.28 * fade * (1 - u); c.fillStyle = rgba(w.col, 0.5); c.beginPath(); c.arc(Xs, Ys, R, 0, TAU); c.fill();
      c.globalAlpha = 0.7 * fade; c.strokeStyle = 'rgba(16,8,14,.75)'; c.lineWidth = lw; c.beginPath(); c.arc(Xs, Ys, R, 0, TAU); c.stroke();
      c.globalAlpha = 0.95 * fade; c.strokeStyle = rgba(w.col, 1); c.lineWidth = Math.max(1, lw * 0.4); c.beginPath(); c.arc(Xs, Ys, Math.max(1, R - lw * 0.45), 0, TAU); c.stroke(); }
    c.restore(); }
  const laneSpr = col => spr('ln' + col, 4, 64, (g) => { const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, rgba(col, 0)); gr.addColorStop(0.25, rgba(col, 0.55)); gr.addColorStop(0.5, 'rgba(255,255,255,.75)'); gr.addColorStop(0.75, rgba(col, 0.55)); gr.addColorStop(1, rgba(col, 0)); g.fillStyle = gr; g.fillRect(0, 0, 4, 64); });
  function drawMark(c, X, T, q, age) { const k = 1 - sm(age / q.life), Xs = X.sx(q.x), Ys = X.sy(q.y), col = q.col; c.save(); c.globalCompositeOperation = 'lighter';
    if (q.sh === 'line') { const len = (q.grow ? cl(q.grow(), 0, 1) : 1) * q.len * T, w = q.w * T; c.translate(Xs, Ys); c.rotate(q.a); const im = laneSpr(col);
      c.globalAlpha = k; if (im && len > 1) c.drawImage(im, 0, -w / 2, len, w); c.strokeStyle = rgba(col, 0.9); c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, -w / 2); c.lineTo(len, -w / 2); c.moveTo(0, w / 2); c.lineTo(len, w / 2); c.stroke();
      if (q.grow && len > 1 && len < q.len * T) { const s2 = w * 1.6, im2 = glow('#FFFFFF'); c.globalAlpha = 0.8 * k; if (im2) c.drawImage(im2, len - s2 / 2, -s2 / 2, s2, s2); } }
    else if (q.sh === 'cone') { const L = q.len * T; c.translate(Xs, Ys); c.rotate(q.a); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, L, -q.spread, q.spread); c.closePath(); c.globalAlpha = 0.4 * k; c.fillStyle = col; c.fill(); c.globalAlpha = k; c.strokeStyle = rgba(col, 0.95); c.lineWidth = 2; c.stroke();
      const im = glow('#FFFFFF'), s2 = L * 0.9; c.globalAlpha = 0.5 * k; if (im) c.drawImage(im, L * 0.05, -s2 * 0.3, s2 * 0.7, s2 * 0.6); }
    else { const R = q.r * T, im = glow(col), im2 = glow('#FFFFFF'); c.globalAlpha = 0.8 * k; if (im) c.drawImage(im, Xs - R * 1.05, Ys - R * 1.05, R * 2.1, R * 2.1); c.globalAlpha = 0.45 * k; if (im2) c.drawImage(im2, Xs - R * 0.6, Ys - R * 0.6, R * 1.2, R * 1.2); c.globalAlpha = k; c.strokeStyle = rgba(col, 0.95); c.lineWidth = 2; c.beginPath(); c.arc(Xs, Ys, R, 0, TAU); c.stroke(); }
    c.restore(); }
  function drawHazard(c, X, T, h, age, t) { const Xs = X.sx(h.x), Ys = X.sy(h.y), on = sm(age / 0.12), left = h.life - age, sub = left < 0.9 ? sm(1 - left / 0.9) : 0, R = h.r * T * (1 - 0.25 * sub) * (0.85 + 0.15 * eout(age / 0.2)), ended = h.endT ? sm((t - h.endT) / 0.5) : 0, k = on * (1 - Math.max(sub * 0.85, ended));
    if (k <= 0.01) return; c.save();
    if (h.kind === 'amber') { const im = stamp('amber', (h.sd | 0) % 3); c.globalAlpha = 0.85 * k; if (im) c.drawImage(im, Xs - R * 1.08, Ys - R * 1.08, R * 2.16, R * 2.16);
      // its sticky surface: slow bubbles swelling and popping, a glint sliding round its edge; drying: cracks over it
      c.globalAlpha = k; c.strokeStyle = rgba('#FFF0C0', 0.8); c.lineWidth = Math.max(1, T * 0.03); for (let i = 0; i < 3; i++) { const ph = (age * 0.7 + i / 3 + h.sd) % 1, a = h.sd * 3 + i * 2.1, d = R * 0.45; c.beginPath(); c.arc(Xs + Math.cos(a) * d, Ys + Math.sin(a) * d, T * 0.06 * (0.3 + ph), 0, TAU); c.stroke(); }
      c.globalCompositeOperation = 'lighter'; const ga = age * 1.4 + h.sd; c.globalAlpha = 0.6 * k; c.strokeStyle = rgba('#FFE8B0', 0.9); c.lineWidth = Math.max(1.2, T * 0.05); c.beginPath(); c.arc(Xs, Ys, R * 0.92, ga, ga + 0.7); c.stroke();
      if (sub > 0) { c.globalCompositeOperation = 'source-over'; c.globalAlpha = sub * 0.8; c.strokeStyle = 'rgba(90,50,10,.8)'; c.lineWidth = 1; c.beginPath(); for (let i = 0; i < 6; i++) { const a = i + h.sd; c.moveTo(Xs, Ys); c.lineTo(Xs + Math.cos(a) * R * 0.8, Ys + Math.sin(a) * R * 0.8); } c.stroke(); } }
    else if (h.kind === 'wet') { const im = stamp('wet', (h.sd | 0) % 3); c.globalAlpha = 0.7 * k; if (im) c.drawImage(im, Xs - R, Ys - R, R * 2, R * 2); c.strokeStyle = 'rgba(220,235,255,.7)'; c.lineWidth = 1; for (let i = 0; i < 2; i++) { const ph = (age * 0.9 + i * 0.5) % 1; c.globalAlpha = 0.6 * k * (1 - ph); c.beginPath(); c.arc(Xs, Ys, R * (0.2 + 0.75 * ph), 0, TAU); c.stroke(); } }
    c.restore(); }

  /* the air: the particles, the flashes, the wind-ups' air parts. Drawn among the stage's objects with the deepest depth */
  function drawAir(c) { if (off() || !CUR) return; const t0 = typeof performance !== 'undefined' ? performance.now() : 0; const X = CUR.X, T = X.Tz(), t = now(), W = X.W ? X.W() : 2000, H = X.H ? X.H() : 2000; let n = 0;
    // the wind-ups (what gathers, what falls) and the motions' air parts
    for (const [m, A] of ACTIVE) { if (m.dead || m.r13a !== A.S || !A.sp.air) continue; c.save(); try { A.sp.air(c, GA, m, A.S, A.W, A); } catch (e) { /* */ } c.restore(); }
    const t1 = t0 ? performance.now() : 0;
    // the particles: the plain ones, then the glowing ones
    for (let pass = 0; pass < 2; pass++) { c.save(); if (pass) c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < PN; i++) { const L = LF[i]; if (!(L > 0)) continue; const age = t - T0[i]; if (age < 0) continue; if (age > L) { LF[i] = 0; continue; } const kd = KD[i]; if (ADD[kd] !== pass) continue;
        let a2 = age; const g = GZ[i]; let h = PZ[i] + VZ[i] * a2 - 0.5 * g * a2 * a2, landed = false;
        if (g > 0 && h < 0) { const vz = VZ[i], tl = (vz + Math.sqrt(Math.max(0, vz * vz + 2 * g * PZ[i]))) / g; a2 = Math.min(age, tl); h = 0; landed = true; }
        const dr = DR[i], f = dr > 0 ? (1 - Math.exp(-dr * a2)) / dr : a2, gx = PX[i] + VX[i] * f, gy = PY[i] + VY[i] * f;
        const Xs = X.sx(gx) + UX[i] * h * T, Ys = X.sy(gy) + UY[i] * h * T; if (Xs < -40 || Xs > W + 40 || Ys < -40 || Ys > H + 40) continue;
        const u = age / L, col = COLS[CI[i]], s = SZ[i] * T; let al = (kd === K.DUST || kd === K.MOTE) && u < 0.1 ? u / 0.1 : 1 - sm((u - 0.55) / 0.45); if (landed && kd !== K.DUST) al *= 0.85;
        c.globalAlpha = al; n++;
        if (kd === K.EMBER || kd === K.SPARK || kd === K.MOTE) { const im = glow(col), ss = s * (kd === K.MOTE ? 2.4 : 2) * (kd === K.EMBER ? 0.8 + 0.4 * Math.sin(age * 30 + i) : 1); if (im) c.drawImage(im, Xs - ss / 2, Ys - ss / 2, ss, ss); if (kd !== K.MOTE) { const im2 = glow('#FFFFFF'), s2 = ss * 0.35; if (im2) c.drawImage(im2, Xs - s2 / 2, Ys - s2 / 2, s2, s2); } }
        else if (kd === K.STREAK) { const im = streak(col); if (!im) continue; const svx = VX[i] * Math.exp(-dr * a2), svy = VY[i] * Math.exp(-dr * a2), ang = Math.atan2(svy, svx), Ls = s * 2.2, Ws = Math.max(2, s * 0.22); c.save(); c.translate(Xs, Ys); c.rotate(ang); c.drawImage(im, -Ls, -Ws / 2, Ls, Ws); c.restore(); }
        else if (kd === K.DUST) { const im = puff(col), ss = s * (1 + u * 1.4); if (im) { c.globalAlpha = al * 0.8; c.drawImage(im, Xs - ss / 2, Ys - ss / 2, ss, ss); } }
        else { const im = kd === K.SHARD ? shard(col, FL.stoneHi || '#FFFFFF', PV[i]) : kd === K.GLASS ? shard(col, '#FFFFFF', PV[i]) : kd === K.PETAL ? petal(col, FL.hot || '#FF4FA8') : kd === K.THORN ? thorn(col, FL.thornHi || '#7FD08A') : drop(col); if (!im) continue;
          const rot = landed ? RO[i] + VR[i] * a2 : RO[i] + VR[i] * age, sw = kd === K.PETAL ? Math.cos(age * 7 + i) : 1; c.save(); c.translate(Xs, Ys); c.rotate(kd === K.DROP ? Math.atan2(UY[i], UX[i]) + PI / 2 : rot); if (kd === K.PETAL) c.scale(Math.max(0.25, Math.abs(sw)), 1); c.drawImage(im, -s / 2, -s / 2, s, s * (kd === K.THORN ? 0.5 : kd === K.DROP ? 1.6 : 1)); c.restore();
          if (kd === K.GLASS && !landed && ((i + (age * 20 | 0)) % 4 === 0)) { const im2 = glow('#FFFFFF'), s2 = s * 1.4; c.globalCompositeOperation = 'lighter'; if (im2) c.drawImage(im2, Xs - s2 / 2, Ys - s2 / 2, s2, s2); c.globalCompositeOperation = 'source-over'; } } }
      c.restore(); }
    if (t0) ST.ptMs = (ST.ptMs || 0) * 0.95 + (performance.now() - t1) * 0.05, ST.actMs = (ST.actMs || 0) * 0.95 + (t1 - t0) * 0.05;
    // Love's amber holding the pet (the slow): strands of honey at its feet while it lasts
    { const me = X.me; if (FL.name === 'love' && me && !me.dead && me.chill > 0) { const k = Math.min(1, me.chill / 0.3), th = surf(me.x, me.y), up = upOf(th), Xs = X.sx(me.x), Ys = X.sy(me.y); c.save(); c.globalAlpha = 0.7 * k; c.strokeStyle = rgba(FL.sap, 0.9); c.lineWidth = Math.max(1.2, T * 0.04); c.beginPath(); for (let i = 0; i < 4; i++) { const ox = (i - 1.5) * T * 0.16, hh = T * (0.18 + 0.08 * Math.sin(t * 5 + i)); c.moveTo(Xs + ox, Ys); c.lineTo(Xs + ox * 0.6 + up[0] * hh, Ys + up[1] * hh); } c.stroke(); c.globalCompositeOperation = 'lighter'; const im = glow(FL.sapHi); if (im) c.drawImage(im, Xs - T * 0.3, Ys - T * 0.15, T * 0.6, T * 0.3); c.restore(); } }
    // the flashes (a blow landing on the pet; a shot bursting)
    c.save(); c.globalCompositeOperation = 'lighter'; for (let i = FLASH.length - 1; i >= 0; i--) { const q = FLASH[i], age = t - q.t0; if (age > q.life) { FLASH.splice(i, 1); continue; } const u = age / q.life, up = upOf(q.th), Xs = X.sx(q.x) + up[0] * q.z * T, Ys = X.sy(q.y) + up[1] * q.z * T, R = q.r * T * (0.6 + 0.6 * eout(u));
      c.globalAlpha = (1 - u) * 0.9; const im = glow(q.col), im2 = glow('#FFFFFF'); if (im) c.drawImage(im, Xs - R, Ys - R, R * 2, R * 2); if (im2 && u < 0.5) { const r2 = R * 0.45; c.drawImage(im2, Xs - r2, Ys - r2, r2 * 2, r2 * 2); }
      if (u < 0.6) { c.strokeStyle = '#FFFFFF'; c.lineWidth = Math.max(1.2, T * 0.05 * (1 - u)); const n2 = 6; c.beginPath(); for (let k = 0; k < n2; k++) { const a = k / n2 * TAU + q.t0 * 7, r0 = R * 0.35, r1 = R * (0.75 + 0.3 * u); c.moveTo(Xs + Math.cos(a) * r0, Ys + Math.sin(a) * r0); c.lineTo(Xs + Math.cos(a) * r1, Ys + Math.sin(a) * r1); } c.stroke(); } }
    c.restore();
    ST.drawn = n; if (t0) ST.airMs = (ST.airMs || 0) * 0.95 + (performance.now() - t0) * 0.05; }

  /* helpers the specs' painters use (screen points, the local up, sprites) */
  const GA = {
    get X() { return CUR.X; }, get T() { return CUR.X.Tz(); }, get t() { return now(); }, FL: () => FL, K, glow, puff, shard, petal, thorn, streak, drop, stamp, rgba, sm, eout, cl, surf, upOf, rnd,
    /* the screen point of world (x,y) raised h tiles along the surface's up there */
    at(x, y, h, th) { const X = CUR.X, T = X.Tz(), up = upOf(th != null ? th : surf(x, y)); return [X.sx(x) + up[0] * h * T, X.sy(y) + up[1] * h * T]; },
    blit(c, im, x, y, s, a) { if (!im) return; c.globalAlpha = a; c.drawImage(im, x - s / 2, y - s / 2, s, s); },
  };

  /* ======================= the layer, laid over every Rift 13 stage (RIFT_BY_ID.rlyeh.everyStage, chained) ======================= */
  function attach(X, self) {
    if (off()) return null;
    const bio = (X.F && X.F.biome) || 'r13fear'; BIO = bio; FL = FLAV[bio] || FLAV.r13fear;
    // a new stage: everything of the last one let go
    for (let i = 0; i < PN; i++) LF[i] = 0; WAVES.length = MARKS.length = DECALS.length = FLASH.length = HAZ.length = SEEN.length = 0; ACTIVE.clear();
    LASTHP = null; CUR = { X, self, GX: null, surfAt: (x, y) => { const M = self && self.mod; return M && M.surfAt ? M.surfAt(x, y) : 0; } };
    wrapAll();
    // the air layer: one object among the stage's with the deepest depth (no position: drawn unturned, in the rolled world)
    const air = { y: 1e9, dy: 0, r: 0, ch: 0, label: '', r13fx: true, draw: c => { try { drawAir(c); } catch (e) { /* (only pictures) */ } } };
    if (self && Array.isArray(self.objs)) self.objs.push(air); CUR.air = air;
    return { update(dt) { /* (closed-form: nothing to step) */ }, drawGround(c) { try { drawGround(c); } catch (e) { if (typeof console !== 'undefined' && !attach.__w) { attach.__w = 1; console.warn('R13_FX ground', e); } } } };
  }
  function hookRift() { try { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.rlyeh; if (!Rf) return false; if (Rf.__r13fx) return true; Rf.__r13fx = 1; const es0 = Rf.everyStage;
    Rf.everyStage = function (X, self, H) { const a = (typeof es0 === 'function' ? es0.apply(this, arguments) : null) || {}; let L = null; try { L = attach(X, self); } catch (e) { L = null; } if (!L) return a;
      return Object.assign({}, a, { update(dt) { if (a.update) a.update(dt); }, drawGround(c) { if (a.drawGround) a.drawGround(c); L.drawGround(c); } }); };
    return true; } catch (e) { return false; } }
  if (!hookRift() && typeof setTimeout === 'function') setTimeout(hookRift, 0);

  return { brood, hookRift, attach, FX: FXA, GA, FLAV, LOG, get log() { return LOG; }, stats: () => Object.assign({ live: (() => { let n = 0; const t = now(); for (let i = 0; i < PN; i++) if (LF[i] > 0 && t - T0[i] <= LF[i]) n++; return n; })(), waves: WAVES.length, marks: MARKS.length, decals: DECALS.length, haz: HAZ.length, active: ACTIVE.size }, ST),
    get active() { return ACTIVE; }, get cur() { return CUR; }, lists: () => ({ WAVES, MARKS, DECALS, FLASH, HAZ }), specs: SPECS, wave, mark, decal, debris, dust, motes, emit, hazard, petHit: (x, y, m) => petHit(FXA, m || null, null, null, { x, y, landed: true }), K };
})();
if (typeof window !== 'undefined') window.R13_FX = R13_FX;
