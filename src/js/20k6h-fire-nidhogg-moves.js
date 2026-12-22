/* ---------- Fire's Nidhogg (11th Fire ult): the two Strongs (Fireballs, Flare) ----------
   The dragon, free flight, Dive Bomb, the Ultima meter, the HUD and the cooldowns live in 20k6g (U.nidhogg); Ultima is
   20k6i. This file adds NM.fireballs(ctx), NM.flare(ctx), NM.TUNE_S and NM.warmS to the NIDHOGG_MOVES contract
   (docs/FIRE-NIDHOGG-GAMEPLAY-BRIEF.md). Every hit goes through ctx.hit / ctx.hitArea. No timers: each move is an "act"
   stepped by one per-form fx that checks ctx.alive() every frame; when the form ends nothing more is launched and
   whatever is in the air burns out harmlessly.
   Fireballs (exactly 1/2/3): for each shot the throat swells and glows (pose.throat, glow), the jaw opens, the head
   snaps back with the release (headPitch, neckCurve, pitch recoil); shots follow 0.3 s apart. A fireball is a baked
   dimensional ball (white-yellow core, dense orange body, rolling red rim tongues; two turbulent frames turning against
   each other), shedding rolling flame puffs that cool into a tapered smoke trail, with a comet tail along its flight. It
   flies an aimed downward arc from the mouth to the aimed enemy (followed while it falls), the aim point, or a point
   ahead; it bursts on contact with a monster, a wall or the ground. One AoE event per fireball (ctx.hitArea, no
   separate direct hit): a dimensional fire burst (an expanding ball that cools, flame puffs thrown out and up, embers,
   smoke), a floor flash of light and a shock ring. The surface rule (ctx.surfaceAt, else ctx.groundAt): on 'floor' it
   bursts on the ground; on 'wall' it bursts against it (no floor light); over a 'gap' (water, pit, lava) it deals nothing
   and leaves no mark, dropping in with steam, sparks and a hiss; over 'void' (off the map) it falls on out of sight,
   fading, with no damage. A monster touched in the air above a gap still sets it off (an air burst, no floor light).
   Flare (exactly 10/20/30): the vents at the wing roots and back open (pose.vents, glow, heat), the wings kick with each
   fan (spread, pitch), and a ring of heat shimmer spreads out round the dragon. The lances leave in fans of five, each
   fan from alternate sides and turned round the dragon, 0.028 s apart within a fan and 0.13 s between fans, so each
   can be followed: out and up, then curving down on to the monsters (dealt round, nearest first) or aimed ground
   points round the aim. Each lance is a real projectile: a swept segment against every monster each frame, its first
   contact takes one hit (0.5 DK) and the lance is spent; one that reaches the floor bursts into sparks with no damage.
   A lance is a baked molten head (white core, yellow, orange) with a red-orange comet trail along its path.
   Sprites are baked once (lazily, or ahead through NM.warmS(budgetMs)); particles and projectiles are pooled. */
const NM = (self.NIDHOGG_MOVES = self.NIDHOGG_MOVES || {});
(() => {
  const TAU = Math.PI * 2;
  const WHT = '#FFF6D8', YEL = '#FFD866', AMB = '#FFA640', ORG = '#FF7A2E', RED = '#D2401A', DRED = '#7A1E0E', GOLD = '#FFC24A';
  const cl = u => (u < 0 ? 0 : u > 1 ? 1 : u), sm = u => { u = cl(u); return u * u * (3 - 2 * u); }, lerp = (a, b, u) => a + (b - a) * u;
  const eout = u => { u = cl(u); return 1 - (1 - u) * (1 - u); };
  const RM = () => typeof reduceMotion !== 'undefined' && !!reduceMotion;
  const LOW = () => typeof st !== 'undefined' && st && !!st.lowFx;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const R1 = s => { const v = Math.sin(s * 12.9898 + 78.233) * 43758.5453; return v - Math.floor(v); };

  /* ---- the numbers (DK = base x K x (1 + 0.08 (evo - 1)); tiers 0/1/2 = evo 1-3 / 4-6 / 7) ---- */
  const TUNE = NM.TUNE_S = {
    /* the cooldowns (20k6g owns them; from the press of a complete activation, once per activation) */
    fireballCd: 2.0, flareCd: 4.0,
    /* Fireballs: one shot every `gap` s after a `wind` s draw-in; ctx.done() `tail` s after the last release
       (0.5 / 0.8 / 1.1 s after the press); flight `fly0 + flyPer x distance` s, an arc `arc` tiles high */
    fireball: { count: [1, 2, 3], dmg: 3.0, R: 1.8, kb: 2.2, wind: 0.2, gap: 0.3, tail: 0.3, fly0: 0.32, flyPer: 0.05, arc: 0.6, r: 0.55, range: 10, ahead: 4.5, spread: 3.2 },
    /* Flare: fans of `fan` lances; `gapIn` within a fan, `gapFan` between fans after `open` s of venting; ctx.done() `tail`
       s after the last launch (0.75 / 1.05 / 1.4 s); flight `fly0 + flyPer x distance` s; lance contact radius `hitR` */
    flare: { count: [10, 20, 30], dmg: 0.5, kb: 0.35, fan: 5, open: 0.22, gapIn: 0.028, gapFan: 0.13, tail: 0.25, fly0: 0.42, flyPer: 0.035, out: [2.4, 3.6], up: [1.4, 2.4], range: 8.5, hitR: 0.2, hitZ: 1.25, life: 2.2, scatter: 2.6 },
  };

  /* ================= baked sprites ================= */
  /* pixel sprites are painted a few rows at a time when baked ahead (NM.warmS): SLICE is the time left in this warm call;
     a sprite not finished returns null and carries on next call. Asked for while drawing (SLICE null), it finishes at once. */
  let SLICE = null; const JOBS = new Map();
  function imgSprite(key, w, h, fn) { const had = fxCache.get(key); if (had) return had;
    let J = JOBS.get(key); if (!J) { J = { im: new ImageData(w, h), y: 0 }; JOBS.set(key, J); } const d = J.im.data, t0 = performance.now();
    while (J.y < h) { const y = J.y++; for (let x = 0; x < w; x++) { const o = fn(x, y, w, h); if (!o) continue; const i = (y * w + x) * 4; d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2]; d[i + 3] = 255 * cl(o[3]); }
      if (SLICE != null && J.y < h && performance.now() - t0 > SLICE) return null; }
    JOBS.delete(key); return fxSprite(key, w, h, g => g.putImageData(J.im, 0, 0)); }
  const memo = (fn) => { const M = new Map(); return k => { let s = M.get(k); if (!s) { s = fn(k); if (s) M.set(k, s); } return s; }; };
  /* the fire ramp: 0 cold (dark red, thin) .. 1 white-hot */
  const RAMP = [[0, [122, 30, 14]], [0.25, [210, 64, 26]], [0.5, [255, 122, 46]], [0.7, [255, 166, 64]], [0.86, [255, 216, 102]], [1, [255, 248, 222]]];
  function ramp(k) { k = cl(k); for (let i = 1; i < RAMP.length; i++) if (k <= RAMP[i][0]) { const a = RAMP[i - 1], b = RAMP[i], u = (k - a[0]) / (b[0] - a[0]); return [Math.round(lerp(a[1][0], b[1][0], u)), Math.round(lerp(a[1][1], b[1][1], u)), Math.round(lerp(a[1][2], b[1][2], u))]; } return RAMP[RAMP.length - 1][1]; }
  /* smooth angular + radial noise for turbulent surfaces (seeded sums of sines) */
  function noiseFn(seed) { const W = []; for (let i = 0; i < 7; i++) W.push([1 + Math.floor(R1(seed + i) * 6), R1(seed + i * 3.1) * TAU, 0.5 + R1(seed + i * 5.7) * 4, R1(seed + i * 7.3) * TAU, 0.35 / (1 + i * 0.35)]);
    return (th, r) => { let v = 0; for (const w of W) v += w[4] * Math.sin(w[0] * th + w[1] + Math.sin(w[2] * r * TAU + w[3]) * 1.3); return v; }; }
  /* a fireball frame (96 x 96): a turbulent ball lit from the upper left; tongues of red flame round the rim */
  const sprBall = memo(i => { const N = noiseFn(11 + i * 23), N2 = noiseFn(97 + i * 7);
    return imgSprite('nm2ball' + i, 96, 96, (x, y, w) => { const dx = (x + 0.5 - 48) / 40, dy = (y + 0.5 - 48) / 40, r = Math.hypot(dx, dy); if (r > 1.2) return null; const th = Math.atan2(dy, dx);
      const n = N(th, r), edge = 0.8 + 0.16 * n + 0.08 * N2(th * 2, r * 2), a = sm((edge - r) / 0.16 + 0.35) ; if (a < 0.01) return null;
      const lit = cl(0.5 - 0.42 * (dx * 0.62 + dy * 0.78)), mott = 0.12 * N2(th + r * 3, r * 1.7), core = Math.exp(-(r * r) / 0.12);
      const k = cl(0.95 * core + (1 - r / edge) * 0.55 + lit * 0.32 + mott - 0.1); const c = ramp(k);
      return [c[0], c[1], c[2], a * (0.75 + 0.25 * cl(k * 2))]; }); });
  /* a flame puff (48 x 48) at a heat (0 hot .. 2 cooling to smoke-red) */
  const sprPuff = memo(h => { const N = noiseFn(301 + h * 17);
    return imgSprite('nm2pf' + h, 48, 48, (x, y, w) => { const dx = (x + 0.5 - 24) / 20, dy = (y + 0.5 - 24) / 20, r = Math.hypot(dx, dy); if (r > 1.2) return null; const th = Math.atan2(dy, dx), edge = 0.78 + 0.2 * N(th, r);
      const a = sm((edge - r) / 0.3) * (h === 2 ? 0.7 : 0.95); if (a < 0.01) return null; const lit = cl(0.5 - 0.4 * (dx * 0.6 + dy * 0.8)); const k = cl((1 - r / edge) * 0.7 + lit * 0.3 + 0.12 * N(th * 3, r * 2)) * [1, 0.72, 0.42][h]; const c = ramp(k);
      return [c[0], c[1], c[2], a]; }); });
  /* smoke (48 x 48): a soft warm-grey puff, feathered to nothing (in the air only: nothing dark is left on the floor) */
  const sprSmoke = memo(i => { const N = noiseFn(501 + i * 13);
    return imgSprite('nm2sm' + i, 48, 48, (x, y) => { const dx = (x + 0.5 - 24) / 22, dy = (y + 0.5 - 24) / 22, r = Math.hypot(dx, dy); if (r > 1) return null; const th = Math.atan2(dy, dx), v = 0.75 + 0.2 * N(th, r * 1.5);
      const a = sm((v - r) / 0.45) * 0.55; if (a < 0.01) return null; const lit = cl(0.55 - 0.45 * (dx * 0.6 + dy * 0.8)); return [Math.round(lerp(70, 132, lit)), Math.round(lerp(56, 110, lit)), Math.round(lerp(52, 98, lit)), a]; }); });
  /* steam (48 x 48): white, soft */
  const sprSteam = () => imgSprite('nm2stm', 48, 48, (x, y) => { const r = Math.hypot(x + 0.5 - 24, y + 0.5 - 24) / 24; if (r > 1) return null; const a = Math.pow(1 - sm(r), 1.6) * 0.75; return [236, 240, 244, a]; });
  /* a comet tail (additive): the head at the right edge, a yellow-white core in orange in red, tapering, fading */
  const sprTail = () => imgSprite('nm2tail', 128, 32, (x, y, w, h) => { const u = (x + 0.5) / w, hw = 0.12 + 0.88 * Math.pow(u, 0.7), v = (y + 0.5 - h / 2) / (h / 2), q = v / hw;
    if (q * q >= 1) return null; const across = (Math.exp(-q * q * 3.2) - Math.exp(-3.2)) / (1 - Math.exp(-3.2)), a = across * Math.pow(u, 1.5) * Math.min(1, (1 - u) / 0.05 + 0.4), k = cl(across * 1.1) * (0.2 + 0.8 * u), c = ramp(0.2 + 0.8 * k);
    return [c[0], c[1], c[2], a]; });
  /* a lance head (additive), nose to the right: a molten spindle, white core in yellow in orange in red */
  const sprLance = () => imgSprite('nm2lance', 64, 20, (x, y, w, h) => { const u = (x + 0.5) / w, v = (y + 0.5 - h / 2) / (h / 2), hw = Math.pow(Math.sin(Math.PI * Math.pow(u, 1.35)), 0.8) * (0.25 + 0.75 * u), q = hw > 0 ? v / hw : 9;
    if (q * q >= 1.6) return null; const body = Math.exp(-q * q * 2.4), a = body * Math.min(1, u * 3), c = ramp(0.35 + 0.65 * body * (0.4 + 0.6 * u)); return [c[0], c[1], c[2], a]; });
  /* an ember streak (additive): a bright head at the right, a fading tail */
  const sprStreak = () => imgSprite('nm2stk', 48, 8, (x, y, w, h) => { const u = (x + 0.5) / w, v = Math.abs(y + 0.5 - h / 2) / (h / 2), a = Math.pow(u, 1.6) * Math.exp(-v * v * 4) * (1 - v * v) * Math.min(1, (1 - u) / 0.08 + 0.3); if (a < 0.004) return null; const c = ramp(0.45 + 0.55 * Math.pow(u, 2) * (1 - v)); return [c[0], c[1], c[2], a]; });
  /* rings (radial, additive): 'shock' a fire shock ring (bright rim, soft haze in), 'heat' the heat wave (soft warm
     bands: a shimmer of light, never dark), 'mark' an aim reticle */
  const RAD = new Map();
  function radialSprite(key, w, prof) { const had = RAD.get(key); if (had) return had; const N = 512, LUT = []; for (let i = 0; i < N; i++) LUT.push(prof((i + 0.5) / N));
    const s = imgSprite(key, w, w, (x, y) => { const d = Math.hypot(x + 0.5 - w / 2, y + 0.5 - w / 2) / (w / 2); return d >= 1 ? null : LUT[Math.min(N - 1, (d * N) | 0)]; }); if (s) RAD.set(key, s); return s; }
  const sprRing = kind => radialSprite('nm2r' + kind, kind === 'mark' ? 96 : 128, d => {
    const edge = sm((1 - d) / 0.06);
    if (kind === 'heat') { const b = Math.exp(-Math.pow((d - 0.86) / 0.06, 2)) * 0.5 + Math.exp(-Math.pow((d - 0.7) / 0.04, 2)) * 0.22 + Math.exp(-Math.pow((d - 0.56) / 0.03, 2)) * 0.1; if (b < 0.004) return null; return [255, 170, 110, b * edge]; }
    if (kind === 'mark') { const b = Math.exp(-Math.pow((d - 0.86) / 0.05, 2)) + 0.5 * Math.exp(-Math.pow((d - 0.5) / 0.04, 2)) + 0.25 * (d < 0.2 ? 1 - d / 0.2 : 0); if (b < 0.004) return null; const c = ramp(0.55 + 0.4 * cl(b)); return [c[0], c[1], c[2], Math.min(1, b) * edge]; }
    const pk = Math.exp(-Math.pow((d - 0.88) / 0.04, 2)), hz = 0.42 * Math.exp(-Math.pow((d - 0.84) / 0.13, 2)), s = pk + hz; if (s < 0.004) return null; const c = ramp(0.45 + 0.5 * pk / s); return [c[0], c[1], c[2], Math.min(1, s) * edge]; });
  const BAKE = [() => sprBall(0), () => sprBall(1), () => sprBall(2), () => sprPuff(0), () => sprPuff(1), () => sprPuff(2), () => sprSmoke(0), () => sprSmoke(1), () => sprSmoke(2), sprSteam, sprTail, sprLance, sprStreak,
    () => sprRing('shock'), () => sprRing('heat'), () => sprRing('mark'), () => glowSprite(ORG), () => glowSprite(YEL), () => glowSprite(WHT), () => glowSprite(RED), () => glowSprite(AMB)];
  let baked = 0;
  function warmS(budgetMs) { const t0 = performance.now(), B = budgetMs == null ? 4 : budgetMs;
    while (baked < BAKE.length) { const left = B - (performance.now() - t0); if (left <= 0.2) break; SLICE = left; let r = 1; try { r = BAKE[baked](); } catch (e) {} SLICE = null; if (r === null) break; baked++; }
    return baked >= BAKE.length; }
  NM.warmS = warmS;

  /* ================= drawing helpers ================= */
  function setT(c, B, x, y, rot, kx, ky) { const cs = rot ? Math.cos(rot) : 1, sn = rot ? Math.sin(rot) : 0, a = kx == null ? 1 : kx, d = ky == null ? a : ky;
    c.setTransform((B.a * cs + B.c * sn) * a, (B.b * cs + B.d * sn) * a, (-B.a * sn + B.c * cs) * d, (-B.b * sn + B.d * cs) * d, B.a * x + B.c * y + B.e, B.b * x + B.d * y + B.f); }
  function put(c, B, img, x, y, w, h, a, rot, add) { if (!(a > 0.01) || !(w > 0.5)) return; c.globalCompositeOperation = add ? 'lighter' : 'source-over'; c.globalAlpha = a > 1 ? 1 : a; setT(c, B, x, y, rot); c.drawImage(img, -w / 2, -h / 2, w, h); }

  /* ================= the per-form system: acts + pooled particles ================= */
  const POOL = [], FPOOL = [], LPOOL = [], DST = { hit: 0, wall: 0, floor: 0, life: 0 };   // (DST: how lances ended, for the tests)
  /* particle kinds: 0 flame puff (cools with age), 1 smoke, 2 ember streak, 3 white-yellow flash, 4 orange glow,
     5 floor shock ring, 6 floor light, 7 steam, 8 heat wave (floor) */
  const ADD = [0, 0, 1, 1, 1, 1, 1, 0, 1];
  function sysOf(ctx) {
    if (ctx._nm2 && ctx._nm2.on) return ctx._nm2;
    const H = ctx.H && ctx.H.add ? ctx.H : null; if (!H) return null;
    const S = { H, ctx, on: true, acts: [], parts: [], T: H.X.Tz(), ZT: H.X.Tz(), PX: 0, PY: -1e4, PR: 30, sndT: 0, t: 0, alive: true };
    ctx._nm2 = S;
    function kill() { for (const a of S.acts) if (a.abort) try { a.abort(); } catch (e) {} S.acts.length = 0; for (const p of S.parts) POOL.push(p); S.parts.length = 0; S.on = false; }
    S.fx = H.add({ key: 'nidhogg-strongs', life: 1e9,
      update(dt, f) {
        if (!S.on) { f.life = 0; return; }
        let alive = true; try { alive = !ctx.alive || ctx.alive(); } catch (e) { alive = false; }
        S.alive = alive; S.t += dt; S.sndT -= dt; S.T = H.X.Tz();
        if (!alive) for (const a of S.acts) a.dying = true;
        for (let i = S.acts.length - 1; i >= 0; i--) { const a = S.acts[i]; a.update(dt); if (a.dead) S.acts.splice(i, 1); }
        const P = S.parts; for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t += dt; if (p.t >= p.life) { P[i] = P[P.length - 1]; P.pop(); POOL.push(p); continue; }
          if (p.drag) { const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k; p.vz *= k; } p.vz -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.z < p.floor) { p.z = p.floor; p.vz = 0; } p.rot += p.vr * dt; }
        if (!S.acts.length && !P.length) { S.on = false; f.life = 0; }
      },
      drawUnder(c) { if (!S.on) return; view(S); const B = c.getTransform(); c.save();
        if (gpuOn()) { const Q = NM.FGFX.begin(c, null); for (const a of S.acts) { if (a.gpuUnder) a.gpuUnder(Q); else if (a.under) a.under(c, B); } c.setTransform(B); gpuParts(S, Q, 1); NM.FGFX.flush(c); c.restore(); return; }   /* (the GPU layer; a move without a GPU picture keeps its 2D one) */
        for (const a of S.acts) if (a.under) a.under(c, B); drawParts(S, c, B, 1); c.setTransform(B); c.restore(); },
      draw(c) { if (!S.on) return; view(S); const B = c.getTransform(); c.save();
        if (gpuOn()) { S.f3d = f3dOn(); if (S.f3d) { const o = anchor(S.ctx, 'seat'), Q3 = NM.F3D.begin(c, S.H, S.ZT, o.x, o.y, [S.PX, S.PY, S.PR]); for (const a of S.acts) if (a.gpu3d) a.gpu3d(Q3); NM.F3D.flush(c); }   /* (v327: the volumes in true 3D first; the soft glows over them) */
          const Q = NM.FGFX.begin(c, [S.PX, S.PY, S.PR]); gpuParts(S, Q, 0); for (const a of S.acts) { if (a.gpuOver) a.gpuOver(Q); else if (a.over) a.over(c, B); } c.setTransform(B); NM.FGFX.flush(c); c.restore(); return; }
        drawParts(S, c, B, 0); for (const a of S.acts) if (a.over) a.over(c, B); c.setTransform(B); c.restore(); },
      onEnd() { if (S.on) kill(); } });
    return S;
  }
  function zk(ctx, T) { try { if (ctx.scr && T > 0) { const a = ctx.scr(0, 0, 0), b = ctx.scr(0, 0, 1), k = (a[1] - b[1]) / T; if (k > 0.2 && k < 2) return k; } } catch (e) {} return 0.695; }
  /* the rider's place on the screen: bright things dim over it, so the pet always reads */
  function view(S) { const H = S.H, ctx = S.ctx, T = S.T = H.X.Tz(); S.ZT = T * zk(ctx, T); S.PR = T * 0.9; S.GY = H.GY || 0.55;
    const s = anchor(ctx, 'seat'); S.PX = H.sx(s.x); S.PY = H.sy(s.y) - (s.z + 0.45) * S.ZT; }
  const petK = (S, X, Y, lo) => { const d = Math.hypot(X - S.PX, (Y - S.PY) * 1.1) / S.PR; return d >= 1.4 ? 1 : lo + (1 - lo) * sm((d - 0.3) / 1.1); };
  function part(S, kind, x, y, z, vx, vy, vz, life, size, o) { if (!S || S.parts.length > (LOW() ? 240 : 560)) return null; const p = POOL.pop() || {};
    p.kind = kind; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.life = life; p.t = 0; p.size = size; p.g = 0; p.drag = 0; p.rot = 0; p.vr = 0; p.grow = 0; p.a = 1; p.u = 0; p.v = 0; p.fin = 0.05; p.floor = 0; p.h0 = 0;
    if (o) for (const k in o) p[k] = o[k]; S.parts.push(p); return p; }
  function partImg(p, u) { switch (p.kind) { case 0: return sprPuff(Math.min(2, p.h0 + Math.floor(u * 3))); case 1: return sprSmoke(p.v); case 2: return sprStreak(); case 3: return glowSprite(WHT); case 4: return glowSprite(ORG); case 5: return sprRing('shock'); case 6: return glowSprite(ORG); case 7: return sprSteam(); default: return sprRing('heat'); } }
  function drawParts(S, c, B, under) { const H = S.H, T = S.T, P = S.parts; if (!P.length) return;
    for (let pass = 0; pass < 2; pass++) { c.globalCompositeOperation = pass ? 'lighter' : 'source-over';
      for (let i = 0; i < P.length; i++) { const p = P[i]; if (ADD[p.kind] !== pass || (p.u ? 1 : 0) !== under) continue;
        const u = p.t / p.life, a = p.a * Math.min(1, p.t / p.fin) * (p.kind === 1 || p.kind === 7 || p.kind === 0 ? (1 - u) * (1 - u) * (p.kind === 0 ? 1 : 1) : 1 - u * u); if (a < 0.015) continue;
        const X = H.sx(p.x), Y = H.sy(p.y) - p.z * S.ZT, s = p.size * T * (1 + p.grow * u), img = partImg(p, u);
        const k = under ? 1 : petK(S, X, Y, pass ? 0.1 : 0.15), al = a * k; if (al < 0.015) continue;
        c.globalAlpha = al > 1 ? 1 : al;
        if (p.kind === 2) { const sx = p.vx * T, sy = p.vy * T - p.vz * S.ZT; setT(c, B, X, Y, Math.atan2(sy, sx)); const L = s * (0.6 + Math.min(1.4, Math.hypot(sx, sy) / (T * 5))); c.drawImage(img, -L, -s * 0.09, L, s * 0.18); }
        else if (p.u) { setT(c, B, X, Y, 0, 1, S.GY); c.drawImage(img, -s / 2, -s / 2, s, s); }
        else { setT(c, B, X, Y, p.rot); c.drawImage(img, -s / 2, -s / 2, s, s); } } }
    c.setTransform(B); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }

  /* the particles on the GPU layer: fire puffs as turbulent balls of fire cooling with age, smoke and steam as solid
     billowing volumes, embers as streaks with hot heads, floor rings and light as light-only marks */
  const gpuOn = () => { try { return !!(NM.FGFX && NM.FGFX.usable()); } catch (e) { return false; } };
  const f3dOn = () => { try { return !!(NM.F3D && NM.F3D.usable()); } catch (e) { return false; } };
  function gpuParts(S, Q, under) { const H = S.H, T = S.T, P = S.parts, GY = S.GY || 0.55;
    for (let i = 0; i < P.length; i++) { const p = P[i]; if ((p.u ? 1 : 0) !== under) continue;
      const u = p.t / p.life, a = p.a * Math.min(1, p.t / p.fin) * (p.kind === 1 || p.kind === 7 || p.kind === 0 ? (1 - u) * (1 - u) : 1 - u * u); if (a < 0.015) continue;
      const X = H.sx(p.x), Y = H.sy(p.y) - p.z * S.ZT, s = p.size * T * (1 + p.grow * u), sd = (p.rot || 0) * 0.3 + i * 0.13;
      switch (p.kind) {
        case 0: Q.billow(X, Y, s * 0.6, 0.78 - 0.6 * u, a * 0.85, sd); break;
        case 1: Q.smoke(X, Y, s * 0.55, a * 0.85, sd, '#3A302C', 0.4 * (1 - u)); break;
        case 2: { const sx = p.vx * T, sy = p.vy * T - p.vz * S.ZT, sp = Math.hypot(sx, sy) || 1, L = s * (0.6 + Math.min(1.4, sp / (T * 5))); Q.beam(X - sx / sp * L, Y - sy / sp * L, X, Y, s * 0.07, u < 0.4 ? YEL : AMB, a); Q.glow(X, Y, s * 0.18, WHT, a * 0.8); break; }
        case 3: Q.glow(X, Y, s * 0.6, WHT, a); Q.star(X, Y, s * 0.5, a * 0.6); break;
        case 4: Q.glow(X, Y, s * 0.6, ORG, a); break;
        case 5: Q.ring(X, Y, s * 0.5, AMB, a, s * 0.06, GY); Q.ground(X, Y, s * 0.4, 0.5 * (1 - u), a * 0.5, sd, GY, 0.4); break;
        case 6: Q.ground(X, Y, s * 0.62, 0.35 + 0.6 * (1 - u), a, sd, GY, 0.7); break;
        case 7: Q.smoke(X, Y, s * 0.55, a * 0.7, sd, '#D9D2CC', 0); break;
        default: Q.shimmer(X, Y, s * 0.5, a, GY); } } }

  /* ================= shared bits ================= */
  const sfx = (X, k, ...a) => { try { if (X.sfx && X.sfx[k]) X.sfx[k](...a); } catch (e) {} };
  const once = ctx => { let d = false; return () => { if (d) return; d = true; try { ctx.done && ctx.done(); } catch (e) {} }; };
  /* an anchor from the core (NIDHOGG_MODEL.anchor through ctx), else a fair guess from the dragon's place and heading */
  const GUESS = { mouth: [2.6, 0, 3.0], seat: [-0.2, 0, 1.0], ventL: [-0.3, -0.7, 0.6], ventR: [-0.3, 0.7, 0.6], wingL: [0.1, -0.9, 0.9], wingR: [0.1, 0.9, 0.9], ring: [-0.4, 0, 1.6], belly: [0, 0, -0.3], chest: [0.8, 0, 0.3] };
  function anchor(ctx, name) { try { const p = ctx.anchor && ctx.anchor(name); if (p && isFinite(p.x) && isFinite(p.y)) return { x: p.x, y: p.y, z: p.z || 0 }; } catch (e) {}
    const d = ctx.dragon || { x: 0, y: 0, z: 0, heading: 0 }, q = GUESS[name] || [0, 0, 0.6], a = d.heading != null ? d.heading : (d.a || 0), ca = Math.cos(a), sa = Math.sin(a); return { x: d.x + ca * q[0] - sa * q[1], y: d.y + sa * q[0] + ca * q[1], z: (d.z || 0) + q[2] }; }
  const headingOf = d => (d && (d.heading != null ? d.heading : d.a)) || 0;
  function setup(ctx) { const S = sysOf(ctx); if (!S) return null; const H = S.H, C = ctx.C || {}, ev = Math.max(1, Math.min(7, Math.round(ctx.evo || C.evo || 1)));
    const base = C.base != null ? C.base : (H.X.ST ? H.X.ST().atk : 10), tier = ctx.tier != null ? ctx.tier : ev >= 7 ? 2 : ev >= 4 ? 1 : 0;
    return { S, H, X: H.X, d: ctx.dragon || {}, tier, DK: ctx.DK > 0 ? ctx.DK : base * (C.K || 1) * (1 + 0.08 * (ev - 1)) }; }
  function mons(ctx, H) { try { const L = ctx.mons && ctx.mons(); if (L) return L; } catch (e) {} return H.living(); }
  const gone = m => !m || m.dead || m.under || m.falling || m.fobj || !(m.hp > 0);
  const pose = d => d && (d.pose || (d.pose = {}));
  /* the model's own clip for the wings and body while a move owns the pose (20k6g runs no flight clip meanwhile) */
  function clip(ctx, name) { try { const M = ctx.model || (typeof NIDHOGG_MODEL !== 'undefined' ? NIDHOGG_MODEL : null); return M && M.CLIPS && M.CLIPS[name] || null; } catch (e) { return null; } }
  function surface(ctx, x, y) { try { if (ctx.surfaceAt) { const s = ctx.surfaceAt(x, y); if (s) return s; } } catch (e) {} return ground(ctx, x, y) ? 'floor' : 'gap'; }
  function ground(ctx, x, y) { try { if (ctx.groundAt) return !!ctx.groundAt(x, y); } catch (e) {} return true; }
  function aimPt(ctx) { try { const p = ctx.aimPoint && ctx.aimPoint(); if (p && isFinite(p.x)) return { x: p.x, y: p.y }; } catch (e) {} return null; }
  function tgt(ctx) { try { const p = ctx.target && ctx.target(); if (p && (p.m || isFinite(p.x))) return p; } catch (e) {} return null; }
  /* a solid wall at a floor point (a projectile low enough to meet it bursts there) */
  const wallAt = (X, x, y) => !!(X.blocked && X.blocked(x, y, 0.05, 1));
  /* a puff of fire, cooling as it rises (the burst and the fireball's rolling trail) */
  function puff(S, x, y, z, vx, vy, vz, life, size, h0) { return part(S, 0, x, y, z, vx, vy, vz, life, size, { h0: h0 || 0, drag: 2.2, g: -0.8, grow: 0.9, rot: Math.random() * TAU, vr: rnd(-2, 2), fin: 0.03 }); }

  /* ================= Fireballs ================= */
  function fireballs(ctx) {
    const E = setup(ctx), done = once(ctx); if (!E) { done(); return; }
    const { S, H, X, d, tier, DK } = E, tu = TUNE.fireball, N = tu.count[tier], dmg = DK * tu.dmg;
    const balls = []; let t = 0, fired = 0, sent = false; const CF = clip(ctx, 'fireball');
    // the aims: the targeted enemy, then the next ones near it (else the same, a little apart); else the aim point; else ahead
    const aims = (() => { const out = [], tg = tgt(ctx), L = mons(ctx, H).filter(m => !gone(m)), hx = d.x, hy = d.y, a = headingOf(d);
      // (order: the aimed enemy; else an aimed point (the target's, else the ground aim); else the nearest enemy in range; else ahead)
      let first = tg && tg.m && !gone(tg.m) ? tg.m : null; const ap0 = first ? null : tg && isFinite(tg.x) ? { x: tg.x, y: tg.y } : aimPt(ctx);
      if (!first && !ap0) { let bd = tu.range; for (const m of L) { const q = Math.hypot(m.x - hx, m.y - hy); if (q < bd) { bd = q; first = m; } } }
      if (first) { out.push({ m: first }); const near = L.filter(m => m !== first && Math.hypot(m.x - first.x, m.y - first.y) < tu.spread).sort((p, q) => Math.hypot(p.x - first.x, p.y - first.y) - Math.hypot(q.x - first.x, q.y - first.y));
        for (let i = 1; i < N; i++) out.push(near[i - 1] ? { m: near[i - 1] } : { m: first, off: [Math.cos(i * 2.4) * 0.5, Math.sin(i * 2.4) * 0.5] }); return out; }
      const ap = ap0 || { x: hx + Math.cos(a) * tu.ahead, y: hy + Math.sin(a) * tu.ahead };
      for (let i = 0; i < N; i++) { const b = a + Math.PI / 2, o = (i - (N - 1) / 2) * 1.3; out.push({ x: ap.x + Math.cos(b) * o, y: ap.y + Math.sin(b) * o }); } return out; })();
    const aimXY = (A) => A.m && !gone(A.m) ? [A.m.x + (A.off ? A.off[0] : 0), A.m.y + (A.off ? A.off[1] : 0), 0.45 + (A.m.z || 0)] : A.m ? [A.lx, A.ly, 0] : [A.x, A.y, 0];
    sfx(X, 'note', 92, 0.35, 'sawtooth', 0.08, 60);
    function release(i) { const A = aims[i], mo = anchor(ctx, 'mouth'), b = FPOOL.pop() || {}, p3 = aimXY(A); if (A.m) { A.lx = p3[0]; A.ly = p3[1]; }
      const dist = Math.hypot(p3[0] - mo.x, p3[1] - mo.y, p3[2] - mo.z); b.x0 = mo.x; b.y0 = mo.y; b.z0 = mo.z; b.x = mo.x; b.y = mo.y; b.z = mo.z; b.A = A; b.tx = p3[0]; b.ty = p3[1]; b.tz = p3[2];
      b.dur = tu.fly0 + dist * tu.flyPer; b.t = 0; b.ex = 0; b.i = i; b.vx = 0; b.vy = 0; b.vz = 0; b.sx = 0; b.sy = 0; b.sp = 0; b.lock = false; b.trT = 0; balls.push(b);
      const P = pose(d); if (P) { P.jaw = 1; P.throat = 0.6; P.headPitch = 0.15; P.neckCurve = 0.75; P.pitch = -0.28; P.core = 0.3; }
      part(S, 3, mo.x, mo.y, mo.z, 0, 0, 0, 0.14, 1.6, { fin: 0.01 }); part(S, 4, mo.x, mo.y, mo.z, 0, 0, 0, 0.3, 2.2, { fin: 0.01, a: 0.6 });
      for (let k = 0; k < (LOW() ? 3 : 7); k++) { const an = Math.random() * TAU; puff(S, mo.x, mo.y, mo.z, Math.cos(an) * rnd(1, 2.5), Math.sin(an) * rnd(1, 2.5), rnd(-0.5, 1.2), rnd(0.25, 0.4), rnd(0.3, 0.5), 0); }
      X.shake && X.shake(RM() ? 1 : 2.5, 0.1); sfx(X, 'whoosh'); sfx(X, 'note', 140, 0.3, 'sawtooth', 0.12, 55); sfx(X, 'hiss', 0.3, 0.12, 900); }
    function burst(b, x, y, z, onGround) { b.ex = 1; b.end = S.t; b.x = x; b.y = y; b.z = z;
      // one AoE explosion event (the fireball's only damage)
      let n = 0; if (S.alive && !b.dying) { try { n = ctx.hitArea(x, y, tu.R, dmg, { kb: tu.kb, src: 'strong', el: 'fire' }) || 0; } catch (e) {} }
      const big = !LOW(), z0 = Math.max(0, z);
      b.bz = z0; b.bg = onGround;
      for (let k = 0; k < (big ? 12 : 6); k++) { const an = k / 12 * TAU + rnd(-0.2, 0.2), v = rnd(2.2, 4.2); puff(S, x, y, z0 + 0.2, Math.cos(an) * v, Math.sin(an) * v * 0.8, rnd(0.8, 2.6), rnd(0.5, 0.75), rnd(0.55, 0.85), 0); }
      for (let k = 0; k < (big ? 18 : 8); k++) { const an = Math.random() * TAU, v = rnd(3, 8); part(S, 2, x, y, z0 + 0.3, Math.cos(an) * v, Math.sin(an) * v * 0.8, rnd(2, 7), rnd(0.4, 0.8), rnd(0.35, 0.55), { g: 9, drag: 1.2 }); }
      for (let k = 0; k < (big ? 5 : 2); k++) part(S, 1, x + rnd(-0.6, 0.6), y + rnd(-0.4, 0.4), z0 + rnd(0.4, 1.0), rnd(-0.4, 0.4), rnd(-0.3, 0.3), rnd(0.6, 1.3), rnd(1.0, 1.5), rnd(1.0, 1.5), { v: k % 3, drag: 1, grow: 1.2, rot: Math.random() * TAU, vr: rnd(-0.6, 0.6), fin: 0.25, a: 0.85 });
      part(S, 3, x, y, z0 + 0.3, 0, 0, 0, 0.16, 3.4, { fin: 0.01 }); part(S, 4, x, y, z0 + 0.4, 0, 0, 0.6, 0.55, 4.4, { fin: 0.01, a: 0.75 });
      if (onGround) { part(S, 6, x, y, 0, 0, 0, 0, 0.6, tu.R * 3.4, { u: 1, fin: 0.01, a: 0.85 }); part(S, 5, x, y, 0, 0, 0, 0, 0.45, 0.6, { u: 1, grow: tu.R * 2.2 / 0.6 - 1, fin: 0.01 }); }
      X.light && X.light(x, y, tu.R * 2.2, 0.35);
      X.shake && X.shake(RM() ? 2 : 6, 0.22); X.hitstop && n && X.hitstop(0.04);
      sfx(X, 'crash'); sfx(X, 'thud'); sfx(X, 'note', 72, 0.5, 'sine', 0.45, 34); sfx(X, 'hiss', 0.4, 0.14, 700, 0.05); }
    function sink(b, vd) { b.ex = 2; b.end = S.t; const x = b.x, y = b.y;
      // off the map (void): it falls on out of sight, fading, with a few sparks; no damage, no sound but a faint whoosh
      if (vd) { b.ex = 3; for (let k = 0; k < 3; k++) part(S, 2, x, y, 0, rnd(-1, 1), rnd(-1, 1), rnd(-2, 0), 0.4, 0.3, { g: 6, floor: -9 }); sfx(X, 'whoosh'); return; }
      // over water, pits or lava (gap): no ground blast, no damage; it drops in with steam, sparks and a hiss
      for (let k = 0; k < (LOW() ? 3 : 7); k++) part(S, 7, x + rnd(-0.4, 0.4), y + rnd(-0.3, 0.3), rnd(0, 0.3), rnd(-0.6, 0.6), rnd(-0.4, 0.4), rnd(0.8, 1.8), rnd(0.8, 1.2), rnd(0.7, 1.1), { drag: 1.5, grow: 1.4, rot: Math.random() * TAU, fin: 0.06, a: 0.75 });
      for (let k = 0; k < (LOW() ? 3 : 6); k++) { const an = Math.random() * TAU; part(S, 2, x, y, 0.1, Math.cos(an) * 3, Math.sin(an) * 2.4, rnd(2, 4), 0.4, 0.35, { g: 9, drag: 1.2 }); }
      part(S, 4, x, y, 0.2, 0, 0, 0, 0.3, 1.8, { fin: 0.01, a: 0.5 }); sfx(X, 'hiss', 0.6, 0.18, 2400); sfx(X, 'splash'); }
    const act = { update(dt) { t += dt; const P = pose(d);
        // the throat and jaw: per shot a draw-in with the throat swelling and glowing, the release, the jaw easing shut
        const tEnd = tu.wind + (N - 1) * tu.gap;
        if (!act.dying && !sent && P && CF && isFinite(P.flap)) try { CF.run(P, t, dt, { n: 0 }); } catch (e) {}   // (wings, body; the throat and jaw are ours, below)
        if (!act.dying && !sent && P) { const k = t < tu.wind ? -1 : Math.min(N - 1, Math.floor((t - tu.wind) / tu.gap)), u = k < 0 ? t / tu.wind : (t - tu.wind - k * tu.gap) / tu.gap, nx = k + 1 < N && k >= 0 ? cl((u - 0.35) / 0.65) : 0;
          if (k < 0) { P.throat = sm(u); P.jaw = 0.25 * u; P.headPitch = 0.45 - 0.2 * u; P.neckCurve = 0.3 + 0.2 * u; P.glow = Math.max(P.glow || 0, 0.45 * u); P.core = 0.2 * u; P.pitch = -0.12; }
          else { const after = cl(u / 0.35); P.jaw = lerp(1, 0.35, sm(after)) + 0.5 * nx; P.throat = lerp(0.6, 0.15, sm(after)) + 0.85 * nx; P.headPitch = lerp(0.15, 0.45, sm(after)) - 0.15 * nx; P.neckCurve = lerp(0.75, 0.35, sm(after)) + 0.15 * nx; P.pitch = lerp(-0.28, -0.12, sm(after)); P.glow = 0.35 + 0.3 * nx; P.core = 0.25 * nx; } }
        if (!act.dying) while (fired < N && t >= tu.wind + fired * tu.gap) release(fired++);
        if (!sent && (act.dying || (fired >= N && t >= tEnd + tu.tail))) { sent = true; done(); }   // (20k6g relaxes the pose after done())
        if (!act.dying && P && !sent && Math.random() < (LOW() ? 0.3 : 0.7)) { const mo = anchor(ctx, 'mouth'); part(S, 2, mo.x, mo.y, mo.z, rnd(-1, 1), rnd(-1, 1), rnd(0.5, 2), 0.3, 0.25, { g: 3 }); }
        const L = balls.length ? mons(ctx, H) : null;
        for (let i = balls.length - 1; i >= 0; i--) { const b = balls[i];
          if (b.ex) { if (S.t - b.end > 0.9) { balls[i] = balls[balls.length - 1]; balls.pop(); FPOOL.push(b); } continue; }
          if (act.dying) b.dying = true;
          b.t += dt; const u = cl(b.t / b.dur);
          // the aim: a monster is followed until the last third of the fall
          if (!b.lock) { const p3 = aimXY(b.A); if (b.A.m && !gone(b.A.m)) { b.tx = p3[0]; b.ty = p3[1]; b.tz = p3[2]; } if (u > 0.68) b.lock = true; }
          const x = lerp(b.x0, b.tx, u), y = lerp(b.y0, b.ty, u), z = lerp(b.z0, b.tz, u * u * 0.4 + u * 0.6) + tu.arc * 4 * u * (1 - u) * 0.6;
          b.vx = (x - b.x) / dt; b.vy = (y - b.y) / dt; b.vz = (z - b.z) / dt; const x0 = b.x, y0 = b.y; b.x = x; b.y = y; b.z = z;
          // contact: a monster (swept), a wall low enough to meet, the floor
          let hitM = null; if (!b.dying) for (const m of L) { if (gone(m)) continue; if (z > 1.1 + (m.z || 0) + tu.r) continue; const dx = x - x0, dy = y - y0, ll = dx * dx + dy * dy, s = ll > 1e-9 ? cl(((m.x - x0) * dx + (m.y - y0) * dy) / ll) : 1, qx = x0 + dx * s - m.x, qy = y0 + dy * s - m.y, rr = (m.r || 0.4) + tu.r; if (qx * qx + qy * qy < rr * rr) { hitM = m; break; } }
          if (hitM) { burst(b, x, y, z, ground(ctx, x, y) && z < 0.9); continue; }
          if (z < 1.4 && wallAt(X, x, y)) { burst(b, x0, y0, z, false); continue; }
          if (u >= 1 || z <= 0.02) { const sf = surface(ctx, x, y); if (sf === 'floor' || sf === 'wall') burst(b, x, y, sf === 'wall' ? 0.6 : 0, sf === 'floor'); else sink(b, sf === 'void'); continue; }
          // the rolling flame and the smoke trail
          b.trT -= dt; if (b.trT <= 0) { b.trT = LOW() ? 0.04 : 0.022; const sp = Math.hypot(b.vx, b.vy, b.vz) || 1;
            puff(S, x - b.vx / sp * 0.25 + rnd(-0.08, 0.08), y - b.vy / sp * 0.25 + rnd(-0.08, 0.08), z - b.vz / sp * 0.25, -b.vx * 0.12 + rnd(-0.3, 0.3), -b.vy * 0.12 + rnd(-0.3, 0.3), -b.vz * 0.12 + rnd(0, 0.4), rnd(0.34, 0.5), rnd(0.55, 0.8), 0);
            if (Math.random() < 0.4) part(S, 1, x - b.vx / sp * 0.5, y - b.vy / sp * 0.5, z - b.vz / sp * 0.5, rnd(-0.2, 0.2), rnd(-0.2, 0.2), rnd(0.2, 0.6), rnd(0.7, 1.0), rnd(0.55, 0.8), { v: (i + Math.floor(S.t * 30)) % 3, drag: 1.5, grow: 1.4, rot: Math.random() * TAU, vr: rnd(-1, 1), fin: 0.1, a: 0.7 }); } }
        if (sent && !balls.length && (fired >= N || act.dying)) act.dead = true; },
      under(c, B) { const T = S.T; // the aim reticles and the light a falling fireball throws on the floor ahead of it
        for (const b of balls) { if (b.ex) continue; const u = cl(b.t / b.dur), gx = H.sx(b.tx), gy = H.sy(b.ty); if (!ground(ctx, b.tx, b.ty)) continue;
          c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.65 * sm(u * 4) * (1 - 0.3 * u); setT(c, B, gx, gy, S.t * 1.5, 1, S.GY); const r = T * tu.R * 2 * (1.08 - 0.08 * u); c.drawImage(sprRing('mark'), -r / 2, -r / 2, r, r);
          const k = sm((u - 0.3) / 0.7); put(c, B, glowSprite(ORG), H.sx(b.x), H.sy(b.y), T * (1.5 + 2 * k), T * (1.5 + 2 * k) * S.GY, 0.5 * k, 0, true); }
        c.setTransform(B); },
      over(c, B) { const T = S.T, ZT = S.ZT;
        for (const b of balls) { if (b.ex !== 1) continue; const u = (S.t - b.end) / 0.75; if (u >= 1) continue; // the burst: a dimensional ball of fire that swells and cools
          const X0 = H.sx(b.x), Y0 = H.sy(b.y) - (b.bz + 0.5 * eout(u)) * ZT, r = T * tu.R * (0.35 + 0.75 * eout(u / 0.45)), a = 1 - sm((u - 0.25) / 0.75), k = petK(S, X0, Y0, 0.35);
          put(c, B, glowSprite(ORG), X0, Y0, r * 3.2, r * 3.2, 0.55 * a * k, 0, true);
          put(c, B, sprBall(b.i % 3), X0, Y0, r * 2.2, r * 2.2, a * k, S.t * 1.5 + b.i, false); put(c, B, sprPuff(u < 0.35 ? 0 : u < 0.6 ? 1 : 2), X0, Y0 - r * 0.2, r * 2.0, r * 2.0, a * 0.8 * k, -S.t * 2 + b.i, false);
          put(c, B, glowSprite(YEL), X0, Y0, r * 1.6, r * 1.6, (1 - sm(u / 0.4)) * 0.9 * k, 0, true); }
        for (const b of balls) { if (b.ex !== 3) continue; const u = (S.t - b.end) / 0.5; if (u >= 1) continue; const X0 = H.sx(b.x), Y0 = H.sy(b.y) + u * u * T * 2.2, R = T * tu.r * 2.5 * (1 - 0.6 * u); put(c, B, glowSprite(ORG), X0, Y0, R * 3, R * 3, 0.4 * (1 - u), 0, true); put(c, B, sprBall(b.i % 3), X0, Y0, R * 1.3, R * 1.3, 1 - u, S.t * 2, false); }
        for (const b of balls) { if (b.ex) continue; const X0 = H.sx(b.x), Y0 = H.sy(b.y) - b.z * ZT, k = petK(S, X0, Y0, 0.4), R = T * tu.r * 2.5, ia = Math.min(1, b.t / 0.06);
          const svx = b.vx * T, svy = b.vy * T - b.vz * ZT, ang = Math.atan2(svy, svx), sp = Math.hypot(svx, svy);
          put(c, B, glowSprite(ORG), X0, Y0, R * 3.4, R * 3.4, 0.5 * k * ia, 0, true);
          const L = Math.min(T * 4.2, sp * 0.24 + R); if (L > R) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.95 * k * ia; setT(c, B, X0, Y0, ang); c.drawImage(sprTail(), -L, -R * 0.62, L + R * 0.2, R * 1.24); }
          const f0 = Math.floor(S.t * 7 + b.i) % 3, f1 = (f0 + 1) % 3, fu = (S.t * 7 + b.i) % 1;
          put(c, B, sprBall(f0), X0, Y0, R * 1.35, R * 1.35, k * ia, S.t * 2.2 + b.i, false); put(c, B, sprBall(f1), X0, Y0, R * 1.32, R * 1.32, fu * k * ia, -S.t * 3.1 + b.i * 2, false);
          put(c, B, glowSprite(WHT), X0 - R * 0.08, Y0 - R * 0.1, R * 0.8, R * 0.8, 0.85 * k * ia, 0, true); }
        c.setTransform(B); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; },
      /* the GPU pictures: the same numbers, drawn as turbulent fire, smoke and light */
      gpuUnder(Q) { const T = S.T; for (const b of balls) { if (b.ex) continue; const u = cl(b.t / b.dur), gx = H.sx(b.tx), gy = H.sy(b.ty); if (!ground(ctx, b.tx, b.ty)) continue;
          const r = T * tu.R * (1.08 - 0.08 * u), k = sm((u - 0.3) / 0.7); Q.ring(gx, gy, r, AMB, 0.65 * sm(u * 4) * (1 - 0.3 * u), T * 0.12, S.GY); Q.ring(gx, gy, r * (1 - 0.6 * u), ORG, 0.4 * sm(u * 4), T * 0.08, S.GY); Q.ground(H.sx(b.x), H.sy(b.y), T * (1 + 1.6 * k), 0.6 * k, 0.6 * k, b.i, S.GY, 0.3); }
        for (const b of balls) { if (b.ex !== 1) continue; const u = (S.t - b.end) / 0.75; if (u >= 1 || b.bz > 0.6) continue; Q.ground(H.sx(b.x), H.sy(b.y), T * tu.R * (0.6 + 0.8 * eout(u / 0.3)), 1 - 0.8 * u, 1 - u, b.i + 3, S.GY, 1); } },   /* (the scorched, glowing ground under a burst) */
      gpuOver(Q) { const T = S.T, ZT = S.ZT;
        for (const b of balls) { if (b.ex !== 1) continue; const u = (S.t - b.end) / 0.75; if (u >= 1) continue; // the burst: a ball of fire that swells, rolls and cools, its smoke, its flash
          const X0 = H.sx(b.x), Y0 = H.sy(b.y) - (b.bz + 0.5 * eout(u)) * ZT, r = T * tu.R * (0.35 + 0.75 * eout(u / 0.45)), a = 1 - sm((u - 0.25) / 0.75);
          Q.smoke(X0, Y0 - r * 0.4 * u, r * (0.95 + 0.5 * u), 0.75 * sm((u - 0.08) / 0.35) * a, b.i * 1.7, '#3A2A24', 0.7 * (1 - u)); Q.glow(X0, Y0, r * 1.4, ORG, 0.2 * a);
          { Q.billow(X0, Y0, r * 1.05, 0.8 - 0.55 * u, a, b.i * 2.3); Q.fire(X0, Y0 - r * 0.25, r * 0.6, 0.8 - 0.5 * u, 0.55 * a, b.i * 2.3 + 5); }   /* (v329: the burst back to the GPU-painted version, the user's pick) */   /* (v327: drawn as a 3D volume instead) */
          if (u < 0.3) { Q.glow(X0, Y0, r * 0.55, WHT, (1 - u / 0.3) * 0.45); Q.ring(X0, Y0, r * (0.6 + 1.3 * eout(u / 0.3)), YEL, 0.5 * (1 - u / 0.3), r * 0.1, 1); } }
        for (const b of balls) { if (b.ex !== 3) continue; const u = (S.t - b.end) / 0.5; if (u >= 1) continue; const X0 = H.sx(b.x), Y0 = H.sy(b.y) + u * u * T * 2.2, R = T * tu.r * 2.5 * (1 - 0.6 * u); Q.glow(X0, Y0, R * 1.5, ORG, 0.4 * (1 - u)); Q.fire(X0, Y0, R * 0.7, 0.9 - 0.5 * u, 1 - u, b.i); }
        for (const b of balls) { if (b.ex) continue; const X0 = H.sx(b.x), Y0 = H.sy(b.y) - b.z * ZT, R = T * tu.r * 2.5, ia = Math.min(1, b.t / 0.06);   // in flight: a rolling ball of fire, a comet tail of flame behind it, a hot core
          const svx = b.vx * T, svy = b.vy * T - b.vz * ZT, sp = Math.hypot(svx, svy) || 1, L = Math.min(T * 4.2, sp * 0.24 + R);
          Q.glow(X0, Y0, R * 1.5, ORG, 0.35 * ia); if (L > R && !S.f3d) Q.firebeam(X0 - svx / sp * L * 0.8, Y0 - svy / sp * L * 0.8, X0, Y0, R * 0.42, 0.62, 0.85 * ia, b.i * 1.3, 6);
          if (!S.f3d) Q.fire(X0, Y0, R * 0.7, 0.88, ia, b.i * 3.1); Q.glow(X0 - R * 0.08, Y0 - R * 0.1, R * 0.28, WHT, 0.6 * ia); } },
      /* (v327) in true 3D: a churning fireball (a displaced sphere of fire round a hot body and a white core) under a comet
         tail curving back along its own arc; the burst a swelling 3D ball of fire cooling into smoke, a shock ring on the floor */
      gpu3d(Q3) { const K = Q3.K, PT = act._P3 || (act._P3 = []);
        for (const b of balls) { if (b.ex) continue; const u = cl(b.t / b.dur), ia = Math.min(1, b.t / 0.06), r = tu.r * 1.55;   /* (as big as the old ball: about 0.85 of a tile) */
          let n = 0; for (let i = 0; i < (Q3.low ? 7 : 11); i++) { const v = u - i * 0.06; if (v < 0) break; const q = PT[n] || (PT[n] = [0, 0, 0]); q[0] = lerp(b.x0, b.tx, v); q[1] = lerp(b.y0, b.ty, v); q[2] = lerp(b.z0, b.tz, v * v * 0.4 + v * 0.6) + tu.arc * 4 * v * (1 - v) * 0.6; n++; }
          if (n > 1) { Q3.tube(PT, n, w => r * 0.7 * (1 - 0.8 * w), K.body, '#FF7A2E', 0.75 * ia, { heat: 0.9, seed: b.i * 1.3, af: w => 1 - w }); Q3.tube(PT, n, w => r * 0.9 * (1 - 0.75 * w), K.fire, '#FF7A2E', ia, { heat: 1.05, seed: b.i * 1.3, scroll: 3, af: w => 1 - w * w }); }
          Q3.sphere(b.x, b.y, b.z, r * 0.82, K.body, '#FF7A2E', 0.9 * ia, { heat: 0.95, seed: b.i * 2.1, amp: 0.2 }); Q3.sphere(b.x, b.y, b.z, r, K.fire, '#FF7A2E', ia, { heat: 1.12, seed: b.i * 2.1, amp: 0.25, flow: 1.6 }); Q3.sphere(b.x, b.y, b.z, r * 0.42, K.core, '#FFF0C8', ia, { amp: 0 }); }
        for (const b of balls) { if (b.ex !== 1 || true) continue; const u = (S.t - b.end) / 0.75; if (u >= 1) continue; const z = b.bz + 0.5 * eout(u), r = tu.R * 1.05 * (0.35 + 0.75 * eout(u / 0.45)), a = 1 - sm((u - 0.25) / 0.75);   /* (the old burst's size: about 2 tiles across at its peak) */
          if (u > 0.15) Q3.sphere(b.x, b.y, z + r * 0.35 * u, r * (0.95 + 0.4 * u), K.smoke, '#3A2A24', 0.85 * sm((u - 0.15) / 0.35) * a, { seed: b.i * 1.7, amp: 0.3, warm: 0.7 * (1 - u), rise: u });
          Q3.sphere(b.x, b.y, z, r * 0.95, K.body, '#FF7A2E', Math.min(1, a * 1.15), { heat: 1.0 - 0.45 * u, seed: b.i * 2.3, amp: 0.3 }); Q3.sphere(b.x, b.y, z, r, K.fire, '#FF7A2E', a, { heat: 1.12 - 0.6 * u, seed: b.i * 2.3, amp: 0.32, flow: 1.4 }); if (u < 0.45) Q3.sphere(b.x, b.y, z, r * 0.45 * (1 - u), K.core, '#FFF0C8', (1 - u / 0.45), { amp: 0.1 });
          if (b.bz < 0.6) Q3.torus(b.x, b.y, 0.04, tu.R * (0.3 + 0.75 * eout(u / 0.6)), 0.06 + 0.06 * (1 - u), [0, 0, 1], 0, K.floor, '#FF7A2E', (1 - u) * 0.9, { heat: 0.9 - 0.4 * u }); } },
      abort() { for (const b of balls) FPOOL.push(b); balls.length = 0; } };
    S.acts.push(act);
  }

  /* ================= Flare ================= */
  function bez(P, u, o) { const v = 1 - u, a = v * v * v, b = 3 * v * v * u, c = 3 * v * u * u, d = u * u * u; for (let k = 0; k < 3; k++) o[k] = a * P[0][k] + b * P[1][k] + c * P[2][k] + d * P[3][k]; return o; }
  function flare(ctx) {
    const E = setup(ctx), done = once(ctx); if (!E) { done(); return; }
    const { S, H, X, d, tier, DK } = E, tu = TUNE.flare, N = tu.count[tier], dmg = DK * tu.dmg, NF = Math.ceil(N / tu.fan);
    const ls = []; let t = 0, fired = 0, sent = false, waves = 0, kick = 0; const tmp = [0, 0, 0], CL = clip(ctx, 'flare');
    // the plan: monsters in range dealt round (nearest first), the rest aimed points scattered round the aim (on ground)
    const plan = (() => { const L = mons(ctx, H).filter(m => !gone(m) && Math.hypot(m.x - d.x, m.y - d.y) < tu.range + (m.r || 0.4)).sort((p, q) => Math.hypot(p.x - d.x, p.y - d.y) - Math.hypot(q.x - d.x, q.y - d.y));
      const out = []; if (L.length) { for (let i = 0; i < N; i++) out.push({ m: L[i % L.length] }); return out; }
      const a = headingOf(d), ap = aimPt(ctx) || { x: d.x + Math.cos(a) * 3.5, y: d.y + Math.sin(a) * 3.5 };
      for (let i = 0; i < N; i++) { const r = tu.scatter * Math.sqrt((i + 0.5) / N), th = i * 2.39996; let x = ap.x + Math.cos(th) * r, y = ap.y + Math.sin(th) * r; out.push({ x, y }); } return out; })();
    sfx(X, 'hiss', 0.5, 0.16, 1400); sfx(X, 'note', 110, 0.4, 'sawtooth', 0.07, 70); sfx(X, 'stomp');
    const SRC = ['ventL', 'ventR', 'wingL', 'wingR', 'ring'];
    function launch(i) { const f = Math.floor(i / tu.fan), j = i % tu.fan, side = f % 2 ? 1 : -1, src = SRC[j === 4 ? 4 : (j % 2 ? (side > 0 ? 1 : 0) : (side > 0 ? 3 : 2))], o = anchor(ctx, src), Pn = plan[i], l = LPOOL.pop() || { P: [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], tr: [] };
      // the fan: five directions spread over ~150 deg round one side, each fan turned on round the dragon
      const a0 = headingOf(d), fa = a0 + side * (1.3 + 0.55 * f) + (j - 2) * 0.45 + rnd(-0.1, 0.1), out = lerp(tu.out[0], tu.out[1], R1(i * 1.7)), up = lerp(tu.up[0], tu.up[1], R1(i * 2.3 + 0.4));
      l.P[0][0] = o.x; l.P[0][1] = o.y; l.P[0][2] = o.z; l.P[1][0] = o.x + Math.cos(fa) * out; l.P[1][1] = o.y + Math.sin(fa) * out * 0.75; l.P[1][2] = o.z + up;
      l.m = Pn.m || null; l.gx = Pn.m ? Pn.m.x : Pn.x; l.gy = Pn.m ? Pn.m.y : Pn.y; l.fx = Math.cos(fa) * out * 0.12; l.fy = Math.sin(fa) * out * 0.1; aimL(l);   // (the last leg comes in from above, so a monster by a wall is not shielded by it. A, 2026-11-13: aimL was inside this comment, so a fresh lance timed its flight to the map's origin, not its mark, and ran out its life first: Flare dealt nothing far from (0, 0))
      const dist = Math.hypot(l.P[3][0] - o.x, l.P[3][1] - o.y); l.dur = tu.fly0 + dist * tu.flyPer + rnd(0, 0.08); l.t = 0; l.age = 0; l.ex = 0; l.i = i; l.x = o.x; l.y = o.y; l.z = o.z; l.vx = 0; l.vy = 0; l.vz = 0; l.tr.length = 0; l.trT = 0; l.free = 0; ls.push(l);
      part(S, 3, o.x, o.y, o.z, 0, 0, 0, 0.1, 0.9, { fin: 0.01 }); if (!LOW() || j % 2 === 0) { const an = fa + rnd(-0.4, 0.4); puff(S, o.x, o.y, o.z, Math.cos(an) * 2, Math.sin(an) * 1.6, rnd(0.5, 1.5), 0.3, 0.45, 0); }
      if (j === 0) { kick = 1; sfx(X, 'hiss', 0.16, 0.1, 2200 + f * 200); sfx(X, 'note', 180 + f * 20, 0.12, 'square', 0.04, 90); if (waves < 3 || f === NF - 1) { waves++; const c0 = anchor(ctx, 'seat'); part(S, 8, d.x, d.y, 0, 0, 0, 0, 0.6, 1.2, { u: 1, grow: 5, fin: 0.02, a: 0.7 }); part(S, 4, c0.x, c0.y, c0.z - 0.2, 0, 0, 0, 0.25, 2.6, { fin: 0.02, a: 0.35 }); } } }
    function aimL(l) { const z = l.m && !gone(l.m) ? 0.45 + (l.m.z || 0) : 0; if (l.m && !gone(l.m)) { l.gx = l.m.x; l.gy = l.m.y; } l.P[3][0] = l.gx; l.P[3][1] = l.gy; l.P[3][2] = z; l.P[2][0] = l.gx + l.fx; l.P[2][1] = l.gy + l.fy; l.P[2][2] = z + 1.9; }
    function pop(l, x, y, z, hit) { if (ctx.smashArea && z < 1.3) { try { ctx.smashArea(l.x, l.y, 0.6); } catch (e) {} }   /* (N1, round 4: a lance's strike smashes the scenery where it lands; 20k6g's VEH_SMASH, no damage, no charge) */ l.ex = 1; l.end = S.t; l.x = x; l.y = y; l.z = z; const big = !LOW();
      part(S, 3, x, y, z + 0.1, 0, 0, 0, 0.12, hit ? 1.2 : 0.7, { fin: 0.01 }); part(S, 4, x, y, z + 0.1, 0, 0, 0, 0.24, hit ? 1.6 : 1.0, { fin: 0.01, a: 0.6 });
      for (let k = 0; k < (big ? (hit ? 5 : 3) : 2); k++) { const an = Math.random() * TAU, v = rnd(2, 4.5); part(S, 2, x, y, z + 0.1, Math.cos(an) * v, Math.sin(an) * v * 0.8, rnd(1, 3.5), rnd(0.25, 0.45), 0.3, { g: 9, drag: 1.3 }); }
      if (hit && big) puff(S, x, y, z + 0.1, 0, 0, 0.8, 0.3, 0.45, 0);
      if (z < 0.6 && ground(ctx, x, y)) part(S, 6, x, y, 0, 0, 0, 0, 0.35, 1.3, { u: 1, fin: 0.01, a: 0.7 }); else if (z < 0.6) part(S, 7, x, y, 0.1, 0, 0, 0.8, 0.6, 0.6, { grow: 1, fin: 0.05, a: 0.6 });
      if (S.sndT <= 0) { S.sndT = 0.045; sfx(X, 'hiss', 0.07, hit ? 0.1 : 0.05, hit ? 1600 : 3200); if (hit) sfx(X, 'note', 150 + Math.random() * 60, 0.12, 'triangle', 0.08, 70); } }
    const act = { update(dt) { t += dt; const P = pose(d);
        const tEnd = tu.open + (NF - 1) * tu.gapFan + (tu.fan - 1) * tu.gapIn;
        kick *= Math.exp(-dt * 9);
        if (!act.dying && !sent && P) { if (CL && isFinite(P.flap)) try { CL.run(P, Math.min(t, 1.15), dt); } catch (e) {}   // (the model's flare clip, held open until our done)
          const op = sm(t / tu.open); P.vents = op; P.glow = Math.max(P.glow || 0, 0.5 * op); P.heat = 0.7 * op; P.spread = Math.min(1, (P.spread || 0) + 0.45 * kick); P.pitch = (P.pitch || 0) - 0.16 * kick; P.neckCurve = 0.4 + 0.15 * kick; }
        if (!act.dying) while (fired < N && t >= tu.open + Math.floor(fired / tu.fan) * tu.gapFan + (fired % tu.fan) * tu.gapIn) launch(fired++);
        if (!sent && (act.dying || (fired >= N && t >= tEnd + tu.tail))) { sent = true; done(); }
        if (!act.dying && !sent && t < tEnd && Math.random() < (LOW() ? 0.3 : 0.8)) { const o = anchor(ctx, SRC[Math.floor(Math.random() * 4)]); puff(S, o.x, o.y, o.z, rnd(-0.5, 0.5), rnd(-0.5, 0.5), rnd(0.6, 1.4), 0.25, 0.32, 0); }
        const L = ls.length ? mons(ctx, H) : null;
        for (let i = ls.length - 1; i >= 0; i--) { const l = ls[i];
          if (l.ex) { if (S.t - l.end > 0.3) { ls[i] = ls[ls.length - 1]; ls.pop(); LPOOL.push(l); } continue; }
          if (act.dying) l.dying = true;
          l.t += dt; l.age += dt; const x0 = l.x, y0 = l.y, z0 = l.z;
          if (!l.free) { if (l.m && gone(l.m)) { let best = null, bd = 3; for (const q of L) { if (gone(q)) continue; const dd = Math.hypot(q.x - l.gx, q.y - l.gy); if (dd < bd) { bd = dd; best = q; } } l.m = best; }
            if (l.t / l.dur < 0.85) aimL(l); const u = cl(l.t / l.dur); bez(l.P, u, tmp); l.x = tmp[0]; l.y = tmp[1]; l.z = tmp[2];
            if (u >= 1) { l.free = 1; l.vx = (l.x - x0) / dt; l.vy = (l.y - y0) / dt; l.vz = Math.min(-2, (l.z - z0) / dt); } }
          else { l.vz -= 12 * dt; l.x += l.vx * dt; l.y += l.vy * dt; l.z += l.vz * dt; }
          if (!l.free && dt > 0) { l.vx = (l.x - x0) / dt; l.vy = (l.y - y0) / dt; l.vz = (l.z - z0) / dt; }
          // real collision: the swept segment against every monster at lance height; the first contact takes the one hit
          let hm = null, hs = 2; if (!l.dying && Math.min(l.z, z0) < tu.hitZ) { const dx = l.x - x0, dy = l.y - y0, ll = dx * dx + dy * dy;
            for (const m of L) { if (gone(m)) continue; const s = ll > 1e-9 ? cl(((m.x - x0) * dx + (m.y - y0) * dy) / ll) : 1, zz = lerp(z0, l.z, s); if (zz > tu.hitZ + (m.z || 0)) continue; const qx = x0 + dx * s - m.x, qy = y0 + dy * s - m.y, rr = (m.r || 0.4) + tu.hitR; if (qx * qx + qy * qy < rr * rr && s < hs) { hs = s; hm = m; } } }
          if (hm) { const hx = lerp(x0, l.x, hs), hy = lerp(y0, l.y, hs), hz = lerp(z0, l.z, hs); if (S.alive) { try { ctx.hit(hm, dmg, { kb: tu.kb, src: 'strong', el: 'fire' }); } catch (e) {} } pop(l, hx, hy, Math.max(0, hz), true); DST.hit++; continue; }
          if (l.z < 0.9 && wallAt(X, l.x, l.y)) { pop(l, x0, y0, Math.max(0, z0), false); DST.wall++; continue; }
          if (l.z <= 0 || l.age > tu.life) { pop(l, l.x, l.y, Math.max(0, l.z), false); DST[l.z <= 0 ? 'floor' : 'life']++; continue; }
          l.trT -= dt; if (l.trT <= 0 && l.age > 0.05) { l.trT = 0.024;   /* (the first few hundredths are not kept: the trail never starts on the rider beside the vents) */ const q = l.tr.length >= 12 ? l.tr.pop() : [0, 0, 0]; q[0] = l.x; q[1] = l.y; q[2] = l.z; l.tr.unshift(q); } }
        if (sent && !ls.length && (fired >= N || act.dying)) act.dead = true; },
      over(c, B) { const T = S.T, ZT = S.ZT; c.setTransform(B); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.lineJoin = 'round';
        // trails: a red haze under an orange body under a yellow core, tapering in two steps (cheap for thirty)
        const LAY = LOW() ? [[RED, 1.4, 0.35], [AMB, 0.5, 0.85]] : [[RED, 1.9, 0.28], [ORG, 0.95, 0.6], [YEL, 0.38, 0.95]], TW = T * 0.12;
        for (const l of ls) { const n = l.tr.length; if (n < 2) continue; const fo = l.ex ? cl(1 - (S.t - l.end) / 0.3) : 1; if (fo <= 0.01) continue; const hx = H.sx(l.x), hy = H.sy(l.y) - l.z * ZT, h = n >> 1, kq = j => petK(S, H.sx(l.tr[j][0]), H.sy(l.tr[j][1]) - l.tr[j][2] * ZT, 0.06), kc = [Math.min(petK(S, hx, hy, 0.06), kq(h)), Math.min(kq(h), kq(n - 1))];
          for (const [col, wk, al] of LAY) { c.strokeStyle = col;
            for (let ch = 0; ch < 2; ch++) { const i0 = ch ? h : 0, i1 = ch ? n - 1 : h; if (i1 <= i0 && ch) continue; c.globalAlpha = Math.min(1, al * fo * kc[ch] * (ch ? 0.5 : 1)); c.lineWidth = Math.max(0.5, TW * wk * (ch ? 0.5 : 1)); c.beginPath();
              if (ch === 0) c.moveTo(hx, hy); else c.moveTo(H.sx(l.tr[i0][0]), H.sy(l.tr[i0][1]) - l.tr[i0][2] * ZT); for (let j = i0 + (ch ? 1 : 0); j <= i1; j++) c.lineTo(H.sx(l.tr[j][0]), H.sy(l.tr[j][1]) - l.tr[j][2] * ZT); c.stroke(); } } }
        const lh = sprLance(), gl = glowSprite(ORG);
        for (const l of ls) { if (l.ex) continue; const X0 = H.sx(l.x), Y0 = H.sy(l.y) - l.z * ZT, k = petK(S, X0, Y0, 0.1), ang = Math.atan2(l.vy * T - l.vz * ZT, l.vx * T), ia = Math.min(1, l.age / 0.04);
          put(c, B, gl, X0, Y0, T * 1.1, T * 1.1, 0.5 * k * ia, 0, true); c.globalCompositeOperation = 'lighter'; c.globalAlpha = k * ia; setT(c, B, X0, Y0, ang); c.drawImage(lh, -T * 0.55, -T * 0.16, T * 0.8, T * 0.26); }
        c.setTransform(B); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; },
      /* the GPU pictures: each lance a molten head with a tapering trail of turbulent fire; the vents' heat shimmer */
      gpuOver(Q) { const T = S.T, ZT = S.ZT, PT = act._PT || (act._PT = []);
        for (const l of ls) { const n = l.tr.length; if (n < 1) continue; const fo = l.ex ? cl(1 - (S.t - l.end) / 0.3) : 1; if (fo <= 0.01) continue; let m = 0;
          const stp = LOW() ? 2 : 1; PT[m++] = [H.sx(l.x), H.sy(l.y) - l.z * ZT]; for (let j = 0; j < n; j += stp) PT[m++] = [H.sx(l.tr[j][0]), H.sy(l.tr[j][1]) - l.tr[j][2] * ZT];
          if (m > 1 && !S.f3d) { Q.trail(PT, m, T * 0.14, 0.85, 0.85 * fo, l.i * 0.7); const nb = Math.min(m - 1, LOW() ? 2 : 6); for (let j = 0; j < nb; j++) { const k = j / nb; Q.beam(PT[j][0], PT[j][1], PT[j + 1][0], PT[j + 1][1], T * 0.055 * (1 - k), j < 2 ? WHT : YEL, 0.85 * fo * (1 - k)); } } }   /* (a white-hot thread down the first of it keeps the lance sharp) */
        for (const l of ls) { if (l.ex) continue; const X0 = H.sx(l.x), Y0 = H.sy(l.y) - l.z * ZT, ia = Math.min(1, l.age / 0.04); Q.glow(X0, Y0, T * 0.55, ORG, 0.5 * ia); if (!S.f3d) Q.fire(X0, Y0, T * 0.2, 1.2, ia, l.i); Q.glow(X0, Y0, T * 0.12, WHT, ia); }
        if (!sent) { const op = sm(t / tu.open), c0 = anchor(ctx, 'seat'); Q.shimmer(H.sx(c0.x), H.sy(c0.y) - c0.z * ZT, T * 2.4 * (0.7 + 0.3 * op), 0.3 * op, 0.75); } },
      /* (v327) in true 3D: each lance a tapered shaft of fire along its own path, wrapped in two spiralling fire ribbons, a molten head */
      gpu3d(Q3) { const K = Q3.K, PT = act._P3 || (act._P3 = []), PS = act._PS || (act._PS = [[], []]), low = Q3.low;
        for (const l of ls) { const n0 = l.tr.length; if (n0 < 1) continue; const fo = l.ex ? cl(1 - (S.t - l.end) / 0.3) : 1; if (fo <= 0.01) continue; let n = 0;
          const put = (x, y, z) => { const q = PT[n] || (PT[n] = [0, 0, 0]); q[0] = x; q[1] = y; q[2] = z; n++; }; put(l.x, l.y, l.z); for (let j = 0; j < n0; j += low ? 2 : 1) put(l.tr[j][0], l.tr[j][1], l.tr[j][2]);
          if (n > 1) { Q3.tube(PT, n, w => 0.12 * (1 - 0.75 * w), K.body, '#FF7A2E', 0.8 * fo, { heat: 0.95, seed: l.i * 0.7, m: low ? 5 : 7, af: w => 1 - w }); Q3.tube(PT, n, w => 0.19 * (1 - 0.75 * w), K.fire, '#FF7A2E', fo, { heat: 1.15, seed: l.i * 0.7, scroll: 4, m: low ? 5 : 7, af: w => 1 - w * 0.8 }); Q3.tube(PT, Math.max(2, n >> 1), w => 0.05 * (1 - w), K.core, '#FFF0C8', fo, { m: 4 });
            if (!low) for (let s2 = 0; s2 < 2; s2++) { const P2 = PS[s2]; for (let j = 0; j < n; j++) { const q = PT[j], w = j / (n - 1), ph = S.t * 14 + j * 1.3 + s2 * Math.PI, rr = 0.24 * (1 - 0.5 * w), p = P2[j] || (P2[j] = [0, 0, 0]); p[0] = q[0] + Math.cos(ph) * rr * 0.7; p[1] = q[1] + Math.cos(ph) * rr * 0.7; p[2] = q[2] + Math.sin(ph) * rr; }
              Q3.tube(P2, n, w => 0.06 * (1 - 0.6 * w), K.fire, '#FFB060', fo, { heat: 1.05, seed: l.i + s2, m: 4, af: w => 1 - w }); } }
          if (!l.ex) { Q3.sphere(l.x, l.y, l.z, 0.24, K.fire, '#FF7A2E', 1, { heat: 1.2, seed: l.i, amp: 0.3, flow: 2 }); Q3.sphere(l.x, l.y, l.z, 0.11, K.core, '#FFF2C8', 1, { amp: 0 }); } } },
      abort() { for (const l of ls) LPOOL.push(l); ls.length = 0; } };
    S.acts.push(act);
  }

  NM.fireballs = fireballs;
  NM.flare = flare;
  NM.__dbgS = { ST: DST, TUNE, BAKE, sprBall, sprPuff, sprLance, anchor };
})();

/* ================= FIRE_GFX (NIDHOGG_MOVES.FGFX): Nidhogg's effects on the GPU =================
   One offscreen WebGL canvas (WebGL2, else WebGL1), twice the game canvas's width x `res`: the left half takes what is
   solid (smoke and steam, premultiplied, laid over), the right half takes light alone (alpha = its brightest channel,
   added). blit() lays the left half 'source-over' and the right 'lighter', so every output is valid premultiplied colour
   and adds the same in every browser. Two draw calls a pass (smoke, light), one shader; each quad's kind is drawn from
   maths and noise in the fragment shader:
     0 a feathered glow · 1 a ring sharp outside and fading inward · 2 a gaussian beam · 3 a ball of fire (turbulent fbm,
     a temperature ramp white -> yellow -> orange -> red -> nothing, rolling with time) · 4 a flame tongue (a licking
     teardrop of fire, scrolling up it) · 5 burning ground (patchy embers and glowing cracks, light only) · 6 a fire beam
     (scrolling turbulent flame along a strip, white-hot core, ragged edges) · 7 a sparkle · 8 a heat shimmer ring ·
     9 smoke (solid: billowing fbm density).
   The painter takes the 2D path's own screen coordinates (under the game's camera transform), so each move's GPU picture
   is drawn from the same numbers as its 2D one; the pet's face is protected by a soft hole in the shader where asked.
   Used on real-GPU WebGL; a software rasteriser or no WebGL keeps the 2D path. window.__NG_GL = 1 forces it, 0 forces
   2D; a lost context falls back to 2D (rebuilt when restored). Draw calls, quads and the light / smoke split are in stats. */
(() => {
  const NM = self.NIDHOGG_MOVES;
  let cv = null, gl = null, PR = null, PRW = null, bq = null, ok = null, soft = false, info = '', why = '', whyW = '';
  /* (v375) two programs: the main one without Wind's kinds (33..39), and the whole shader for Wind's quads. If a device cannot
     build the larger one, only Wind's quads go without (the wind kit then draws them in 2D) and everything else stays on the GPU */
  const FSM = () => FS.replace(/\/\*<W>\*\/[\s\S]*?\/\*<\/W>\*\//g, '');
  const stats = { draws: 0, quads: 0, smoke: 0, W: 0, H: 0, frames: 0, maxDraws: 0, maxQuads: 0, maxSmoke: 0 };
  const HDR = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
  const VS = `attribute vec2 a_p, a_uv; attribute float a_k; attribute vec4 a_c; attribute vec3 a_q; uniform vec2 u_res; varying vec2 v_uv, v_px; varying float v_k; varying vec4 v_c; varying vec3 v_q;
void main(){ gl_Position = vec4(a_p.x / u_res.x * 2.0 - 1.0, 1.0 - a_p.y / u_res.y * 2.0, 0.0, 1.0); v_uv = a_uv; v_k = a_k; v_c = a_c; v_q = a_q; v_px = a_p; }`;
  const FS = HDR + `uniform float u_t, u_pass; uniform vec3 u_pet; varying vec2 v_uv, v_px; varying float v_k; varying vec4 v_c; varying vec3 v_q;
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1.0, 0.0)), f.x), mix(h1(i + vec2(0.0, 1.0)), h1(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * n2(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; } return s; }
vec3 ramp(float k){ k = clamp(k, 0.0, 1.2); vec3 c = mix(vec3(0.0), vec3(0.62, 0.1, 0.03), smoothstep(0.0, 0.25, k)); c = mix(c, vec3(0.95, 0.32, 0.09), smoothstep(0.2, 0.45, k)); c = mix(c, vec3(1.0, 0.6, 0.2), smoothstep(0.42, 0.65, k)); c = mix(c, vec3(1.0, 0.86, 0.42), smoothstep(0.62, 0.85, k)); return mix(c, vec3(1.0, 0.98, 0.9), smoothstep(0.85, 1.1, k)); }
float sq(float x){ return x * x; }
vec3 eramp(float k, vec3 c){ k = clamp(k, 0.0, 1.2); vec3 r = mix(vec3(0.0), c * 0.3, smoothstep(0.0, 0.22, k)); r = mix(r, c, smoothstep(0.18, 0.55, k)); r = mix(r, mix(c, vec3(1.0), 0.55), smoothstep(0.55, 0.85, k)); return mix(r, vec3(1.0), smoothstep(0.85, 1.1, k)); }   /* (v354) the fire ramp in any colour: dark, the colour, pale, white-hot */
float fth(float k){ float d = k - floor(k + 0.5); return d > 0.02 ? 0.2 + (d - 0.05) * 1.5 : 0.0; }   /* (v388 E) a beam's far-end feather (0: an inner link): how much of its length it thins and fades over */
float fte(float al, float fe){ return fe > 0.0 ? clamp((al - 1.0 + fe) / fe, 0.0, 1.0) : 0.0; }   /* (v388 E) 0..1 through that feather */
float ftk(float e){ float s = 1.0 - smoothstep(0.0, 1.0, e); return s * sqrt(s); }   /* (v388 E) the fade through it: no edge, a long soft tail */
float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h3(i), h3(i + vec3(1.0, 0.0, 0.0)), f.x), mix(h3(i + vec3(0.0, 1.0, 0.0)), h3(i + vec3(1.0, 1.0, 0.0)), f.x), f.y), mix(mix(h3(i + vec3(0.0, 0.0, 1.0)), h3(i + vec3(1.0, 0.0, 1.0)), f.x), mix(h3(i + vec3(0.0, 1.0, 1.0)), h3(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z); }
float fbm3(vec3 p){ return 0.5 * n3(p) + 0.27 * n3(p * 2.07 + 3.1) + 0.15 * n3(p * 4.13 + 7.7) + 0.08 * n3(p * 8.3 + 1.3); }
/*<AS-FN v436 AS: a segment's distance, the Scorpio sign's (three stems, two arches, a tail ending in an arrow; g in sign units, y up)>*/ float asSeg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
float asGly(vec2 g){ float d = min(min(asSeg(g, vec2(-0.5, -0.42), vec2(-0.5, 0.32)), asSeg(g, vec2(0.0, -0.42), vec2(0.0, 0.32))), asSeg(g, vec2(0.5, -0.3), vec2(0.5, 0.32)));
  if (g.y > 0.32) d = min(d, min(abs(length(g - vec2(-0.25, 0.32)) - 0.25), abs(length(g - vec2(0.25, 0.32)) - 0.25)));
  d = min(d, min(asSeg(g, vec2(0.5, -0.3), vec2(0.62, -0.55)), asSeg(g, vec2(0.62, -0.55), vec2(0.9, -0.62)))); return min(d, min(asSeg(g, vec2(0.9, -0.62), vec2(0.74, -0.7)), asSeg(g, vec2(0.9, -0.62), vec2(0.82, -0.47)))); }
/*<RZA-FN v464 RZ-A: Raziel's fire and ice (20g6, kinds 450..465): a light three-octave noise, cell distances (cracks, crystal seams), the frost's six-fold dendrite, a rune, the Gemini sign>*/
float rzF3(vec2 p){ return 0.55 * n2(p) + 0.3 * n2(p * 2.13 + 5.3) + 0.15 * n2(p * 4.37 + 1.7); }
vec2 rzVor(vec2 p, float sd){ vec2 i = floor(p), f = fract(p); float d1 = 8.0, d2 = 8.0; for (int y = -1; y <= 1; y++) { for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), o = vec2(h1(i + g + sd), h1(i + g + sd + 17.1)); float d = length(g + o - f); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) { d2 = d; } } } return vec2(d1, d2 - d1); }
float rzFlake(vec2 u, float sc, float sd){ float s = 1.0471976, a = atan(u.y, u.x) + sd, r = length(u) * sc; a = abs(mod(a + s * 0.5, s) - s * 0.5); vec2 p = vec2(cos(a), sin(a)) * r;
  float arm = exp(-sq(p.y / 0.016)) * step(0.02, p.x), w = p.x - p.y * 0.57735, br = abs(fract(w * 5.0) - 0.5) * 0.1732, bl = 0.2 * (1.0 - smoothstep(0.0, 1.0, p.x)) + 0.025;
  float brn = exp(-sq(br / 0.011)) * step(p.y, bl) * step(0.06, p.x), tw = abs(fract(w * 17.0) - 0.5) * 0.0509, twg = exp(-sq(tw / 0.0045)) * step(p.y, 0.045) * step(0.05, p.x) * 0.5;
  return (arm + brn + twg) * (1.0 - smoothstep(0.88, 1.0, r)); }
float rzRune(vec2 g, float h){ float d = 1.0; if (h > 0.25) d = min(d, abs(g.x - (h - 0.6) * 0.3) + step(0.38, abs(g.y)));
  if (fract(h * 7.3) > 0.45) d = min(d, abs(g.y - (fract(h * 3.1) - 0.5) * 0.5) + step(0.3, abs(g.x)));
  if (fract(h * 13.7) > 0.5) d = min(d, abs(g.x * 0.8 - g.y * 0.6 * sign(fract(h * 5.0) - 0.5)) + step(0.36, length(g)));
  if (fract(h * 29.1) > 0.6) d = min(d, abs(length(g - vec2(0.0, 0.1)) - 0.18)); return exp(-sq(d / 0.05)); }
float rzSeg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
float rzGem(vec2 g){ float d = min(rzSeg(g, vec2(-0.24, -0.36), vec2(-0.24, 0.36)), rzSeg(g, vec2(0.24, -0.36), vec2(0.24, 0.36)));
  d = min(d, abs(length(g - vec2(0.0, 1.05)) - 1.45) + step(0.52, abs(g.x)) + step(0.0, g.y)); return min(d, abs(length(g + vec2(0.0, 1.05)) - 1.45) + step(0.52, abs(g.x)) + step(g.y, 0.0)); }
/*<MD-FN v450 MD: Moby Dick's ocean (20k7r): a bit of a tile's missing-neighbour mask (k a power of two); a tile's feather (uv -1..1, sz tiles wide) toward its neighbours that are not water (mk: 1 -x, 2 +x, 4 -y, 8 +y, 16 -x-y, 32 +x-y, 64 -x+y, 128 +x+y)>*/
float mdB(float mk, float k){ return mod(floor(mk / k + 0.001), 2.0); }
float mdEdge(vec2 u, float mk, float sz){ if (mk < 0.5) return 1.0; float F = 0.55, dl = (u.x + 1.0) * 0.5 * sz, dr = (1.0 - u.x) * 0.5 * sz, du = (u.y + 1.0) * 0.5 * sz, dd = (1.0 - u.y) * 0.5 * sz, e = 1.0;
  if (mdB(mk, 1.0) > 0.5) e *= smoothstep(0.02, F, dl); if (mdB(mk, 2.0) > 0.5) e *= smoothstep(0.02, F, dr); if (mdB(mk, 4.0) > 0.5) e *= smoothstep(0.02, F, du); if (mdB(mk, 8.0) > 0.5) e *= smoothstep(0.02, F, dd);
  if (mdB(mk, 16.0) > 0.5) e *= smoothstep(0.02, F, length(vec2(dl, du))); if (mdB(mk, 32.0) > 0.5) e *= smoothstep(0.02, F, length(vec2(dr, du))); if (mdB(mk, 64.0) > 0.5) e *= smoothstep(0.02, F, length(vec2(dl, dd))); if (mdB(mk, 128.0) > 0.5) e *= smoothstep(0.02, F, length(vec2(dr, dd)));
  return e; }
/* v455 MD2: the same feather F tiles wide (the water's rim band, its luminous edge); a straight streak of Shiny Aqua Illusion's sheen in cells of p (rotated), three strokes: x wide turquoise, y aqua, z a thin white line */
float mdEdgeF(vec2 u, float mk, float sz, float F){ if (mk < 0.5) return 1.0; float dl = (u.x + 1.0) * 0.5 * sz, dr = (1.0 - u.x) * 0.5 * sz, du = (u.y + 1.0) * 0.5 * sz, dd = (1.0 - u.y) * 0.5 * sz, e = 1.0;
  if (mdB(mk, 1.0) > 0.5) e *= smoothstep(0.0, F, dl); if (mdB(mk, 2.0) > 0.5) e *= smoothstep(0.0, F, dr); if (mdB(mk, 4.0) > 0.5) e *= smoothstep(0.0, F, du); if (mdB(mk, 8.0) > 0.5) e *= smoothstep(0.0, F, dd);
  if (mdB(mk, 16.0) > 0.5) e *= smoothstep(0.0, F, length(vec2(dl, du))); if (mdB(mk, 32.0) > 0.5) e *= smoothstep(0.0, F, length(vec2(dr, du))); if (mdB(mk, 64.0) > 0.5) e *= smoothstep(0.0, F, length(vec2(dl, dd))); if (mdB(mk, 128.0) > 0.5) e *= smoothstep(0.0, F, length(vec2(dr, dd)));
  return e; }
vec3 mdSheen(vec2 p, float sd){ vec2 g = vec2(p.x / 4.2, p.y / 0.9) + sd, gi = floor(g), gf = fract(g); float h = h1(gi + 3.7), on = step(0.42, h), L = 0.3 + 0.55 * h1(gi + 8.1), x0 = 0.5 - L * 0.5 + (h1(gi + 1.9) - 0.5) * (1.0 - L) * 0.8;
  float al = smoothstep(x0, x0 + 0.08, gf.x) * (1.0 - smoothstep(x0 + L - 0.08, x0 + L, gf.x)), y = (gf.y - 0.35 - 0.3 * h1(gi + 5.3) - 0.07 * sin(gf.x * 26.0 + h * 40.0)) * 0.9;
  return vec3(exp(-sq(y / 0.16)), exp(-sq(y / 0.06)), exp(-sq(y / 0.022))) * on * al * (0.6 + 0.4 * h1(gi + 2.2)); }
/*</MD-FN>*/
/*<TM-FN v451 TM: Tiamat's ground discharge (20k9m): the branching pattern at p (tiles from the impact) out to R, seed sd: five main branches to R, forks of 10, 20, 40 branches from 0.2, 0.4, 0.6 R that end on their own; x its bright lines, y their glow>*/
vec2 tmBr(vec2 p, float R, float sd, float tt){ float d = length(p), a = atan(p.y, p.x), m = 0.0, g = 0.0;
  for (int k = 0; k < 4; k++) { float fl = float(k), n = 5.0 * pow(2.0, fl), r0 = fl * R * 0.2; if (d < r0) break;
    float x = a / 6.2831853 * n + sd * (fl + 1.0), ci = floor(x + 0.5), cm = mod(ci, n), h = h1(vec2(cm, fl * 3.7 + sd)), wg = n2(vec2(d * (1.6 + fl * 0.8) + h * 9.0, cm * 1.37 + fl * 5.1)) - 0.5;
    float dist = abs(x - ci - wg * 0.55) * 6.2831853 / n * d, end = k == 0 ? R : r0 + R * (0.18 + 0.4 * h), on = (k == 0 ? 1.0 : step(0.3, h)) * smoothstep(end, end - 0.35, d) * smoothstep(r0, r0 + 0.2, d);
    float w = 0.05 * (1.0 - 0.17 * fl) * (1.0 + 0.5 * (1.0 - d / max(R, 0.1))), fk = (1.0 - 0.18 * fl) * (0.75 + 0.25 * sin(tt * 31.0 + h * 40.0));
    m = max(m, exp(-sq(dist / w)) * on * fk); g = max(g, exp(-sq(dist / (w * 5.0))) * on * fk); }
  return vec2(m, g); }
/*</TM-FN>*/
float caus(vec2 p, float t){ vec2 i = p; float c = 1.0; for (int n = 0; n < 4; n++) { float tt = t * (1.0 - 3.5 / float(n + 1)); i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x)); c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / 0.005), p.y / (cos(i.y + tt) / 0.005))); } c /= 4.0; c = 1.17 - pow(c, 1.4); return clamp(pow(abs(c), 8.0), 0.0, 1.6); }   /* (v361) the web of light that water throws (after the classic tileable caustic) */
float hsd(vec2 p){ p.x = abs(p.x); if (p.y + p.x > 1.0) return length(p - vec2(0.25, 0.75)) - 0.35355; vec2 a = p - vec2(0.0, 1.0), b = p - vec2(0.5 * max(p.x + p.y, 0.0)); return sqrt(min(dot(a, a), dot(b, b))) * sign(p.x - p.y); }   /* (v402, Sunflare) a rounded love heart's signed distance: its point at the origin, its lobes' top at y 1.1, 1.2 wide */
vec2 hmap(vec2 u){ return vec2(u.x * 0.72, 0.53 - u.y * 0.68); }   /* (v402) a quad's uv to the heart's own space: the heart fills 84% of the quad */
float sd5(vec2 p, float r, float rf){ vec2 k1 = vec2(0.809017, -0.587785), k2 = vec2(-0.809017, -0.587785); p.x = abs(p.x); p -= 2.0 * max(dot(k1, p), 0.0) * k1; p -= 2.0 * max(dot(k2, p), 0.0) * k2; p.x = abs(p.x); p.y -= r;
  vec2 ba = rf * vec2(-k1.y, k1.x) - vec2(0.0, 1.0); float h = clamp(dot(p, ba) / dot(ba, ba), 0.0, r); return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y); }   /* (v404 LT) a five-pointed star's signed distance (a point up, r its points' reach, rf how deep its notches) */
float wprof(float a){ float u = mod(a, 1.2566371); u = min(u, 1.2566371 - u); float c = cos(u), s = sin(u); return 0.31153 / (c * 0.31153 + s * 0.57122) * (1.0 - 0.07 * exp(-u * u / 0.008)); }   /* (v404 LT, Wish Upon a Star) its star's polar profile (20k4h prof): 1 at a point (angle 0, 72 deg ...), 0.53 at a notch */
vec4 u4s(vec4 c, float r, float x0, float x1, vec4 c1){ return mix(c, c1, clamp((r - x0) / (x1 - x0), 0.0, 1.0)); }   /* (v391 U4) */
vec4 u4g(float p, float r){ vec4 c;   /* (v391 U4) Dead Scream's 2D sprites (20k5k) as exact gradients: 1 the scream band, 2 the wide wave, 3 the darkened air, 4 dark smoke, 5 pale smoke, 6 the mouth's hollow, 11 the light band; colour and alpha, not premultiplied */
  if (p < 1.5) { c = vec4(0.0941, 0.0431, 0.1804, 0.0); c = u4s(c, r, 0.5, 0.68, vec4(0.0549, 0.0275, 0.102, 0.32)); c = u4s(c, r, 0.68, 0.82, vec4(0.1686, 0.0431, 0.2706, 0.62)); c = u4s(c, r, 0.82, 0.9, vec4(0.4275, 0.1569, 0.6588, 0.7)); c = u4s(c, r, 0.9, 0.945, vec4(0.6471, 0.3608, 1.0, 0.8)); c = u4s(c, r, 0.945, 0.975, vec4(0.8157, 0.6824, 1.0, 0.35)); c = u4s(c, r, 0.975, 1.0, vec4(0.8157, 0.6824, 1.0, 0.0)); }
  else if (p < 2.5) { c = vec4(0.0941, 0.0431, 0.1804, 0.0); c = u4s(c, r, 0.42, 0.66, vec4(0.0706, 0.0353, 0.1333, 0.42)); c = u4s(c, r, 0.66, 0.84, vec4(0.1686, 0.0431, 0.2706, 0.62)); c = u4s(c, r, 0.84, 0.93, vec4(0.2745, 0.1569, 0.4314, 0.45)); c = u4s(c, r, 0.93, 1.0, vec4(0.2745, 0.1569, 0.4314, 0.0)); }
  else if (p < 3.5) { c = vec4(0.0314, 0.0196, 0.0588, 0.6); c = u4s(c, r, 0.0, 0.45, vec4(0.0549, 0.0314, 0.102, 0.34)); c = u4s(c, r, 0.45, 0.75, vec4(0.0941, 0.0431, 0.1804, 0.1)); c = u4s(c, r, 0.75, 1.0, vec4(0.0941, 0.0431, 0.1804, 0.0)); }
  else if (p < 4.5) { c = vec4(0.0549, 0.0275, 0.102, 0.7); c = u4s(c, r, 0.0, 0.45, vec4(0.1686, 0.0431, 0.2706, 0.38)); c = u4s(c, r, 0.45, 0.8, vec4(0.2745, 0.1882, 0.3216, 0.08)); c = u4s(c, r, 0.8, 1.0, vec4(0.2745, 0.1882, 0.3216, 0.0)); }
  else if (p < 5.5) { c = vec4(0.3843, 0.2745, 0.502, 0.42); c = u4s(c, r, 0.0, 0.45, vec4(0.2745, 0.1882, 0.3216, 0.24)); c = u4s(c, r, 0.45, 1.0, vec4(0.1686, 0.0431, 0.2706, 0.0)); }
  else if (p < 6.5) { c = vec4(0.0314, 0.0196, 0.0588, 0.96); c = u4s(c, r, 0.0, 0.6, vec4(0.0392, 0.0235, 0.0784, 0.88)); c = u4s(c, r, 0.6, 0.85, vec4(0.0941, 0.0431, 0.1804, 0.4)); c = u4s(c, r, 0.85, 1.0, vec4(0.0941, 0.0431, 0.1804, 0.0)); }
  else if (p < 11.5) { c = vec4(0.4275, 0.1569, 0.6588, 0.0); c = u4s(c, r, 0.66, 0.84, vec4(0.4275, 0.1569, 0.6588, 0.28)); c = u4s(c, r, 0.84, 0.93, vec4(0.6471, 0.3608, 1.0, 0.7)); c = u4s(c, r, 0.93, 0.965, vec4(0.8157, 0.6824, 1.0, 0.75)); c = u4s(c, r, 0.965, 1.0, vec4(0.8157, 0.6824, 1.0, 0.0)); }
  else c = vec4(0.0); return c; }
vec3 dcr(vec2 u, float span, float th){ float rr = length(u), an = atan(u.y, u.x), s = mod(-an + 0.04, 6.2831853) - 0.04, v = s / max(span, 0.05), tk = th * (1.0 - 0.6 * clamp(v, 0.0, 1.0));
  return vec3((0.8 - rr) / max(tk, 0.004), v, smoothstep(-0.035, 0.0, s) * step(v, 1.0)); }   /* (v404 DK) a crescent cut (kinds 54, 55): an arc of radius 0.8, its head at angle 0, its tail round toward -v: x across (0 the sharp outer edge .. 1 the inner), y along (0 head .. 1 tail), z inside */
vec2 uhP(float t){ float s = sin(t), c = cos(t), c2 = 2.0 * c * c - 1.0, c3 = c * (4.0 * c * c - 3.0), c4 = 2.0 * c2 * c2 - 1.0; return vec2(16.0 * s * s * s / 17.0, -(13.0 * c - 5.0 * c2 - 2.0 * c3 - c4) / 17.0 + 0.15); }   /* (v409 DK2, Umbra Heart) its 2D heart curve (lobes up, the point at y 1.15, the cleft at -0.144) */
vec3 uhd(vec2 p){ float sx = p.x < 0.0 ? -1.0 : 1.0; p.x = abs(p.x); vec2 a = uhP(0.0), bq = a, bn = vec2(0.0, -1.0); float best = 1e9;
  for (int i = 1; i <= 22; i++) { vec2 b = uhP(3.1415927 * float(i) / 22.0), e = b - a, w = p - a; vec2 q = a + e * clamp(dot(w, e) / dot(e, e), 0.0, 1.0); float dd = dot(p - q, p - q); if (dd < best) { best = dd; bq = q; bn = normalize(vec2(e.y, -e.x)); } a = b; }
  float d = sqrt(best) * (dot(p - bq, bn) > 0.0 ? 1.0 : -1.0); return vec3(d, bn.x * sx, bn.y); }   /* (v409 DK2) that curve's signed distance (negative inside) and its outward normal */
vec3 sat5(float k, vec3 a, vec3 b, vec3 c, vec3 d, vec3 e){ k = clamp(k, 0.0, 1.0) * 4.0; return k < 1.0 ? mix(a, b, k) : k < 2.0 ? mix(b, c, k - 1.0) : k < 3.0 ? mix(c, d, k - 2.0) : mix(d, e, k - 3.0); }   /* (v412 SA) the satin's colour ramps, dark to lit (kind 64): its upper face and its underside per palette (0 Eternal Light, 1 rose, 2 pearl, 3 Heartache: the 2D strips' own ramps) */
vec3 satTop(float p, float k){ if (p < 0.5) return sat5(k, vec3(0.561, 0.176, 0.451), vec3(0.768, 0.261, 0.535), vec3(0.925, 0.353, 0.637), vec3(1.0, 0.565, 0.771), vec3(1.0, 0.941, 0.969)); if (p < 1.5) return sat5(k, vec3(0.851, 0.294, 0.569), vec3(0.934, 0.359, 0.645), vec3(1.0, 0.458, 0.725), vec3(1.0, 0.69, 0.824), vec3(1.0, 0.941, 0.969));
  if (p < 2.5) return sat5(k, vec3(0.898, 0.545, 0.745), vec3(0.949, 0.631, 0.79), vec3(1.0, 0.718, 0.835), vec3(1.0, 0.859, 0.918), vec3(1.0)); return sat5(k, vec3(0.788, 0.322, 0.624), vec3(0.954, 0.459, 0.783), vec3(1.0, 0.609, 0.863), vec3(1.0, 0.736, 0.904), vec3(1.0, 0.918, 0.969)); }
vec3 satBack(float p, float k){ if (p < 0.5) return sat5(k, vec3(0.29, 0.071, 0.22), vec3(0.459, 0.137, 0.364), vec3(0.618, 0.198, 0.464), vec3(0.761, 0.251, 0.498), vec3(0.906, 0.478, 0.71)); if (p > 1.5 && p < 2.5) return sat5(k, vec3(0.62, 0.282, 0.471), vec3(0.741, 0.408, 0.58), vec3(0.839, 0.541, 0.69), vec3(0.918, 0.69, 0.8), vec3(0.969, 0.847, 0.906)); if (p < 2.5) return sat5(k, vec3(0.431, 0.114, 0.294), vec3(0.486, 0.139, 0.331), vec3(0.541, 0.165, 0.369), vec3(0.71, 0.302, 0.525), vec3(0.878, 0.439, 0.682));
  return sat5(k, vec3(0.478, 0.133, 0.384), vec3(0.629, 0.189, 0.479), vec3(0.826, 0.229, 0.616), vec3(0.964, 0.314, 0.747), vec3(1.0, 0.604, 0.875)); }
vec4 lmO(vec4 A, vec3 c, float a){ a = clamp(a, 0.0, 1.0); return vec4(c * a + A.rgb * (1.0 - a), a + A.a * (1.0 - a)); }   /* (v412 LM) premultiplied 'over' */
vec2 lmIB(vec2 p, vec2 a, vec2 b, vec2 c, vec2 d){ vec2 e = b - a, f = d - a, g = a - b + c - d, h = p - a; float k2 = g.x * f.y - g.y * f.x, k1 = e.x * f.y - e.y * f.x + h.x * g.y - h.y * g.x, k0 = h.x * e.y - h.y * e.x, v, s; vec2 dn;
  if (abs(k2) < 1e-4) { v = -k0 / (abs(k1) > 1e-6 ? k1 : 1e-6); dn = e + g * v; return vec2(abs(dn.x) > abs(dn.y) ? (h.x - f.x * v) / dn.x : (h.y - f.y * v) / dn.y, v); }
  float w = k1 * k1 - 4.0 * k0 * k2; if (w < 0.0) return vec2(-9.0); w = sqrt(w); v = (-k1 - w) / (2.0 * k2); dn = e + g * v; s = abs(dn.x) > abs(dn.y) ? (h.x - f.x * v) / dn.x : (h.y - f.y * v) / dn.y;
  if (s < -0.01 || s > 1.01 || v < -0.01 || v > 1.35) { v = (-k1 + w) / (2.0 * k2); dn = e + g * v; s = abs(dn.x) > abs(dn.y) ? (h.x - f.x * v) / dn.x : (h.y - f.y * v) / dn.y; } return vec2(s, v); }   /* (v412 LM) a point's place in a quad a b c d: s across a -> b, v down a -> d (inverse bilinear) */
float lmSeg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0)); }   /* (v412 LM) */
float lmAr(vec2 p, float hw, float hh){ p.x = abs(p.x); float cy = -hh + hw; if (p.y < cy) return length(p - vec2(0.0, cy)) - hw; float rb = 0.62 * hw; vec2 q = p - vec2(hw - rb, hh - rb); return (q.x > 0.0 && q.y > 0.0) ? length(q) - rb : max(p.x - hw, p.y - hh); }   /* (v412 LM, Love Mirrors) the mirror's outline (20k4l mPath: an arched top, straight sides, a rounded foot), signed distance in sprite px */
float lmFh(float f){ f = clamp(f, 0.0, 1.0); return 0.5 * smoothstep(0.0, 0.16, f) + 0.22 * sin(3.1416 * clamp((f - 0.16) / 0.44, 0.0, 1.0)) - 0.12 * exp(-sq((f - 0.65) / 0.06)) + 0.5 * sqrt(max(0.0, 1.0 - sq((f - 0.84) / 0.16))) * smoothstep(0.66, 0.72, f); }   /* (v412 LM) the mirror frame's moulding across it (0 at the face .. 1 its outer edge): a lip, a cove, the wire's groove, a round outer bead */
vec3 lmMt(vec3 n, vec3 Ld, vec3 Hv){ float df = max(dot(n, Ld), 0.0); return mix(vec3(0.42, 0.24, 0.27), vec3(0.96, 0.75, 0.78), df) + vec3(1.0, 0.94, 0.97) * (pow(max(dot(n, Hv), 0.0), 36.0) * 0.95 + sq(1.0 - n.z) * 0.15); }   /* (v412 LM) polished rose gold */
vec3 lmRt(vec3 n, float cy, float sy, float ct, float st){ n = vec3(n.x * cy + n.z * sy, n.y, -n.x * sy + n.z * cy); return vec3(n.x, n.y * ct + n.z * st, -n.y * st + n.z * ct); }   /* (v412 LM) a normal turned by a yaw (cos, sin) then tilted down (cos, sin) */
/* (v415 EA) Earth's ults (20k2b/c/d/f/k), kinds 73..79. Solids are ray-cast (convex crystals and stones: the exact ray through the intersection of
   half-spaces n.p <= d, as the 2D bakes in 20k2e cast it) or ray-marched (Rocky's fists) per pixel in the EARTHC view: x right, y toward the viewer,
   z up; screen x = x, screen y = y GY - z (GY 0.55), so a pixel's ray is the world step (0, 1, GY). eaPl takes one face; eaSE gives the distance to
   the silhouette and to the nearest edge in px (for the soft edge and the bevels) */
float eaU1, eaU2, eaLo, eaMs, eaSil, eaEd, eaTh, eaSS, eaRR, eaMD, eaSD; vec4 eaN1, eaN2, eaNB; mat3 eaM; vec3 eaQ;
const vec3 eaLt = vec3(-0.5105, 0.4641, 0.7239), eaVw = vec3(0.0, 0.83662, 0.54778), eaHv = vec3(-0.2702, 0.6884, 0.6731);
void eaI(){ eaU1 = 1e9; eaU2 = 1e9; eaLo = -1e9; eaMs = 0.0; eaN1 = vec4(0.0, 1.0, 0.0, 0.0); eaN2 = eaN1; eaNB = vec4(0.0, -1.0, 0.0, 0.0); }
void eaPl(vec3 n, float d, vec2 s){ float a = n.y + n.z * 0.55, r = d - n.x * s.x + n.z * s.y;
  if (a > 1e-4) { float v = r / a; if (v < eaU1) { eaU2 = eaU1; eaN2 = eaN1; eaU1 = v; eaN1 = vec4(n, d); } else if (v < eaU2) { eaU2 = v; eaN2 = vec4(n, d); } }
  else if (a < -1e-4) { float v = r / a; if (v > eaLo) { eaLo = v; eaNB = vec4(n, d); } }
  else if (r < 0.0) eaMs = 1.0; }
vec2 eaG(vec3 n){ float a = n.y + n.z * 0.55; return vec2(-n.x, n.z) / (abs(a) > 1e-4 ? a : 1e-4); }
vec2 eaSE(float S){ return vec2(eaMs > 0.5 || eaLo < -1e8 ? -9.0 : (eaU1 - eaLo) / clamp(length(eaG(eaN1.xyz) - eaG(eaNB.xyz)), 1e-3, 6.0) * S, eaU2 > 1e8 ? 1e4 : (eaU2 - eaU1) / max(length(eaG(eaN2.xyz) - eaG(eaN1.xyz)), 1e-3) * S); }
mat3 eaFr(vec3 A, float sp){ vec3 X = normalize(cross(abs(A.z) < 0.95 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0), A)), Y = cross(A, X); float c = cos(sp), s = sin(sp); return mat3(c * X + s * Y, c * Y - s * X, A); }
vec3 eaLoc(mat3 M, vec3 p){ return vec3(dot(p, M[0]), dot(p, M[1]), dot(p, M[2])); }
/* a crystal's faces: six sides of radius rr jittered by sd; md 0 a spire (its root at the origin, a pyramid tip at z 1, tapering, cut by the floor),
   1 doubly terminated (z -0.5 .. 0.5), 2 a shard (a point at +0.5, broken off at -0.45) */
void eaCry(vec2 s, mat3 M, float sd, float rr, float md){
  vec2 to = (vec2(h1(vec2(sd, 1.3)), h1(vec2(sd, 2.9))) - 0.5) * rr * 0.5, tb = (vec2(h1(vec2(sd, 4.1)), h1(vec2(sd, 5.7))) - 0.5) * rr * 0.4;
  for (int i = 0; i < 6; i++) { float fi = float(i), a = fi * 1.0471976 + (h1(vec2(sd + fi * 2.3, 3.1)) - 0.5) * 0.35, ri = rr * (0.82 + 0.3 * h1(vec2(sd + fi * 5.1, 1.7))), kk = 0.8 + 0.4 * h1(vec2(sd + fi * 3.7, 8.3)); vec2 cs = vec2(cos(a), sin(a)); vec3 n;
    if (md < 0.5) { float rs = ri * 0.62; n = vec3(cs, (ri - rs) / 0.5); eaPl(M * normalize(n), ri / length(n), s); n = vec3(cs, rs / 0.5 * kk); eaPl(M * normalize(n), dot(n, vec3(to, 1.0)) / length(n), s); }
    else { eaPl(M * vec3(cs, 0.0), ri, s); n = vec3(cs, ri / 0.28 * kk); eaPl(M * normalize(n), dot(n, vec3(to, 0.5)) / length(n), s);
      if (md < 1.5) { n = vec3(cs, -ri / 0.28 * (1.8 - kk)); eaPl(M * normalize(n), dot(n, vec3(tb, -0.5)) / length(n), s); } } }
  if (md < 0.5) eaPl(vec3(0.0, 0.0, -1.0), 0.0, s);
  else if (md > 1.5) { vec3 n = normalize(vec3(h1(vec2(sd, 6.6)) - 0.5, h1(vec2(sd, 7.7)) - 0.5, -1.2)); eaPl(M * n, 0.45 * abs(n.z), s); } }
/* kinds 73 / 76 (a crystal's body / its light) share this: v_q.x md x 1000 + seed, v_q.y px per unit + its radius (fraction), v_q.z an angle + 7 x
   floor(100 x a second one): md 0 the lean's azimuth and the lean (the unit its height; the quad from 0.14 below the root to 1.14 above it),
   md 1 / 2 the axis's angle on screen and its roll (the unit its length; the quad 0.62 of it either way) */
void eaCSet(vec2 u){ eaMD = floor(v_q.x / 1000.0 + 0.0001); eaSD = v_q.x - eaMD * 1000.0; eaSS = floor(v_q.y); eaRR = max(v_q.y - eaSS, 0.02); float lq = floor(v_q.z / 7.0 + 0.0001), an = v_q.z - lq * 7.0, sk = 0.0; vec2 s; vec3 A; float sp;
  if (eaMD < 0.5) { sk = floor(lq / 200.0 + 0.0001); lq -= sk * 200.0; sk /= 40.0; float ln = lq / 100.0; s = vec2(u.x * 0.62, u.y * 0.66 - 0.48); A = vec3(sin(ln) * cos(an), sin(ln) * sin(an), cos(ln)); sp = eaSD * 2.39; }   /* (md 0: + 200 x floor(40 x its sink): its root that far under the floor, of its height) */
  else { s = u * 0.62; A = normalize(vec3(cos(an), eaMD > 1.5 ? (h1(vec2(eaSD, 9.1)) - 0.5) * 1.2 : 0.12, -sin(an))); sp = lq / 100.0; }
  eaM = eaFr(A, sp); eaI(); eaCry(s, eaM, eaSD, eaRR, eaMD); if (eaMD < 0.5) eaPl(vec3(0.0, 0.0, -1.0), -sk, s); vec2 se = eaSE(eaSS); eaSil = se.x; eaEd = se.y; eaTh = (eaU1 - eaLo) * 1.14127; eaQ = eaLoc(eaM, vec3(s.x, eaU1, eaU1 * 0.55 - s.y)); }
vec3 eaAm(float k, float p){ k = clamp(k, 0.0, 1.0) * 5.0; vec3 a = vec3(0.204, 0.086, 0.02), b = vec3(0.408, 0.196, 0.043), c = vec3(0.69, 0.376, 0.075), d = vec3(0.886, 0.573, 0.141), e = vec3(0.973, 0.753, 0.314), f = vec3(1.0, 0.902, 0.675);
  if (p > 0.5) { a = vec3(0.17, 0.035, 0.015); b = vec3(0.4, 0.09, 0.025); c = vec3(0.74, 0.24, 0.05); d = vec3(0.95, 0.46, 0.1); e = vec3(1.0, 0.69, 0.29); f = vec3(1.0, 0.9, 0.66); }   /* (1: ember crystal, redder) */
  return k < 1.0 ? mix(a, b, k) : k < 2.0 ? mix(b, c, k - 1.0) : k < 3.0 ? mix(c, d, k - 2.0) : k < 4.0 ? mix(d, e, k - 3.0) : mix(e, f, k - 4.0); }
/* rough stone at world normal n, object point q (about a unit across): grained albedo, soft-banded light, a warm bounce from below, a cool sky
   rim, a matte sheen; moss (0..1) on what faces up */
vec3 eaStone(vec3 n, vec3 q, float sd, float moss){ float ndl = max(dot(n, eaLt), 0.0), ndv = max(dot(n, eaVw), 0.0), t1 = n3(q * 3.0 + sd), t2 = n3(q * 11.0 + 3.0), t3 = n3(q * 27.0 + sd * 1.7);
  float alb = 0.8 + 0.34 * (t1 - 0.5) + 0.24 * (t2 - 0.5) + 0.16 * (t3 - 0.5) + (t3 > 0.78 ? 0.3 * (t3 - 0.78) / 0.22 : 0.0), b = clamp((0.3 * smoothstep(0.04, 0.18, ndl) + 0.35 * smoothstep(0.34, 0.48, ndl) + 0.35 * smoothstep(0.66, 0.78, ndl)) * 0.45 + 0.55 * ndl, 0.0, 1.0) * alb + 0.07;
  vec3 c = mix(vec3(0.05, 0.038, 0.028), vec3(0.21, 0.165, 0.12), smoothstep(0.0, 0.45, b)); c = mix(c, vec3(0.52, 0.42, 0.31), smoothstep(0.4, 1.05, b));
  float fr = pow(1.0 - ndv, 2.4); c += vec3(0.59, 0.34, 0.08) * fr * clamp(-n.z * 1.1 + 0.25, 0.0, 1.0) * 0.55 + vec3(0.16, 0.17, 0.2) * fr * clamp(n.z * 1.2 - 0.3, 0.0, 1.0) * 0.3 + vec3(0.9, 0.8, 0.67) * pow(max(dot(n, eaHv), 0.0), 22.0) * 0.2 * (0.4 + t2);
  float mo = moss * smoothstep(0.2, 0.65, n.z) * smoothstep(0.45, 0.6, n3(q * 3.5 + sd + 20.0) + 0.2 * (t3 - 0.5)); c = mix(c, mix(vec3(0.06, 0.09, 0.03), vec3(0.29, 0.4, 0.12), 0.3 + 0.7 * ndl) * (0.7 + 0.6 * t3), mo * 0.92);
  return c; }
/* a stone's faces (kind 74 md 0): nine broad ones round it and four chips, radius about 0.85 */
void eaRk(vec2 s, mat3 M, float sd){ for (int i = 0; i < 9; i++) { float fi = float(i), yy = 1.0 - (fi + 0.5) / 4.5, rr = sqrt(1.0 - yy * yy), th = fi * 2.39996 + h1(vec2(sd + fi, 1.0)) * 0.6;
    eaPl(M * normalize(vec3(cos(th) * rr + (h1(vec2(sd + fi * 3.1, 2.0)) - 0.5) * 0.3, yy + (h1(vec2(sd + fi * 4.3, 3.0)) - 0.5) * 0.3, sin(th) * rr + (h1(vec2(sd + fi * 5.9, 4.0)) - 0.5) * 0.3)), 0.8 + 0.1 * h1(vec2(sd + fi * 7.7, 5.0)), s); }
  for (int i = 0; i < 4; i++) { float fi = float(i); eaPl(M * normalize(vec3(h1(vec2(sd + fi, 6.0)), h1(vec2(sd + fi * 1.3, 7.0)), h1(vec2(sd + fi * 1.7, 8.0))) - 0.5), 0.86 + 0.08 * h1(vec2(sd + fi, 9.0)), s); } }
/* a slab's faces (kind 74 md 1): a block 1 x 0.62 x 0.2 (half sizes), its edges chamfered, a corner knocked off */
void eaSb(vec2 s, mat3 M, float sd){ vec3 e = vec3(1.0, 0.62, 0.2); for (int i = 0; i < 3; i++) { vec3 n = i == 0 ? vec3(1.0, 0.0, 0.0) : i == 1 ? vec3(0.0, 1.0, 0.0) : vec3(0.0, 0.0, 1.0); float d = dot(n, e); eaPl(M * n, d, s); eaPl(-(M * n), d, s); }
  for (int i = 0; i < 4; i++) { float fi = float(i), sx = mod(fi, 2.0) * 2.0 - 1.0, sy = floor(fi / 2.0) * 2.0 - 1.0; eaPl(M * normalize(vec3(sx, 0.0, 1.0)), (1.0 + 0.2) * 0.7071 - 0.06 - 0.04 * h1(vec2(sd, fi)), s); eaPl(M * normalize(vec3(0.0, sy, 1.0)), (0.62 + 0.2) * 0.7071 - 0.06 - 0.04 * h1(vec2(sd + 3.0, fi)), s); }
  eaPl(M * normalize(vec3(1.0, 1.0, 0.6) * vec3(sign(h1(vec2(sd, 4.4)) - 0.5), sign(h1(vec2(sd, 5.5)) - 0.5), 1.0)), 1.32, s); }
/* Rocky's fist (kind 75), ray-marched: ~18 stones on a hand (fist units: x toward the knuckles, y the pinky side, z the back of the hand; a right
   fist, 20k2k model()); each a block with rounded, chamfered corners; the nearest two distances and the nearest stone's group are kept (eaFk, eaFg)
   for the crevices between them */
vec2 eaFk; float eaFg;
void eaFu(float d, float g){ if (d < eaFk.x) { eaFk.y = eaFk.x; eaFk.x = d; eaFg = g; } else if (d < eaFk.y) eaFk.y = d; }
vec3 eaRy(vec3 p, float c, float s){ return vec3(c * p.x - s * p.z, p.y, s * p.x + c * p.z); }   /* (a turn about y given as its cosine and sine: no trigonometry per step) */
vec3 eaRxyz(vec3 p, vec3 r){ float c = cos(r.z), s = sin(r.z); p = vec3(c * p.x + s * p.y, -s * p.x + c * p.y, p.z); c = cos(r.y); s = sin(r.y); p = vec3(c * p.x - s * p.z, p.y, s * p.x + c * p.z); c = cos(r.x); s = sin(r.x); return vec3(p.x, c * p.y + s * p.z, -s * p.y + c * p.z); }
float eaSt(vec3 p, vec3 e){ float r = min(e.x, min(e.y, e.z)) * 0.42; vec3 q = abs(p) - e + r; return max(length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r, (dot(abs(p) / e, vec3(1.0)) - 2.3) * 0.33 * min(e.x, min(e.y, e.z))); }
float eaFist(vec3 p, float tier, float bld, float kb){ eaFk = vec2(9.0); eaFg = 0.0; float g1 = (1.0 - smoothstep(0.0, 0.34, bld)) * 0.45, g2 = (1.0 - smoothstep(0.3, 0.68, bld)) * 0.45, g3 = (1.0 - smoothstep(0.62, 1.0, bld)) * 0.45, bg = kb - 1.0;
  eaFu(eaSt(p - vec3(-0.05, 0.0, -0.06), vec3(0.53, 0.6, 0.35)) + g1, 1.0);
  eaFu(eaSt(eaRy(p - vec3(-0.1, 0.02, 0.3), 0.995004, -0.0998334), vec3(0.5, 0.63, 0.13)) + g1, 2.0);
  if (tier > 1.5 || bg > 0.05) eaFu(eaSt(eaRy(p - vec3(0.16, 0.0, 0.41), 0.968912, -0.247404), vec3(0.11, 0.57, 0.08)) + g1, 2.0);
  if (tier > 2.5 || bg > 0.05) { eaFu(eaSt(eaRy(p - vec3(-0.34, 0.0, 0.43), 0.998201, -0.059964), vec3(0.22, 0.52, 0.09)) + g1, 2.0); eaFu(eaSt(p - vec3(-0.1, 0.6, 0.02), vec3(0.37, 0.08, 0.26)) + g3, 15.0); }
  if (bg > 0.05) eaFu(eaSt(eaRxyz(p - vec3(0.0, 0.05, 0.47 + 0.1 * bg), vec3(0.06, -0.12, 0.12)), vec3(0.33, 0.46, 0.09)) + (1.0 - smoothstep(0.0, 0.3, bg)) * 0.4, 15.0);
  for (int i = 0; i < 4; i++) { float fi = float(i), y = mix(-0.42, 0.41, fi / 3.0), w = fi > 2.5 ? 0.135 : abs(fi - 1.0) < 0.5 ? 0.155 : 0.15, x = abs(fi - 1.0) < 0.5 ? 0.03 : fi > 2.5 ? -0.06 : 0.0, z = abs(fi - 1.0) < 0.5 ? 0.02 : fi > 2.5 ? -0.04 : 0.0;
    eaFu(eaSt(eaRy(p - vec3(0.47 + x + 0.2 * bg, y, 0.19 + z + 0.1 * bg), 0.975897, 0.21823), vec3(0.275 * kb, w * 1.1 * (1.0 + 0.2 * bg), 0.253 * kb)) + g1, 3.0 + fi);
    eaFu(eaSt(eaRy(p - vec3(0.7 + x + 0.27 * bg, y, -0.19 + z), 0.980067, -0.198669), vec3(0.165, w * 1.03, 0.242)) + g2, 3.0 + fi); }
  eaFu(eaSt(eaRxyz(p - vec3(0.12, -0.6, -0.1), vec3(0.2, 0.1, 0.45)), vec3(0.33, 0.2, 0.23)) + g2, 7.0);
  eaFu(eaSt(eaRxyz(p - vec3(0.86 + 0.1 * bg, -0.27, -0.3), vec3(0.0, 0.05, 0.3)), vec3(0.154, 0.308, 0.165)) + g2, 7.0);
  eaFu(eaSt(p - vec3(-0.72, 0.0, -0.02), vec3(0.286, 0.418, 0.33)) + g3, 8.0);
  for (int k = 0; k < 4; k++) { float an = (k == 3 ? 4.0 : float(k)) * 1.2566371 + 0.5, ck = 1.0 + 0.12 * bg, ca = cos(an), sa = sin(an); vec3 pc = p - vec3(-0.93, ca * 0.44 * ck, sa * 0.418 * ck); eaFu(eaSt(vec3(pc.x, sa * pc.y - ca * pc.z, ca * pc.y + sa * pc.z), vec3(0.154, 0.275 * ck, 0.121)) + g3, 9.0 + float(k)); }
  return eaFk.x; }
/* the floor's patterns (floor units: x, y before the squash). The six-pointed fissure pattern of Crystal Coronation (radius 1; its two triangles from
   d0 0.15 / 0.2 of the trace on, the spokes from the start), traced to tr: the distance to the nearest drawn line, the nearest tracing head */
vec2 eaHex(vec2 p, float tr, float sd){ p += (vec2(n2(p * 6.0 + sd), n2(p * 6.0 + sd + 17.3)) - 0.5) * 0.075 + (vec2(n2(p * 21.0 - sd), n2(p * 21.0 + 5.1)) - 0.5) * 0.02; float best = 9.0, hd = 9.0;
  for (int i = 0; i < 6; i++) { float fi = float(i), d0 = 0.15 + 0.05 * mod(fi, 2.0), uu = clamp((tr - d0) / (1.0 - d0), 0.0, 1.0), as = (fi + 0.5) * 1.0471976, us = clamp(tr, 0.0, 1.0);
    vec2 A = vec2(cos(fi * 1.0471976), sin(fi * 1.0471976)), B = vec2(cos((fi + 2.0) * 1.0471976), sin((fi + 2.0) * 1.0471976)), E = mix(A, B, uu), S0 = vec2(cos(as), sin(as)) * 0.12, S1 = mix(S0, vec2(cos(as), sin(as)) * 0.52, us);
    if (uu > 0.0) { best = min(best, lmSeg(p, A, E)); if (uu < 1.0) hd = min(hd, length(p - E)); }
    if (us > 0.0) { best = min(best, lmSeg(p, S0, S1)); if (us < 1.0) hd = min(hd, length(p - S1)); } }
  return vec2(best, hd); }
/* radial ground cracks round an impact (p in units of the reach): n jagged rays, each forking once, growing out to rch (0..1), and a cell network
   near the middle; the distance to the nearest crack (in units) and how far out along its ray (0..1) */
vec2 eaWeb(vec2 p, float sd, float n, float rch){ float r = length(p), a = atan(p.y, p.x), sec = 6.2831853 / n, i0 = floor(a / sec), best = 9.0, al = 0.0;
  for (int k = -1; k <= 1; k++) { float ii = mod(i0 + float(k), n), L = (0.55 + 0.45 * h1(vec2(ii + 3.1, sd))) * rch, ar = (ii + 0.5 + (h1(vec2(ii, sd)) - 0.5) * 0.6) * sec + 0.3 * (n2(vec2(r * 3.0 + ii * 7.0, sd)) - 0.5) + 0.08 * (n2(vec2(r * 14.0, ii * 3.0 + sd)) - 0.5);
    float da = a - ar; da -= 6.2831853 * floor(da / 6.2831853 + 0.5); float tp = clamp(r / max(L, 1e-3), 0.0, 1.0), d = abs(da) * r / mix(1.0, 0.25, tp * tp) + max(r - L, 0.0) * 3.0; if (d < best) { best = d; al = tp; }
    float r0 = 0.4 * L, sg = h1(vec2(ii, sd + 9.0)) < 0.5 ? -1.0 : 1.0, af = ar + sg * 0.55 * clamp((r - r0) / max(L, 1e-3), 0.0, 1.0) + 0.1 * (n2(vec2(r * 9.0, ii + sd * 2.0)) - 0.5), db = a - af; db -= 6.2831853 * floor(db / 6.2831853 + 0.5);
    float L2 = r0 + 0.38 * L, t2 = clamp((r - r0) / max(L2 - r0, 1e-3), 0.0, 1.0); if (r > r0) { float d2 = abs(db) * r / mix(1.0, 0.25, t2 * t2) + max(r - L2, 0.0) * 3.0; if (d2 < best) { best = d2; al = mix(0.4, 1.0, t2); } } }
  vec2 g = p * 6.0 + sd, gi = floor(g), gf = g - gi; float f1 = 9.0, f2 = 9.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 o = vec2(float(i), float(j)), q = o + vec2(h1(gi + o), h1(gi + o + 7.7)) * 0.8 + 0.1 - gf; float dd = dot(q, q); if (dd < f1) { f2 = f1; f1 = dd; } else if (dd < f2) f2 = dd; }
  float cw = (sqrt(f2) - sqrt(f1)) / 6.0 + smoothstep(0.1, 0.32, r / max(rch, 0.05)) * 0.2; if (cw < best) { best = cw; al = 0.0; }
  return vec2(best, al); }
/* (v415 EB) Earth's kit (kinds 80..87): a turn about a unit axis, a 3D hash, a seed's turning axis */
vec3 ebR(vec3 p, vec3 k, float c, float s){ return p * c + cross(k, p) * s + k * dot(k, p) * (1.0 - c); }
vec3 ebH(vec3 p){ p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6))); return fract(sin(p) * 43758.5453); }
vec3 ebAx(float sd){ return normalize(vec3(0.62 + 0.3 * sin(sd * 1.7), 0.42 + 0.3 * cos(sd * 2.3), 0.55 + 0.3 * sin(sd * 3.1 + 1.0))); }
/* (v415 EB) a rough convex rock (26 planes round a sphere, each pushed in by its seed) cast through the view along -z at the point s (rock units: it spans
   about 0.95): md 0 a boulder, 1 a slab (1.25 x 0.95 x 0.55), turned by ang about its seed's axis. Returns x 1 on a hit, y its thickness there, z the gap to the
   next face (small along an edge), w that edge's own random (0..1); P the point (its own space, turning with it), N the view normal (bevelled at the edges) */
vec4 ebCast(vec2 s, float md, float ang, float sd, out vec3 P, out vec3 N){
  vec3 k = ebAx(sd), S = md < 0.5 ? vec3(1.0) : vec3(1.25, 0.95, 0.55); float c = cos(ang), sn = sin(ang); s *= md < 0.5 ? 1.0 : 1.25;   /* (a slab: drawn smaller, to stay in its quad) */
  vec3 o = ebR(vec3(s, 3.0), k, c, -sn) / S, d = ebR(vec3(0.0, 0.0, -1.0), k, c, -sn) / S; float t1 = -1e4, t2 = -1e4, tO = 1e4, i1 = 0.0, i2 = 0.0; vec3 n1 = vec3(0.0, 0.0, 1.0), n2 = n1;
  for (int i = 0; i < 26; i++) { float fi = float(i), yy = 1.0 - (fi + 0.5) / 13.0, rr = sqrt(max(0.0, 1.0 - yy * yy)), th = fi * 2.39996 + sd; vec3 h = ebH(vec3(fi, sd, 3.7));
    vec3 n = normalize(vec3(cos(th) * rr, yy, sin(th) * rr) + (h - 0.5) * 0.42); float dn = dot(n, d), t = (0.8 + 0.13 * h.z - dot(n, o)) / (abs(dn) > 1e-4 ? dn : 1e-4);
    if (dn < -1e-4) { if (t > t1) { t2 = t1; n2 = n1; i2 = i1; t1 = t; n1 = n; i1 = fi; } else if (t > t2) { t2 = t; n2 = n; i2 = fi; } } else if (dn > 1e-4) tO = min(tO, t); }
  P = o + d * t1; float e = t1 - t2; vec3 n = normalize(mix(n1, n2, 0.5 * (1.0 - smoothstep(0.0, 0.05, e)))); N = ebR(normalize(n / S), k, c, sn);
  return vec4(step(t1, tO), tO - t1, e, fract(sin(min(i1, i2) * 91.3 + max(i1, i2) * 17.1 + sd) * 4375.85)); }
/* (v415 EB) the boulder's ember veins at its point P (e, eh: ebCast's z, w): x the vein, y the warm halo round it, z the groove (darkened stone beside it) */
float ebW3(vec3 x){ vec3 i = floor(x), f = fract(x); float d1 = 9.0, d2 = 9.0;
  for (int c = -1; c <= 1; c++) for (int b = -1; b <= 1; b++) for (int a = -1; a <= 1; a++) { vec3 g = vec3(float(a), float(b), float(c)), rv = g + ebH(i + g) * 0.8 + 0.1 - f; float dd = dot(rv, rv); if (dd < d1) { d2 = d1; d1 = dd; } else if (dd < d2) d2 = dd; }
  return sqrt(d2) - sqrt(d1); }   /* (v415 EB) 3D cells: about twice the distance to the nearest cell wall (a network of cracks) */
vec3 ebVein(vec3 P, float sd, float e, float eh){
  vec3 wp = P + (vec3(n3(P * 2.3 + sd), n3(P * 2.3 + 5.1), n3(P * 2.3 + 9.7)) - 0.5) * 0.3; float rg = 1.0 - ebW3(wp * 2.0 + sd * 0.37) * 2.2, dm = smoothstep(0.44, 0.6, n3(P * 1.5 + vec3(9.0, sd, 3.0)));
  float ev = step(eh, 0.22) * (1.0 - smoothstep(0.003, 0.012, e)), v = max(smoothstep(0.905, 0.965, rg) * dm, ev);
  return vec3(v, max(smoothstep(0.82, 0.96, rg) * dm, ev * 0.5), smoothstep(0.85, 0.93, rg)); }
/* (v415 EB) 2D cells: x about the distance to the nearest cell wall, y the cell's random, zw its centre */
vec4 ebCell(vec2 p){ vec2 i = floor(p), f = fract(p), c1 = vec2(0.0); float d1 = 9.0, d2 = 9.0, hv = 0.0;
  for (int b = -1; b <= 1; b++) for (int a = -1; a <= 1; a++) { vec2 g = vec2(float(a), float(b)), o = vec2(h1(i + g), h1(i + g + 17.3)) * 0.8 + 0.1, rv = g + o - f; float dd = dot(rv, rv);
    if (dd < d1) { d2 = d1; d1 = dd; c1 = i + g + o; hv = h1(i + g + 5.7); } else if (dd < d2) d2 = dd; }
  return vec4((sqrt(d2) - sqrt(d1)) * 0.5, hv, c1); }
/* (v415 EB) an irregular seven-cornered outline: 1 at its middle, 0 on its straight edges (negative outside) */
float ebPoly(vec2 w, float sd){ float rw = length(w), i0 = floor(atan(w.y, w.x) / 6.2831853 * 7.0); vec2 pA = (0.56 + 0.38 * h1(vec2(mod(i0, 7.0), sd))) * vec2(cos(i0 * 0.8975979), sin(i0 * 0.8975979)), pB = (0.56 + 0.38 * h1(vec2(mod(i0 + 1.0, 7.0), sd))) * vec2(cos(i0 * 0.8975979 + 0.8975979), sin(i0 * 0.8975979 + 0.8975979)), ab = pB - pA, dw = w / max(rw, 1e-4);
  return 1.0 - rw * (dw.x * ab.y - dw.y * ab.x) / (pA.x * ab.y - pA.y * ab.x); }
/* (v415 EB) a crater's height at the floor point p (uv of its disc): a bowl, a broken raised rim, rubble */
float ebCh(vec2 p, float sd){ float r = length(p), an = atan(p.y, p.x), R0 = 0.4 * (1.0 + 0.14 * (fbm(vec2(an * 1.3, sd)) - 0.5)), q = min(r / R0, 1.0);
  return -0.32 * (1.0 - q * q) + 0.15 * exp(-sq((r - R0) / (0.09 + 0.05 * n2(vec2(an * 3.0, sd))))) * (0.6 + 0.8 * n2(vec2(an * 4.0, sd + 2.0))) + 0.07 * (fbm(p * 6.0 + sd) - 0.5) * (1.0 - smoothstep(0.3, 0.95, r))
    + 0.05 * smoothstep(0.6, 0.75, n2(p * 11.0 + sd)) * smoothstep(R0, R0 + 0.1, r) * (1.0 - smoothstep(0.55, 0.9, r)); }
/* (v415 EB, Obsidian Drill) the drill at a model point p (x right, y toward the viewer, z up; its flights' radius 1, its tip at 4.42), turned by rot: negative
   inside. A faceted core, two starts of sloping flights (pitch 1.7) cut into wedges, each gap holding a joint of gold crystal set back */
vec4 ebDrP(vec3 p, float rot){ float z = p.z, rc = 0.54 * clamp(1.0 - (z - 2.3) / 2.12, 0.0, 1.0), ro = z < 2.3 ? 1.0 : rc + 0.46 * pow(clamp(1.0 - (z - 2.3) / 2.0, 0.0, 1.0), 1.15), r = length(p.xy);
  float ph = atan(p.y, p.x) - rot, w = z / 0.85 - ph / 3.14159265, sc = clamp((r - rc) / max(ro - rc, 0.01), 0.0, 1.0), cw = w + 0.12 * sc; cw -= floor(cw + 0.5);
  float al = 3.14159265 * (z / 0.85 - floor(w + 0.5)) / 1.2566371, jt = step(0.88, al - floor(al)) * step(-0.3, z);
  return vec4(r - rc * (0.94 + 0.06 * cos(ph * 14.0)), r - mix(ro, rc + 0.62 * (ro - rc), jt), (abs(cw) - mix(0.27, 0.12, sc)) * 0.85, min(sc, 0.999) + 2.0 * jt); }   /* (its parts: x core, y the flights' outer face, z their faces, w how far out (fract) + 2 in a joint) */
float ebDr(vec3 p, float rot){ vec4 q = ebDrP(p, rot); return min(q.x, max(q.y, q.z)); }
/* (v415 TI, Titan: kinds 88..91) floor fractures in a unit disc: radial trunks that wander, thin and end at their own reach, a net of side cracks near them. x the trunks' line, y the side cracks', z the arc distance to the nearest trunk */
vec3 ttnCr(vec2 u, float sd, float wk){ float r = length(u), an = atan(u.y, u.x), nr = 11.0 + floor(fract(sd * 0.37) * 4.0);
  float s = an / 6.2831853 * nr + (n2(vec2(r * 2.7, sd * 1.7)) - 0.5) * 1.7 + (n2(u * 4.5 + sd + 4.0) - 0.5) * 0.7 + (n2(u * 12.0 + sd + 9.0) - 0.5) * 0.3 + sd, id = floor(s + 0.5), d = abs(s - id) * 6.2831853 / nr * max(r, 0.04);
  float reach = 0.55 + 0.45 * h1(vec2(id, sd)), w = max(wk * 0.016 * (1.25 - 0.7 * r) * (1.0 - smoothstep(reach - 0.18, reach, r)), 1e-4), tr = exp(-d * d / (w * w)) * smoothstep(0.02, 0.07, r);
  float nn = n2(u * 6.5 + sd * 3.0), sc = exp(-sq((nn - 0.5) / (0.03 * wk))) * exp(-d * 5.0) * step(0.36, n2(u * 2.2 + sd)) * smoothstep(0.1, 0.25, r) * (1.0 - smoothstep(reach - 0.1, reach + 0.05, r));
  return vec3(tr, sc, d); }
/* (v415 TI) the summoning sigil's lines (three rings, a hexagon, spokes, a triangle, a band of 18 runes): the least distance / width to any */
float ttnSig(vec2 u, float sd){ float r = length(u), an = atan(u.y, u.x), m = 1e3;
  m = min(m, abs(r - 0.93) / 0.012); m = min(m, abs(r - 0.8) / 0.008); m = min(m, abs(r - 0.42) / 0.007);
  if (r < 0.81) m = min(m, abs(r * cos(mod(an, 1.0471976) - 0.5235988) - 0.69282) / 0.007);
  if (r > 0.42 && r < 0.8) m = min(m, abs(r * sin(mod(an, 1.0471976) - 0.5235988)) / 0.006);
  if (r < 0.3) m = min(m, abs(r * cos(mod(an + 1.5708, 2.0943951) - 1.0471976) - 0.14) / 0.006);
  if (abs(r - 0.865) < 0.04) { float ca = an / 0.34906585, c = floor(ca), h = h1(vec2(c, sd)), ly = (ca - c - 0.5) * 0.34906585 * r, lx = r - 0.865, cut = step(0.026, abs(lx)) * 1e3;
    m = min(m, abs(ly) / 0.005 + cut); if (h > 0.45) m = min(m, abs(lx * 0.8 - ly) / 0.005 + cut); if (fract(h * 7.3) > 0.55) m = min(m, abs(lx - 0.016) / 0.005 + step(0.014, abs(ly)) * 1e3); }
  return m; }
/* (v417 GH, Fault Line: kinds 97, 98) its crack along one stretch of its path (a quad: uv.x -1 .. 1 along, uv.y across, 0.3 tiles each side): v_q.x the arc length at the stretch's
   start (tiles) + 100 x the fissure's seed, v_q.y its length (negative: the racing head is at its far end, where the crack tapers to nothing). x the signed offset from its jagged
   centre line, y the distance to the nearest side crack beyond its half width, z its half width, w the arc length (all in tiles; continuous from one stretch to the next) */
vec4 ghCr(vec2 u, vec3 q){ float sd = floor(q.x / 100.0), s0 = q.x - sd * 100.0, ln = abs(q.y), al = u.x * 0.5 + 0.5, s = s0 + al * ln, y = u.y * 0.3;
  float c = 0.06 * (n2(vec2(s * 2.1, sd)) - 0.5) + 0.03 * (n2(vec2(s * 6.3, sd + 3.0)) - 0.5) + 0.012 * (n2(vec2(s * 19.0, sd + 5.0)) - 0.5);
  float hw = (0.04 + 0.03 * n2(vec2(s * 3.7, sd + 9.0))) * smoothstep(0.0, 0.3, s); if (q.y < 0.0) hw *= smoothstep(0.0, 0.45, (1.0 - al) * ln);
  float db = 1.0; for (int k = 0; k < 2; k++) { float bi = floor(s * 2.4) - float(k), bs = (bi + 0.15 + 0.7 * h1(vec2(bi, sd))) / 2.4, bg = h1(vec2(bi, sd + 1.3)) < 0.5 ? -1.0 : 1.0, bl = 0.08 + 0.17 * h1(vec2(bi, sd + 2.1)), ba = 0.55 + 0.6 * h1(vec2(bi, sd + 3.7));
    if (h1(vec2(bi, sd + 4.4)) < 0.3 || bs < 0.25 || (q.y < 0.0 && bs > s0 + ln - 0.08)) continue;
    vec2 p = vec2(s - bs, (y - c) * bg), dr = vec2(cos(ba), sin(ba)); float tt = clamp(dot(p, dr), 0.0, bl); db = min(db, length(p - dr * tt) - 0.55 * hw * (1.0 - tt / bl)); }
  return vec4(y - c, db, hw, s); }
/* (v417 MH, Mercury's Hammer: kinds 115, 116) the stone broken by a ground impact (uv a unit disc on the floor, sd its seed): cells of a polar net (radial and
   ring cracks). x how near a crack (1 on it), y the cell's own hash (its heave), z the cell's middle radius */
vec3 mhCrk(vec2 u, float sd){ float r = length(u), an = atan(u.y, u.x); vec2 cp = vec2((an / 6.2831853 + 0.5) * 10.0, sqrt(r) * 4.2), ci = floor(cp), cf = cp - ci, bc = vec2(0.0); float d1 = 9.0, d2 = 9.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)), cc = ci + g; cc.x = mod(cc.x, 10.0); vec2 dd = g + vec2(h1(cc + sd), h1(cc + sd + 7.3)) * 0.76 + 0.12 - cf; float d = dot(dd, dd); if (d < d1) { d2 = d1; d1 = d; bc = cc; } else if (d < d2) d2 = d; }
  float e = sqrt(d2) - sqrt(d1), w = 0.05 + 0.06 * (1.0 - min(r, 1.0)); return vec3(1.0 - smoothstep(w * 0.35, w, e), h1(bc + sd + 3.1), sq((bc.y + 0.5) / 4.2)); }
/*<W>*/vec4 wbl(vec2 u, float q0, float th0){ float md = floor(q0 / 10.0), span = max(0.05, q0 - md * 10.0), rr = length(u), an = atan(u.y, u.x), v = 0.0, tk = th0, m = 1.0;   /* (v370, wind) a blade of wind: an arc of radius 0.8 in its quad (mode 0 a trail, its head at angle 0 and its tail round toward -v; 1 a crescent tapering both ways; 2 a whole ring): x across (0 its sharp outer edge .. 1 its inner), y along (0 the head .. 1 the tail), z inside, w arc length */
  if (md < 0.5) { float s = mod(-an + 0.03, 6.2831853) - 0.03; v = s / span; tk = th0 * (1.0 - 0.78 * clamp(v, 0.0, 1.0)) * smoothstep(-0.03 / span, 0.05, v); m = step(v, 1.0); }
  else if (md < 1.5) { v = an / (span * 0.5); tk = th0 * pow(clamp(1.0 - v * v, 0.0, 1.0), 0.6); v = abs(v); m = step(v, 1.0); }
  return vec4((0.8 - rr) / max(tk, 0.004), v, m, an * rr); }
vec2 wfun(float h, float br, float t){ return vec2(sin(h * 4.0 - t * 1.7) * 0.05 * (0.3 + h) + sin(t * 0.9) * 0.03 * h, mix(br, 0.92, pow(h, 1.25)) * (0.94 + 0.06 * sin(h * 9.0 - t * 3.0))); }   /* (v370, wind) a funnel's centre and half-width at height h (0 its foot .. 1 its top) */
/*</W>*/void main(){ vec2 u = v_uv; float r = length(u), m = 0.0, edge = 1.0 - smoothstep(0.85, 1.0, r); vec3 col = v_c.rgb; float t = u_t + v_q.y * 7.3, pk = u_pet.z > 0.0 ? mix(0.12, 1.0, smoothstep(0.4, 1.4, length((v_px - u_pet.xy) * vec2(1.0, 1.1)) / u_pet.z)) : 1.0;   /* (the rider's face stays clear: light, body and smoke) */
  pk *= v_k > 11.5 ? 1.0 : (v_k > 1.5 && v_k < 2.5) || (v_k > 5.5 && v_k < 6.5) || v_k > 10.5 ? 1.0 - smoothstep(0.8, 1.0, abs(u.y)) : (v_k > 3.5 && v_k < 4.5) ? (1.0 - smoothstep(0.8, 1.0, abs(u.x))) * (1.0 - smoothstep(0.86, 1.0, u.y)) : (v_k > 0.5 && v_k < 1.5) || (v_k > 7.5 && v_k < 8.5) ? 1.0 - smoothstep(0.92, 1.0, r) : 1.0 - smoothstep(0.72, 1.0, r);   /* (every picture fades to nothing well inside its own quad: no straight cut where noise or a halo reaches the quad's edge) */
  /*<JA-FX kinds 1120..1131 (v495 JA: 20g8 / 20g8b, Jormungandr the World Serpent). Water: flowing, turbulent, foamy, pressurised; never frost or
     lightning. A standalone block before the chain (always returns); 1124 and 1131 laid over (solid), the rest added light; every edge feathered.
     v_q per kind as 20g8's FXP packs it: 1120 a ribbon (Q.lstrip: uv.x its length in units, uv.y across; v_q.x speed + 100 x style, v_q.y the share
     along), 1121 a pressure beam (uv.x -1 the mouth .. 1 its end; power, seed, length / width), 1122 a floor vortex (strength + 10 x layers, turn,
     collapse), 1123 a standing cylinder of water (uv.y -1 its top .. 1 its front foot; floor(q0) the foot ellipse's share x 999 + its risen 0..1, turn,
     pressure + 10 x layers), 1124 / 1125 the drowned floor's body / light (the dry middle, depth, seed: < 0 draining), 1126 the underwater light
     over the screen (its surface's height, shafts, spectral shapes), 1127 a splash crown (age, seed), 1128 a pressure ring (front, seed, strength),
     1129 droplets / bubbles (age, seed, mode + 10 x density), 1130 the Aquarius seal (drawn, turn, strength), 1131 a vortex's dark body>*/
  if (v_k > 1119.5 && v_k < 1131.5) { float tt = u_t, an = atan(u.y, u.x); vec3 L = vec3(0.0), WB = vec3(0.86, 0.97, 1.0), CY = vec3(0.32, 0.84, 1.0), SA = vec3(0.1, 0.4, 0.95), DP = vec3(0.02, 0.09, 0.26);
    if (v_k > 1123.5 && v_k < 1124.5) { float er = v_q.x + 0.04 * sin(an * 7.0 + tt * 1.5) + 0.03 * n2(u * 6.0 + tt * 0.5), wet = smoothstep(er - 0.02, er + 0.05, r) * (1.0 - smoothstep(0.86, 1.0, r)), w = n2(u * 5.0 + vec2(tt * 0.2, -tt * 0.15)) * 0.6 + n2(u * 11.0 - tt * 0.3) * 0.4;
      vec3 C = mix(vec3(0.03, 0.13, 0.3), vec3(0.07, 0.3, 0.52), w); float A = wet * (0.18 + 0.32 * v_q.y) * (0.85 + 0.15 * w) * v_c.a; gl_FragColor = vec4(C * A, A); return; }
    if (v_k > 1130.5) { float A = (1.0 - smoothstep(0.5, 1.0, r)) * 0.5 * clamp(v_q.x, 0.0, 1.0) * (0.75 + 0.25 * n2(vec2(an * 2.0 + tt * v_q.y, r * 4.0))) * v_c.a; vec3 C = mix(DP, SA * 0.55, r); gl_FragColor = vec4(C * A, A); return; }
    if (v_k < 1120.5) { float sty = floor(v_q.x / 100.0 + 0.001), sp = v_q.x - sty * 100.0, x = u.x, al = v_q.y, wk = step(1.5, sty), f = n2(vec2(x * 0.8 - tt * sp * 1.2, u.y * 1.2 + tt * 0.3)), ys = u.y + (f - 0.5) * mix(0.22, 0.1, wk), ay = abs(ys);
      float body = exp(-ys * ys / (sty < 0.5 ? 0.3 : wk > 0.5 ? 0.55 : 0.14)), core = exp(-ys * ys / 0.06) * (1.0 - 0.7 * wk), st = smoothstep(0.45, 0.85, n2(vec2(x * 1.4 - tt * sp * 2.0, ys * 2.2)));
      float foam = smoothstep(0.58, 0.85, n2(vec2(x * 2.2 - tt * sp * 2.0, ys * 4.0))) * smoothstep(0.4, 0.8, ay) * (1.0 - smoothstep(0.82, 1.0, ay)) * (0.6 + 0.6 * wk);
      vec2 bc = vec2(x * 2.0 - tt * sp * 1.8, ys * 2.6); float bd = length(fract(bc) - 0.5), bb = step(0.86, h1(floor(bc))) * exp(-sq((bd - 0.17) / 0.045)), hl = exp(-sq((ys + 0.35) / 0.16)) * (0.5 + 0.5 * sin(x * 1.3 - tt * sp * 2.0)) * (1.0 - wk);
      float ends = smoothstep(0.0, 0.12, al) * (1.0 - smoothstep(0.82, 1.0, al)) * (1.0 - smoothstep(0.7, 1.0, ay));
      L = (mix(SA, col, 0.6) * body * (0.4 + 0.35 * st) * (1.0 - 0.35 * wk) + WB * core * (0.22 + 0.35 * st) + WB * foam * 0.55 + WB * bb * 0.5 + WB * hl * 0.25) * ends * pk; }
    else if (v_k < 1121.5) {   // (v498 JA) a fully feathered beam: the quad carries margins (1.2 w behind the mouth, 1.6 w past the end, 1.6 w each
      // side; FXP.beam), s = 0 at the mouth .. S at the end, in beam half-widths. Soft tapered sides, a round glow at the mouth, a soft
      // fading end with a round splash of light, and every term reaches 0 before the quad's edge (no rectangular cut anywhere)
      float pw = v_q.x, S = max(v_q.z, 1.0), xu = u.x * 0.5 + 0.5, s = xu * (S + 2.8) - 1.2, yq = u.y * 1.6, sn = clamp(s / S, 0.0, 1.0);
      float wob = sin(s * 0.8 - tt * 14.0 + v_q.y) * 0.1 * (0.3 + 0.7 * sn), wd = mix(0.5, 1.0, sqrt(sn)), y = (yq + wob) / wd, ay = abs(y);
      float core = exp(-y * y / (0.05 * (0.6 + 0.4 * pw))), dense = exp(-y * y / 0.22), sp2 = 0.5 + 0.5 * sin(s * 1.1 + tt * 17.0 - y * 5.0), spiral = exp(-sq((ay - 0.42 - 0.08 * sin(s * 1.25 - tt * 16.0)) / 0.12)) * (0.5 + 0.5 * sin(s * 1.5 - tt * 22.0 + y * 4.0));
      float turb = n2(vec2(s * 2.0 - tt * 30.0, y * 3.0 + v_q.y)), edg = exp(-sq((ay - 0.68) / 0.16)) * smoothstep(0.45, 0.8, turb);
      vec2 dc = vec2(s * 3.0 - tt * 38.0, y * 4.0), df = fract(dc) - 0.5; float dr = step(0.86, h1(floor(dc) + v_q.y)) * exp(-dot(df, df) / 0.012) * (1.0 - core) * exp(-ay * ay / 0.7);
      float body = smoothstep(-0.4, 1.0, s) * (1.0 - smoothstep(S - 1.6, S + 0.4, s)) * (1.0 - smoothstep(0.7, 1.3, ay));
      float d0 = s * s + yq * yq, mth = exp(-d0 / 0.35) * 0.7 + exp(-d0 / 0.08) * 0.5, ds = s - S, d1 = ds * ds * 0.8 + yq * yq, imp = exp(-d1 / 0.6) * 0.5 + exp(-d1 / 0.15) * 0.3;
      float win = smoothstep(-1.2, -0.4, s) * (1.0 - smoothstep(S + 0.9, S + 1.6, s)) * (1.0 - smoothstep(0.75, 1.0, abs(u.y)));
      L = ((WB * core * 0.8 + mix(SA, CY, 0.6) * dense * (0.45 + 0.3 * sp2) + CY * spiral * 0.55 + CY * edg * 0.5 + WB * dr * 0.8) * body + mix(CY, WB, 0.6) * mth + mix(CY, WB, 0.45) * imp) * win * pw * pk; }
    else if (v_k < 1122.5) { float lay = floor(v_q.x / 10.0 + 0.001), k = v_q.x - lay * 10.0, sd = v_q.y < 0.0 ? -1.0 : 1.0, spd = abs(v_q.y), rr = r / max(0.05, 1.0 - 0.5 * v_q.z), lr = log(max(rr, 0.03));
      float arms = pow(0.5 + 0.5 * sin(3.0 * (an * sd - tt * spd) + 6.0 * lr + 1.5 * n2(u * 3.0 + tt * 0.3)), 3.0), arms2 = lay > 1.5 ? pow(0.5 + 0.5 * sin(4.0 * (-an * sd - tt * spd * 1.3) + 5.0 * lr + 2.0), 4.0) * 0.6 : 0.0;
      float rim = exp(-sq((rr - 0.88) / 0.06)) * (0.6 + 0.6 * n2(vec2(an * 8.0 - tt * spd * sd * 1.5, tt))), inw = exp(-sq((fract(rr * 4.0 + tt * 1.1) - 0.5) / 0.1)) * arms * 0.5, thr = exp(-rr * rr / 0.03) * (0.5 + 0.5 * n2(u * 9.0 + tt * 3.0));
      float cau = lay > 2.5 ? caus(u * 2.6 + vec2(tt * 0.05), tt * 0.7) * (1.0 - smoothstep(0.6, 0.95, rr)) * 0.35 : 0.0;
      L = (mix(SA, CY, arms) * arms * 0.42 + CY * arms2 * 0.8 + WB * rim * 0.6 + WB * inw * 0.3 + CY * thr * 0.35 + CY * cau) * k * (1.0 - smoothstep(0.9, 1.0, rr)); }
    else if (v_k < 1123.5) { float E = floor(v_q.x) / 999.0, ris = clamp(fract(v_q.x), 0.0, 1.0), lay = floor(v_q.z / 10.0 + 0.001), pr = v_q.z - lay * 10.0, x = u.x, ax = abs(x), sxx = sqrt(max(0.0, 1.0 - x * x));
      float yc = 1.0 - E, hw = (2.0 - 2.0 * E) * ris, yfF = yc + E * sxx, yfB = yc - E * sxx, ylF = yfF - hw + 0.025 * sin(x * 14.0 + tt * 3.0), ylB = yfB - hw + 0.025 * sin(x * 11.0 - tt * 2.5);
      float fr = smoothstep(ylF - 0.015, ylF + 0.015, u.y) * (1.0 - smoothstep(yfF - 0.02, yfF + 0.01, u.y)), bk = smoothstep(ylB - 0.015, ylB + 0.015, u.y) * (1.0 - smoothstep(yfB - 0.02, yfB + 0.01, u.y));
      float th = asin(clamp(x, -1.0, 1.0)), vF = (u.y - ylF) / max(hw, 0.01), fres = pow(ax, 3.0), s1 = exp(-sq((fract(th * 1.2 + vF * 0.8 - tt * 0.25 * v_q.y) - 0.5) / 0.08)), s2 = lay > 1.5 ? exp(-sq((fract(-th * 1.6 + vF * 1.1 - tt * 0.35 * v_q.y) - 0.5) / 0.06)) * 0.6 : 0.0;
      float rip = 0.5 + 0.5 * sin(vF * 20.0 - tt * 3.0 + th * 3.0 + n2(vec2(th * 4.0, vF * 3.0 - tt)) * 4.0); vec2 bc = vec2(x * 8.0, vF * 6.0 + tt * 1.2); float bd = length(fract(bc) - 0.5), bub = step(0.85, h1(floor(bc))) * exp(-sq((bd - 0.15) / 0.04));
      float lipF = exp(-sq((u.y - ylF) / 0.03)) * 0.5, lipB = exp(-sq((u.y - ylB) / 0.03)) * 0.3;
      L = ((SA * 0.2 + CY * fres * 0.42) * fr * (0.6 + 0.4 * rip) + SA * bk * 0.16 + CY * (s1 + s2) * fr * 0.35 + WB * (lipF + lipB) * 0.9 * step(0.003, ris) + WB * bub * fr * 0.4 + WB * pr * fres * fr * 0.35) * (1.0 - smoothstep(0.95, 1.0, ax)) * pk; }
    else if (v_k < 1125.5) { float er = v_q.x + 0.04 * sin(an * 7.0 + tt * 1.5) + 0.03 * n2(u * 6.0 + tt * 0.5), wet = smoothstep(er - 0.02, er + 0.05, r) * (1.0 - smoothstep(0.86, 1.0, r)), drn = step(v_q.z, 0.0);
      float c1 = caus(u * 7.0 + vec2(abs(v_q.z), tt * 0.05), tt * 0.6), fro = exp(-sq((r - er) / 0.025)) * (0.6 + 0.6 * n2(vec2(an * 20.0, tt * 2.0))) * step(0.01, v_q.x), flw = exp(-sq((fract(r * 5.0 + tt * mix(0.6, -0.6, drn)) - 0.5) / 0.08)) * 0.15, gl = pow(n2(u * 40.0 + tt * 0.8), 18.0) * 3.0;
      L = (CY * c1 * 0.2 * v_q.y + CY * fro * 0.4 + SA * flw * 0.5 * v_q.y + WB * gl * 0.12 * v_q.y) * wet; }   // v496 JA: restrained caustics
    else if (v_k < 1126.5) { float lv = v_q.x, ys = 1.0 - 2.2 * lv + 0.025 * sin(u.x * 6.0 + tt * 1.4) + 0.01 * sin(u.x * 13.0 - tt * 2.1), und = smoothstep(ys - 0.03, ys + 0.05, u.y), lin = (exp(-sq((u.y - ys) / 0.035)) * 0.6 + exp(-sq((u.y - ys + 0.03) / 0.012)) * 0.4 * smoothstep(0.4, 0.8, n2(vec2(u.x * 5.0 + tt * 0.6, tt * 0.3)))) * step(-1.05, ys) * 0.6;
      float sh = pow(0.5 + 0.5 * sin((u.x + u.y * 0.35) * 7.0 + tt * 0.3 + sin(u.x * 3.0 + tt * 0.2) * 1.5), 6.0) * (1.0 - smoothstep(-1.0, 1.0, u.y) * 0.7) * v_q.y, ov = smoothstep(0.9, 1.08, lv);
      float surf = exp(-sq((u.y + 1.0) / 0.22)) * (0.4 + 0.8 * caus(vec2(u.x * 3.0, u.y * 6.0) + vec2(tt * 0.1, 0.0), tt * 0.5)) * ov; vec2 bc = vec2(u.x * 9.0, u.y * 6.0 + tt * 0.9); float bd = length(fract(bc) - 0.5), bub = step(0.93, h1(floor(bc))) * exp(-sq((bd - 0.12) / 0.03)), sil = 0.0;
      if (v_q.z > 0.01) { for (int i = 0; i < 2; i++) { float fi = float(i), px = fract(tt * 0.015 * (1.0 + fi) + fi * 0.43) * 3.0 - 1.5, py = -0.55 + fi * 0.35 + 0.05 * sin(tt * 0.3 + fi), e = length(vec2((u.x - px) / 0.32, (u.y - py + 0.04 * sin((u.x - px) * 9.0 + tt)) / 0.06)); sil += exp(-sq((e - 1.0) / 0.15)) * 0.3; } sil *= v_q.z; }
      L = (SA * sh * 0.16 + CY * bub * 0.22 + SA * sil) * und + CY * lin * 0.35 + CY * surf * 0.2; }   // v496 JA: sapphire, restrained (no white wash)
    else if (v_k < 1127.5) { float ag = clamp(v_q.x, 0.0, 1.0), yb = u.y * 0.5 + 0.5, ax = abs(u.x), top = max(0.14, 1.0 - sin(3.1416 * min(1.0, ag * 1.4)) * (0.75 + 0.25 * n2(vec2(u.x * 6.0, v_q.y)))) /* v498 JA: the lip never reaches the quad's top */ + 0.42 * ax * ax /* v498 JA: a domed crown, never a flat top */, prof = 1.0 - smoothstep(0.35, 0.95, ax);
      float sheet = smoothstep(top - 0.05, top + 0.12, yb) * prof * (0.5 + 0.5 * ax), lp = exp(-sq((yb - top) / 0.05)) * prof * 0.8; vec2 dc = vec2(u.x * 5.0, (yb - top) * 6.0 + ag * 4.0), df = fract(dc) - 0.5;
      float drp = step(0.8, h1(floor(dc) + v_q.y)) * exp(-dot(df, df) / 0.02) * step(yb, top) * (1.0 - smoothstep(0.0, 0.5, top - yb));
      L = (mix(SA, CY, 0.7) * sheet * 0.45 + WB * lp * 0.85 + WB * drp * 0.8) * (1.0 - smoothstep(0.6, 1.0, ag)) * (1.0 - smoothstep(0.62, 1.0, yb)) * (1.0 - smoothstep(0.8, 1.0, ax)) * pk; }   // v498 JA: a soft foot, soft sides
    else if (v_k < 1128.5) { float fr = v_q.x, band = exp(-sq((r - fr) / 0.035)), e1 = exp(-sq((r - fr * 0.82) / 0.025)) * 0.5, e2 = exp(-sq((r - fr * 0.66) / 0.02)) * 0.25, wob = n2(vec2(an * 10.0, tt * 3.0 + v_q.y)), shim = step(r, fr) * exp((r - fr) / 0.12) * 0.25 * (0.5 + 0.5 * sin(r * 60.0 - tt * 10.0));
      L = (WB * band * (0.7 + 0.5 * wob) + CY * e1 + SA * e2 + CY * shim) * v_q.z * (1.0 - smoothstep(0.8, 1.0, r)) * (1.0 - smoothstep(0.82, 1.0, fr) * 0.6); }   // v498 JA: the ring fades out before the disc's edge
    else if (v_k < 1129.5) { float ag = clamp(v_q.x, 0.0, 1.0), md = mod(v_q.z, 10.0), dn = floor(v_q.z / 10.0 + 0.001) / 9.0, s = 0.0;
      for (int i = 0; i < 3; i++) { float fi = float(i); vec2 p = md < 0.5 ? u * (5.0 + fi * 4.0) / (0.2 + 0.8 * ag) + v_q.y * (fi + 1.0) : md < 1.5 ? u * (5.0 + fi * 3.0) + vec2(v_q.y * (fi + 1.0), tt * (0.6 + 0.3 * fi)) : u * (6.0 + fi * 4.0) + vec2(v_q.y + sin(tt * 0.3 + fi) * 0.5, tt * 0.12);
        vec2 gi = floor(p), gf = fract(p) - 0.5 - (vec2(h1(gi + 2.0), h1(gi + 5.0)) - 0.5) * 0.5; float on = step(1.0 - dn * 0.5, h1(gi + fi * 13.0)), d2 = dot(gf, gf);
        s += on * (md > 0.5 && md < 1.5 ? exp(-sq((sqrt(d2) - 0.1) / 0.025)) : exp(-d2 / 0.006) * (0.6 + 0.4 * sin(tt * 5.0 + h1(gi) * 30.0))); }
      L = WB * s * (md < 0.5 ? 1.0 - ag * ag : 1.0) * (1.0 - smoothstep(0.65, 1.0, r)) * pk; }
    else { float a2 = an - v_q.y, aw = fract(a2 / 6.2831853), drw = smoothstep(aw - 0.03, aw, v_q.x * 1.03), rg = exp(-sq((r - 0.93) / 0.012)) + 0.6 * exp(-sq((r - 0.82) / 0.01)) + 0.4 * exp(-sq((r - 0.42) / 0.01));
      float tk = step(0.82, r) * step(r, 0.93) * smoothstep(0.35, 0.5, abs(fract(aw * 24.0) - 0.5)) * 0.35, fl = exp(-sq((fract(aw * 12.0 - tt * 0.3) - 0.5) / 0.04)) * exp(-sq((r - 0.875) / 0.03)), wv = 0.0, stp = 0.0;
      for (int i = 0; i < 2; i++) { float y0 = -0.12 + 0.24 * float(i); wv += exp(-sq((u.y - y0 - 0.07 * sin(u.x * 14.0 - tt * 2.0)) / 0.02)) * (1.0 - smoothstep(0.26, 0.32, abs(u.x))); }
      for (int i = 0; i < 8; i++) { float a3 = float(i) * 0.785398 + v_q.y * 0.5; vec2 q3 = u - 0.64 * vec2(cos(a3), sin(a3)); stp += exp(-dot(q3, q3) / 0.0015); }
      L = (CY * (rg + tk) + WB * fl * 0.8 + WB * wv * 0.9 * smoothstep(0.3, 0.8, v_q.x) + WB * stp * 0.8) * drw * v_q.z * (1.0 - smoothstep(0.95, 1.0, r)); }
    L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }   /*</JA-FX v495 JA>*/
  /*<WS-FX kinds 1150..1162 (v496 WS: 20g8c JORM_WATER, Drowned World's water: a round liquid sphere, currents, the release). A standalone block before the
     chain (always returns), separate ifs inside; every edge feathered; output premultiplied. JORM_WATER writes these quads itself (never through Q.quad):
     their rgb carry numbers, not a colour. v_q.x is its water clock everywhere. 1150 the sphere (solid; uv x 1.32 = the unit sphere; rgb pressure,
     turbulence, lumps; q.y its radius px; q.z floor(rupture x 99) + compress, +1000 low), 1152 a current / stream / floor current (solid strip: uv.x its
     length in widths, uv.y across x 1.38; rgb facing, foam, above-surface; q.y share along; q.z style (0 orbit, 1 stream, 2 floor, 3 breaking) + 10 x half
     width px), 1153 floor foam (q.z 1 a stream's foot, 2 a patch), 1154 a droplet (r 1 a foam fleck), 1155 a droplet field (q.y seed, q.z 10 x density),
     1156 the shell of water (r its age, q.z radius px), 1157 a flung sheet (q.x age, q.y seed), 1158 a floor wave (r height / radius, g half height, b
     offset; q.y half width; q.z seed), 1159 the pool (r caustics, g foam), 1160 pressure ripples (light), 1161 the column (r age, q.y aspect), 1162 the
     sphere's shadow pool (q.y pressure)>*/
  if (v_k > 1149.5 && v_k < 1169.5) { float tw = v_q.x; vec3 DPw = vec3(0.006, 0.03, 0.11), SAw = vec3(0.035, 0.17, 0.56), OCw = vec3(0.06, 0.33, 0.8), CYw = vec3(0.34, 0.84, 1.0), WBw = vec3(0.87, 0.97, 1.0);
    if (v_k < 1150.5) { vec2 p = u * 1.32; float rr = length(p), prs = v_c.r, tb = v_c.g, lump = v_c.b, rpx = max(v_q.y, 3.0), zq = v_q.z, lw = step(999.5, zq); zq -= lw * 1000.0; float rup = floor(zq + 0.0005) / 100.0, cmp = fract(zq + 0.0005);
      vec2 cs = rr > 1e-4 ? p / rr : vec2(1.0, 0.0); float an = atan(p.y, p.x);
      float wob = (0.01 + 0.018 * tb + 0.01 * cmp) * (sin(an * 3.0 + tw * 1.7) + 0.6 * sin(an * 5.0 - tw * 2.3)) + lump * 0.085 * (0.6 * sin(an * 2.0 + tw * 0.9) + 0.4 * sin(an * 3.0 - tw * 1.3)) + rup * 0.3 * (n2(cs * 2.5 + tw * 0.5) - 0.3);
      float re = 1.0 + wob, aa = 1.4 * 1.32 / rpx, q = rr / re, inside = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, q), sp = 0.0;
      if (q > 0.97 && q < 1.3) { float dq = q - 1.0; sp = smoothstep(0.62, 0.9, n2(cs * 7.0 + vec2(tw * 1.3, -tw) + dq * 9.0) * (0.6 + 0.4 * n2(cs * 19.0 - tw * 2.0))) * exp(-max(dq, 0.0) / (0.04 + 0.08 * tb + 0.06 * cmp + 0.1 * rup)) * (0.2 + 0.5 * tb + 0.4 * cmp + 0.7 * rup); }   /* (spray torn off the limb) */
      vec3 PM = vec3(0.0); float PA = 0.0;
      if (inside > 0.001) { float qq = min(q, 0.999), zc = sqrt(1.0 - qq * qq); vec3 n = vec3(cs.x * qq, -cs.y * qq, zc), wn = vec3(n.x, 0.835 * n.z - 0.55 * n.y, 0.835 * n.y + 0.55 * n.z);
        float spd = 0.55 + 0.5 * prs + 0.8 * cmp, ph = tw * spd * (0.55 + 0.55 * (1.0 - wn.z * wn.z)), c1 = cos(ph), s1 = sin(ph); vec3 pr = vec3(c1 * wn.x - s1 * wn.y, s1 * wn.x + c1 * wn.y, wn.z);   /* (currents banding round it, faster at the equator) */
        float ph2 = -tw * spd * 0.8, c2 = cos(ph2), s2 = sin(ph2); vec3 pt = vec3(wn.x, 0.64 * wn.y - 0.77 * wn.z, 0.77 * wn.y + 0.64 * wn.z); pt = vec3(c2 * pt.x - s2 * pt.y, s2 * pt.x + c2 * pt.y, pt.z);   /* (a second current, tilted) */
        float w1 = n3(pr * 2.1 + vec3(0.0, 0.0, tw * 0.22)), f = n3(pr * 3.3 + w1 * 1.7 + 11.0) * 0.62 + n3(pt * 4.1 - w1 + 3.0) * 0.38, g = n3(pr * 10.0 + vec3(tw * 0.9, -tw * 0.6, w1 * 2.5));
        float bd1 = 0.5 + 0.5 * sin((pr.z + (f - 0.5) * 0.55) * (11.0 + 5.0 * cmp) + tw * 0.4), bd2 = 0.5 + 0.5 * sin((pt.z + (f - 0.5) * 0.5) * 9.0 - tw * 0.5), tk = 0.3 + 0.3 * tb + 0.18 * cmp;
        vec3 np = normalize(n + vec3((f - 0.5) * tk + (g - 0.5) * tk * 0.45, (w1 - 0.5) * tk + (bd1 - 0.5) * 0.12 * tk, 0.0)), rd = refract(vec3(0.0, 0.0, -1.0), np, 0.75), ins = vec3(0.0); float dk = 0.0;
        for (int i = 0; i < 3; i++) { if (lw > 0.5 && i == 2) break; float fi = float(i); vec3 s3 = n + rd * zc * (0.45 + 0.55 * fi); float pl = length(s3); vec3 sw = vec3(s3.x, 0.835 * s3.z - 0.55 * s3.y, 0.835 * s3.y + 0.55 * s3.z);   /* (the refracted ray through the vortex inside) */
          float va = tw * (0.35 + 0.9 * (1.0 - pl)) * (0.6 + prs), cv = cos(va), sv = sin(va); sw = vec3(cv * sw.x - sv * sw.y, sv * sw.x + cv * sw.y, sw.z);
          float d = n3(sw * 1.9 + vec3(5.0, 1.0, tw * 0.15)), fl = 1.0 - abs(2.0 * n3(sw * 3.4 + d * 1.5 + 9.0) - 1.0), wg = 1.0 / (1.0 + fi * 0.7);
          ins += (mix(DPw, SAw * 1.1, smoothstep(0.25, 0.8, d)) + CYw * pow(fl, 6.0) * (0.3 + 0.5 * prs) + WBw * pow(fl, 14.0) * 0.45 * cmp) * wg; dk += wg; }
        ins = ins / dk + mix(CYw, WBw, 0.5) * exp(-qq * qq * 2.5) * zc * cmp * 0.5 + SAw * prs * 0.12 * zc;   /* (under pressure its heart densifies to blue-white) */
        float bub = 0.0; for (int k = 0; k < 2; k++) { float fk = float(k); vec2 bp = p * (6.0 + 4.0 * fk) / (1.0 + 0.25 * fk) + vec2(sin(tw * 0.7 + fk) * 0.3, tw * (0.5 + 0.25 * fk) * (0.8 + prs)), bi = floor(bp), bf = fract(bp) - 0.5 - (vec2(h1(bi + fk * 3.1), h1(bi + 5.3)) - 0.5) * 0.5;
          float on = step(0.86 - 0.08 * prs, h1(bi + 11.0 + fk * 7.0)), br = 0.06 + 0.07 * h1(bi + 2.0); bub += on * exp(-sq((length(bf) - br) / 0.022)) * (1.0 - 0.45 * fk); }   /* (suspended bubbles, two depths) */
        bub *= smoothstep(0.98, 0.7, qq) * (1.0 - 0.5 * lw);
        float lace = n3(pr * 16.0 + vec3(tw * 1.2, 0.0, g * 3.0)), foam = min(1.0, smoothstep(0.62 - 0.25 * cmp - 0.1 * prs, 0.95, bd1 * bd2 + (g - 0.5) * 0.55) * smoothstep(0.35, 0.7, lace) * (0.45 + 0.35 * prs + 0.4 * cmp + 0.3 * tb)) + rup * smoothstep(0.55, 0.8, n3(pr * 6.0 + tw)) * 0.8;   /* (foam where the currents meet) */
        float ndv = max(np.z, 0.0), F = 0.03 + 0.97 * pow(1.0 - ndv, 5.0); vec3 rf = reflect(vec3(0.0, 0.0, -1.0), np);
        vec3 env = mix(SAw * 0.5, mix(CYw, WBw, 0.6), smoothstep(-0.3, 0.9, rf.y)) + WBw * 0.6 * smoothstep(0.6, 0.95, rf.y) * smoothstep(0.25, 0.0, abs(rf.x + 0.25)), Lk = normalize(vec3(-0.45, 0.7, 0.55)), Hh = normalize(Lk + vec3(0.0, 0.0, 1.0));
        float nh = max(dot(np, Hh), 0.0), spec = pow(nh, 90.0) * 1.3 + pow(nh, 16.0) * 0.12, rim = pow(1.0 - zc, 2.6);
        vec3 c = ins + mix(OCw * 0.45, CYw * 0.55, bd1 * bd2 * 0.6 + (f - 0.4) * 0.5) * (0.22 + 0.25 * prs) * smoothstep(0.6, 0.95, f + 0.3);
        c = c * (1.0 - F) + env * F * 0.95 + WBw * spec + CYw * rim * (0.35 + 0.3 * prs) + WBw * bub * 0.55; c = mix(c, WBw * (0.82 + 0.18 * g), min(foam, 1.0) * 0.85);
        float a = clamp(0.84 + 0.1 * prs + 0.16 * F + 0.3 * foam, 0.0, 1.0);
        if (rup > 0.0) { float tear = smoothstep(rup * 1.2 - 0.15, rup * 1.2, n3(pr * 3.0 + vec3(0.0, 0.0, tw * 2.0)) * 0.7 + (1.0 - zc) * 0.4); a *= 1.0 - tear * 0.9; c = mix(c, WBw, tear * (1.0 - tear) * 3.0); }   /* (its skin tearing open) */
        PA = a * inside; PM = min(c, vec3(1.0)) * PA; }
      float sa = sp * (1.0 - PA) * 0.85; PM += WBw * sa; PA += sa; PA *= v_c.a; PM *= v_c.a; gl_FragColor = vec4(min(PM, vec3(PA)), PA); return; }
    if (v_k > 1151.5 && v_k < 1152.5) { float ph = v_q.x, al = v_q.y, sty = mod(v_q.z, 10.0), hwp = max(1.0, floor(v_q.z / 10.0)), x = u.x, y = u.y * 1.38, face = v_c.r, fo = v_c.g, sub = v_c.b, flr = step(1.5, sty) * step(sty, 2.5), brk = step(2.5, sty), stm = step(0.5, sty) * step(sty, 1.5);
      float fl = x - ph, e1 = n2(vec2(fl * 1.25, 3.1)), e2 = n2(vec2(fl * 3.6 + 1.7, 7.7 + y * 0.3)), e3 = n2(vec2(fl * 9.0, y * 2.0 + 4.0)), wv = (e1 - 0.5) * 0.8 + (e2 - 0.5) * 0.45 + (e3 - 0.5) * 0.22;   /* (turbulent wavering edges, varying thickness) */
      float thick = 0.55 + 0.65 * n2(vec2(fl * 0.55, 1.7)), ys = (y - wv * (0.55 + 0.3 * stm)) / thick, ay = abs(ys), aa = 1.3 / (hwp * thick);
      float body = 1.0 - smoothstep(1.0 - max(aa, 0.06), 1.0 + aa, ay), tube = sqrt(max(0.0, 1.0 - min(ay, 1.0) * min(ay, 1.0)));
      float stk = smoothstep(0.48, 0.85, n2(vec2(fl * 2.3, ys * 2.4 + 5.0))), stk2 = smoothstep(0.6, 0.9, n2(vec2(fl * 6.0, ys * 4.0)));   /* (flow streaks racing along) */
      float lace = n2(vec2(fl * 4.5, ys * 3.2 + ph * 0.3)), foam = (smoothstep(0.38 - 0.25 * fo, 0.88, ay) * smoothstep(0.3, 0.62, lace) * (0.7 + 0.6 * fo) + smoothstep(0.7, 0.9, n2(vec2(fl * 7.0, ys * 5.0 - ph))) * 0.5 * fo) * body;   /* (white foam edges) */
      float hl = exp(-sq((ys + 0.42) / 0.17)) * (0.35 + 0.65 * face) * (0.55 + 0.45 * sin(fl * 1.9)), spr = 0.0;
      if (ay > 0.85) { vec2 sc = vec2(fl * 5.0, ay * 7.0 - ph * 0.4), sf = fract(sc) - 0.5; spr = step(0.8 - 0.25 * fo, h1(floor(sc) + 3.0)) * exp(-dot(sf, sf) / 0.03) * (1.0 - smoothstep(1.0, 1.36, ay)) * (0.5 + fo); }   /* (breaking spray off the crest) */
      vec3 c = mix(SAw * 0.8 + OCw * 0.35, mix(OCw, CYw, 0.35 + 0.3 * face), tube * (0.55 + 0.45 * face)); c = mix(c, CYw * 0.85 + WBw * 0.15, stk * 0.42 + stk2 * 0.2); c += WBw * hl * 0.55; c = mix(c, WBw * (0.85 + 0.15 * lace), min(1.0, foam));
      float dv = 4.0 * sub * (1.0 - sub), a = body * (0.34 + 0.3 * tube + 0.22 * stk) + foam * 0.5 + dv * body * 0.35 * smoothstep(0.3, 0.6, lace); c = mix(c, WBw, dv * body * smoothstep(0.3, 0.6, lace) * 0.8);   /* (diving into the sphere: a churn of foam, then gone) */   /* (dipping under the sphere's surface: faint, foam where it goes in) */
      if (brk > 0.5) { float hole = smoothstep(0.35 + 0.5 * fo, 0.5 + 0.5 * fo, n2(vec2(fl * 1.4, ys * 0.8 + 2.0))); a *= 1.0 - hole * 0.9; }   /* (breaking apart) */
      if (flr > 0.5) { a *= 0.55; c = mix(c, CYw * 0.6, 0.3); }
      float ends = smoothstep(0.0, 0.1, al + (e2 - 0.5) * 0.08) * (1.0 - smoothstep(0.86, 1.0, al + (e1 - 0.5) * 0.1)); a = clamp(a * ends, 0.0, 1.0);
      float as2 = spr * ends * (1.0 - a) * 0.9; vec3 pm = min(c, vec3(1.0)) * a + WBw * as2; a += as2; a *= v_c.a; pm *= v_c.a; gl_FragColor = vec4(min(pm, vec3(a)), a); return; }
    if (v_k > 1152.5 && v_k < 1153.5) { float lc = n2(u * 7.0 + vec2(tw * 0.6, -tw * 0.4)) * 0.6 + n2(u * 17.0 - tw * 0.9) * 0.4, a;
      if (v_q.z < 1.5) a = exp(-sq((r - 0.55 - 0.08 * sin(tw * 5.0)) / 0.18)) * smoothstep(0.35, 0.7, lc) + exp(-r * r / 0.08) * 0.35; else a = (1.0 - smoothstep(0.55, 1.0, r)) * smoothstep(0.42, 0.75, lc) * (0.6 + 0.4 * smoothstep(0.3, 0.9, r));
      a = clamp(a, 0.0, 1.0) * v_c.a; vec3 c = mix(CYw * 0.7, WBw, smoothstep(0.4, 0.8, lc)); gl_FragColor = vec4(c * a, a); return; }
    if (v_k > 1153.5 && v_k < 1154.5) { float d = length(u), a = 1.0 - smoothstep(0.55, 1.0, d); vec3 c; vec2 hq = u - vec2(-0.25, -0.3);
      if (v_c.r > 0.5) { c = WBw; a *= 0.75; } else { float hlt = exp(-dot(hq, hq) / 0.06); c = min(mix(mix(OCw, CYw, 0.55), WBw, smoothstep(0.45, 0.95, d) * 0.6 + hlt), vec3(1.0)); a *= 0.75 + 0.25 * hlt; }
      a *= v_c.a; gl_FragColor = vec4(c * a, a); return; }
    if (v_k > 1154.5 && v_k < 1155.5) { float ag = clamp(v_q.x, 0.0, 1.0), sd = v_q.y, dn = floor(v_q.z / 10.0) / 8.0, s = 0.0;   /* (hundreds of droplets in one quad: angular bins, two per bin, three layers) */
      for (int i = 0; i < 3; i++) { float fi = float(i), nb = 40.0 + 24.0 * fi; vec2 pp = u - vec2(0.0, (0.35 + 0.15 * fi) * ag * ag); float r2 = length(pp), aN = (atan(pp.y, pp.x) / 6.2831853 + 0.5) * nb, bin = floor(aN), fa = fract(aN) - 0.5;
        for (int j = 0; j < 2; j++) { float fj = float(j), hs = h1(vec2(bin, fi * 7.0 + fj * 3.0 + sd)), spd = 0.35 + 0.65 * hs, rd = spd * (1.0 - exp(-ag * 3.0)) * 1.0524 * (0.92 - 0.1 * fj), on = step(1.0 - dn, h1(vec2(bin + 0.5, fi + fj * 5.0 + sd)));
          float tg = (fa + (h1(vec2(bin, fj + 9.0 + sd)) - 0.5) * 0.6) * r2 * 6.2831853 / nb, rad = r2 - rd, sz = (0.006 + 0.008 * hs) * (1.0 - 0.5 * ag), sl = sz * (1.0 + 2.2 * spd * (1.0 - ag));
          s += on * exp(-(rad * rad) / (sl * sl) - (tg * tg) / (sz * sz)) * (0.6 + 0.4 * hs); } }
      float a = clamp(s, 0.0, 1.0) * (1.0 - smoothstep(0.85, 1.0, r)) * v_c.a; gl_FragColor = vec4(mix(CYw, WBw, 0.65) * a, a); return; }
    if (v_k > 1155.5 && v_k < 1156.5) { float ag = v_c.r, rr = r * 1.06, an = atan(u.y, u.x); vec2 cs = u / max(r, 1e-4);   /* (the shell of water racing out, tearing open) */
      float wob = 0.015 * sin(an * 5.0 + tw) + 0.05 * (n2(cs * 3.0 + tw * 0.3) - 0.5), e = rr - (0.94 + wob), band = exp(-sq(e / (0.06 + 0.06 * ag))) * (0.55 + 0.45 * smoothstep(0.25, 0.65, n2(cs * 2.6 + vec2(v_q.y, tw * 0.3))));
      float film = (1.0 - smoothstep(0.86, 0.97 + wob, rr)) * (0.1 + 0.45 * pow(rr, 5.0)), hole = smoothstep(0.62 - 0.55 * ag, 0.8 - 0.55 * ag, n2(cs * (3.0 + 2.0 * rr) + u * 4.0 + v_q.y)), lace = smoothstep(0.4, 0.75, n2(cs * 14.0 + u * 9.0 - tw));
      float a = clamp((band * (0.55 + 0.35 * lace) + film * (1.0 - hole)) * (1.0 - smoothstep(0.985, 1.0, r)), 0.0, 1.0) * v_c.a; vec3 c = mix(mix(SAw, CYw, 0.5 + 0.5 * band), WBw, band * lace * 0.8 + band * 0.25); gl_FragColor = vec4(min(c, vec3(1.0)) * a, a); return; }
    if (v_k > 1156.5 && v_k < 1157.5) { float ag = v_q.x, sd = v_q.y, xl = u.x * 0.5 + 0.5, prof = mix(0.35, 1.0, sin(3.1416 * min(1.0, xl * 0.85 + 0.08))) * (1.0 - 0.25 * ag), ed = n2(vec2(xl * 5.0 + sd, tw * 2.0)), ay = abs(u.y) / (prof * (0.8 + 0.25 * ed));   /* (a sheet of water flung out) */
      float body = (1.0 - smoothstep(0.75, 1.0, ay)) * smoothstep(0.0, 0.15, xl) * (1.0 - smoothstep(0.88, 1.0, xl)), lace = n2(vec2(xl * 9.0 - tw * 3.0, u.y * 5.0 + sd)), rim = smoothstep(0.55, 0.95, ay) * body;
      float hole = smoothstep(0.55 - 0.4 * ag, 0.7 - 0.4 * ag, n2(vec2(xl * 3.0 + sd, u.y * 2.0 + 1.3))) * smoothstep(0.2, 0.6, xl); vec2 dc = vec2(xl * 7.0, u.y * 4.0 + sd), df = fract(dc) - 0.5; float tipd = step(0.72, h1(floor(dc))) * exp(-dot(df, df) / 0.03) * smoothstep(0.75, 1.0, xl);
      float a = clamp(body * (0.45 + 0.4 * lace) * (1.0 - hole * 0.85) + rim * 0.4 + tipd * 0.8, 0.0, 1.0) * v_c.a; vec3 c = min(mix(mix(OCw, CYw, 0.55 + 0.3 * lace), WBw, rim * 0.7 + tipd + lace * 0.2 * body), vec3(1.0)); gl_FragColor = vec4(c * a, a); return; }
    if (v_k > 1157.5 && v_k < 1158.5) { float hR = max(v_c.r, 0.001), X = u.x * v_q.y, Y = v_c.b + u.y * v_c.g, s = sqrt(max(0.0, 1.0 - X * X)), sd = v_q.z, hv = hR * (0.75 + 0.35 * n2(vec2(X * 4.0 + sd, sd))), a = 0.0; vec3 c = vec3(0.0);   /* (a wave wall standing up off the floor ring: its far side, then its near side) */
      for (int k = 0; k < 2; k++) { float sg = k == 0 ? -1.0 : 1.0, z = sg * 0.55 * s - Y, hz = z / hv; if (s > 0.0 && hz > -0.05 && hz < 1.25) {
          float fc = smoothstep(-0.05, 0.05, hz) * (1.0 - smoothstep(0.95, 1.08, hz)), lc = n2(vec2(X * 14.0 + tw * 0.5 * sg, hz * 4.0 - tw * 2.0)), crest = exp(-sq((hz - 0.97) / 0.07)) * smoothstep(0.3, 0.7, lc + 0.2), spray = step(1.0, hz) * smoothstep(0.62, 0.9, n2(vec2(X * 22.0, hz * 9.0 - tw * 4.0))) * (1.0 - smoothstep(1.0, 1.25, hz));
          float ak = clamp(fc * (0.28 + 0.35 * hz + 0.25 * lc) * (k == 0 ? 0.6 : 1.0) + crest * 0.9 + spray * 0.7, 0.0, 1.0); vec3 cc = min(mix(mix(SAw, CYw, hz * 0.7 + lc * 0.2), WBw, crest + spray + smoothstep(0.6, 1.0, hz) * lc * 0.5), vec3(1.0)); c = cc * ak + c * (1.0 - ak); a = ak + a * (1.0 - ak); } }
      float rho = length(vec2(X, Y / 0.55)), wake = (1.0 - smoothstep(0.0, 0.06, abs(rho - 1.0))) * smoothstep(0.4, 0.75, n2(vec2(X, Y) * 20.0 + tw)) * 0.6 + step(rho, 1.0) * smoothstep(0.55, 1.0, rho) * 0.18 * smoothstep(0.45, 0.8, n2(vec2(X, Y) * 9.0 - tw * 0.3));
      c = WBw * wake * (1.0 - a) + c; a = a + wake * (1.0 - a); float ef = (1.0 - smoothstep(0.96, 1.0, abs(u.x))) * (1.0 - smoothstep(0.96, 1.0, abs(u.y))) * v_c.a; a = clamp(a, 0.0, 1.0) * ef; c *= ef; gl_FragColor = vec4(min(c, vec3(a)), a); return; }
    if (v_k > 1158.5 && v_k < 1159.5) { float an = atan(u.y, u.x); vec2 cs = u / max(r, 1e-4); float er = 0.86 + 0.05 * n2(cs * 3.0 + tw * 0.2) + 0.02 * sin(an * 6.0 + tw), sh = exp(-sq((r - er) / 0.035)) * smoothstep(0.35, 0.7, n2(cs * 16.0 + u * 10.0 + tw * 0.7));   /* (the pool: its foam shoreline, caustics) */
      float wet = 1.0 - smoothstep(er - 0.03, er + 0.02, r), cau = caus(u * 5.0 + vec2(tw * 0.03), tw * 0.6) * v_c.r, rip = 0.5 + 0.5 * sin(r * 30.0 - tw * 3.0);
      vec3 c = mix(vec3(0.03, 0.14, 0.34), vec3(0.08, 0.34, 0.6), rip * 0.3 + 0.2) + CYw * cau * 0.45; float a = wet * (0.32 + 0.12 * rip + 0.3 * cau); c = mix(c, WBw, sh * v_c.g); a = max(a, sh * v_c.g * 0.9);
      a = clamp(a, 0.0, 1.0) * v_c.a; gl_FragColor = vec4(min(c, vec3(1.0)) * a, a); return; }
    if (v_k > 1159.5 && v_k < 1160.5) { vec2 cs = u / max(r, 1e-4); float e = r - 0.94, b = exp(-sq(e / 0.012)) + 0.5 * exp(-sq((e + 0.05) / 0.01)) + 0.25 * exp(-sq((e + 0.1) / 0.01)), sh = step(r, 0.95) * exp((r - 0.95) / 0.08) * (0.5 + 0.5 * sin(r * 80.0 - tw * 12.0)) * 0.3;
      vec3 L = (CYw * b * (0.6 + 0.4 * n2(cs * 6.0 + v_q.y)) + CYw * sh) * 0.6 * v_c.a * (1.0 - smoothstep(0.98, 1.0, r)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    if (v_k > 1160.5 && v_k < 1161.5) { float asp = max(v_q.y, 0.5), hy = (0.5 - u.y * 0.5) * asp, crownH = asp - 0.55;   /* (the column: uv.y -1 its top .. 1 its foot; hy height in widths) */
      float wb = 0.5 + 0.18 * exp(-hy * 2.0) + 0.06 * sin(hy * 3.0 - tw * 5.0) + 0.05 * (n2(vec2(hy * 2.0 - tw * 4.0, 1.0)) - 0.5), crown = smoothstep(crownH - 0.5, crownH, hy), ax = abs(u.x) / (wb + crown * (0.35 + 0.25 * n2(vec2(u.x * 3.0, tw * 3.0))));
      float body = (1.0 - smoothstep(0.55, 1.0, ax)) * (1.0 - smoothstep(asp - 0.35, asp + 0.05, hy + 0.12 * n2(vec2(u.x * 2.5 + hy * 0.3, tw * 1.5)))), tube = sqrt(max(0.0, 1.0 - min(ax, 1.0) * min(ax, 1.0)));
      float flw = 0.6 * n2(vec2(u.x * 2.1 + hy * 0.35, hy * 0.45 - tw * 2.6)) + 0.4 * n2(vec2(u.x * 4.3 - hy * 0.2 + 5.0, hy * 0.9 - tw * 4.1)), stk = smoothstep(0.5, 0.85, n2(vec2(u.x * 6.5 + 3.0 + hy * 0.15, hy * 0.6 - tw * 3.6))), foam = smoothstep(0.6, 0.98, ax) * smoothstep(0.45, 0.75, flw) * body + crown * smoothstep(0.35, 0.75, 0.6 * n2(vec2(u.x * 3.0 + hy * 0.5, hy * 1.6 - tw * 2.0)) + 0.4 * flw) * body;
      float spr = smoothstep(0.72, 0.92, n2(vec2(u.x * 7.0 + hy * 0.8, hy * 2.2 - tw * 3.0))) * (1.0 - body) * smoothstep(1.5, 0.9, ax) * smoothstep(asp * 0.4, asp, hy) * 0.7;
      vec3 c = mix(mix(SAw, OCw, tube), CYw, stk * 0.45 + 0.15 * flw); c = mix(c, WBw, min(1.0, foam) * 0.85 + tube * tube * 0.12); c = mix(c, WBw, spr);
      float a = clamp(body * (0.42 + 0.35 * tube + 0.18 * stk) + foam * 0.3 + spr * 0.6, 0.0, 1.0) * (1.0 - smoothstep(0.7, 1.0, abs(u.x))) * (1.0 - smoothstep(0.8, 1.0, -u.y)) * smoothstep(0.0, 0.55, hy) * v_c.a; gl_FragColor = vec4(min(c, vec3(1.0)) * a, a); return; }   /* (v534: its foot feathers into the floor, no straight cut) */
    if (v_k > 1161.5 && v_k < 1162.5) { float sh = 1.0 - smoothstep(0.1, 1.0, r), cau = caus(u * 3.5 + vec2(tw * 0.04, 0.0), tw * 0.8) * (1.0 - smoothstep(0.4, 0.95, r)) * (0.5 + 0.6 * v_q.y);   /* (the sphere's shadow and thrown light) */
      vec3 c = vec3(0.01, 0.04, 0.13) * (1.0 - min(cau, 1.0) * 0.5) + CYw * cau * 0.3; float a = clamp(sh * 0.55 + cau * 0.14, 0.0, 1.0) * v_c.a; gl_FragColor = vec4(min(c, vec3(1.0)) * a, a); return; }
    gl_FragColor = vec4(0.0); return; }   /*</WS-FX v496 WS>*/
  /*<LV-FX kinds 1170..1189 (v554 LA: 20g9 / 20g9b LEVI_ICE, Leviathan the Glacial Sovereign's ice). A standalone block before the chain (always returns),
     separate ifs inside; every edge feathered; output premultiplied. Solid (laid over): 1170, 1172, 1175, 1176, 1177, 1180, 1185, 1187, 1188; the rest added light.
     1170 / 1171 a faceted ice crystal, ray-cast (eaCSet: v_q packed as Earth's crystals, md 0 a spire rising from the floor, 1 doubly terminated, 2 a
     shard), its body / its light: v_c.r inner glow, v_c.g half the cracks (0..0.5 cracking, 0.5..1 shattering), v_c.b rime at its root (body) / a band of light climbing
     it (light). 1172 frost on the floor (a squashed disc): fern-like dendrites growing out to v_q.y of the reach, a glaze of grains, frost stars,
     glints; v_q.x seed, v_q.z the glaze. 1174 / 1175 the freezing breath (as 1121's quad: margins 1.2 w behind the mouth, 1.6 w past the end, 1.6 w
     each side; v_q.x power, v_q.y seed, v_q.z length / half-width) its light (core, streaks, crystals forming and growing along it, frost
     helices) / its mist (solid). 1176 cold mist (a disc; v_q.x seed, v_q.z density). 1177 / 1178 a blizzard's spiral on the floor (v_q.x signed
     turn, v_q.y seed, v_q.z strength) snow arms / light. 1179 a ring over the floor (v_q.x front 0..1, v_q.y seed, v_q.z mode x 10 + strength: 0 the
     Lament's crystalline ring with snowflakes riding it, 1 a cold shockwave). 1180 / 1181 the Exodus dome (a hemisphere ray-cast; the quad 1.04 R
     either side, its middle 0.225 R above the floor point, 0.81 R high): geodesic panels, engraved snowflakes, fresnel; v_q.x seed, v_q.y formed
     0..1 (from the floor up), v_q.z cracks 0..1 then shattering 1..2. 1182 the Prison's telegraph on the floor (glow only; v_q.x progress, v_q.y
     seed, v_q.z pillars). 1183 a cold charge (crystals spiralling in to a star; v_q.x charge, v_q.y seed). 1184 a column of light (upright: uv.y -1
     its top .. 1 its foot; v_q.x strength, v_q.y seed). 1185 a blizzard's veil (solid, capped: never a white screen; v_q.x seed, v_q.y the wind's
     angle, v_q.z density). 1186 / 1187 a particle: a glint (light) / a snowflake, ice chip or snow dot (solid; v_q.x mode, v_q.y seed). 1188 a cold
     shade under ice (solid)>*/
  if (v_k > 1169.5 && v_k < 1189.5) { float tt = u_t, an = atan(u.y, u.x); vec3 ID = vec3(0.04, 0.13, 0.32), IS = vec3(0.16, 0.44, 0.84), IC = vec3(0.46, 0.86, 1.0), IP = vec3(0.84, 0.95, 1.0), IW = vec3(0.97, 0.99, 1.0);
    if (v_k < 1171.5) { eaCSet(u); float cov = clamp(eaSil + 0.5, 0.0, 1.0); if (cov < 0.003) { gl_FragColor = vec4(0.0); return; }
      vec3 n = eaN1.xyz; float bw = max(1.1, eaSS * eaRR * 0.07); if (eaEd < bw) n = normalize(mix(n, eaN2.xyz, 0.5 * (1.0 - smoothstep(0.0, bw, eaEd))));
      float ndl = max(dot(n, eaLt), 0.0), ndv = max(dot(n, eaVw), 0.0), ndh = max(dot(n, eaHv), 0.0), th = clamp(eaTh / (eaRR * 2.0), 0.0, 1.0), z = eaQ.z, zn = eaMD < 0.5 ? z : z + 0.5, fh = h1(floor(eaN1.xy * 23.0 + 50.0) + eaN1.z * 3.7);
      float ck = clamp(v_c.g * 2.0, 0.0, 2.0), cr = ck > 0.001 ? abs(n3(eaQ * vec3(12.0, 12.0, 5.0) / max(eaRR * 5.0, 0.3) + eaSD + 3.0) - 0.5) : 1.0, crk = (1.0 - smoothstep(0.005, 0.02, cr)) * smoothstep(zn - 0.35, zn, ck * 1.25) * 0.85;
      float sh = 1.0; if (ck > 1.0) { float cell = h1(floor(vec2(eaQ.x * 5.0 / max(eaRR, 0.05) + eaQ.z * 3.0, eaQ.y * 5.0 / max(eaRR, 0.05) - eaQ.z * 4.0)) + eaSD); sh = step((ck - 1.0) * 1.08, cell) * (1.0 - (ck - 1.0) * 0.4); }
      if (v_k < 1170.5) { vec3 rf = refract(-eaVw, n, 0.76), ro = refract(rf, -eaNB.xyz, 1.31); if (dot(ro, ro) < 0.01) ro = reflect(rf, -eaNB.xyz);
        float env = smoothstep(-0.25, 0.7, ro.z), rb = 0.5 + 0.5 * sin(dot(ro, vec3(3.1, 4.7, 2.9)) * 2.2 + z * 4.0 / max(eaRR * 5.0, 0.3) + eaSD);
        vec3 c = mix(IS * 0.75, IC, 0.2 + 0.6 * ndl * (1.0 - 0.4 * th)); c = mix(c, ID, th * 0.32); c = mix(c, IP, env * 0.38 * (1.0 - 0.35 * th)) + IP * smoothstep(0.62, 0.96, rb) * 0.24 * (0.4 + 0.6 * th);
        float ip = smoothstep(0.2, 0.9, abs(dot(eaNB.xyz, eaLt))) * (0.3 + 0.7 * th) * (1.0 - 0.5 * ndl); c += IC * ip * 0.16;
        float fp = abs(fract(dot(eaQ, vec3(0.55, 0.25, 0.8)) / max(eaRR, 0.05) * 0.8 + eaSD * 0.37) - 0.5); c += IP * exp(-fp * fp * 260.0) * th * 0.45;
        float f2 = abs(n3(eaQ * vec3(7.0, 7.0, 3.0) / max(eaRR * 4.0, 0.3) + eaSD) - 0.5); c += IW * (1.0 - smoothstep(0.01, 0.03, f2)) * 0.3 * th;
        c += IP * 0.08 * smoothstep(0.55, 0.85, n3(vec3(eaQ.xy * 9.0 / max(eaRR, 0.05), z * 1.5) + eaSD));
        c += IW * (pow(ndh, 60.0) * 1.2 + pow(ndh, 12.0) * 0.1) + IC * pow(1.0 - ndv, 3.0) * 0.42;
        { float dn = dot(n, vec3(9.0, 5.0, 7.0)), ed2 = 1.0 - smoothstep(0.6, 2.6, eaEd); c += (vec3(sin(dn), sin(dn + 2.1), sin(dn + 4.2)) * 0.5) * ed2 * 0.32 * (0.4 + 0.6 * pow(1.0 - ndv, 1.5));   /* v559 LA: dispersion at the bevels */
          vec3 bq = eaQ / max(eaRR, 0.05) * 3.2 + eaSD, bi = floor(bq), bf = fract(bq) - 0.5; float bh = h3(bi + 7.0), bd = length(bf - (vec3(h3(bi + 1.0), h3(bi + 2.0), h3(bi + 3.0)) - 0.5) * 0.5), brr = 0.05 + 0.08 * bh;   /* v559 LA: trapped air bubbles, bright rims */
          c += IW * step(0.74, bh) * (exp(-sq((bd - brr) / 0.022)) * 0.7 + (1.0 - smoothstep(brr - 0.02, brr, bd)) * 0.12) * (0.3 + 0.7 * th); }
        c = mix(c, IW, (1.0 - smoothstep(0.4, 1.6, eaEd)) * (0.45 + 0.55 * clamp(ndl * 1.6, 0.0, 1.0)) * 0.9);
        if (eaMD < 0.5) { float rm = (1.0 - smoothstep(0.0, 0.1 + 0.12 * v_c.b, z + 0.06 * (n3(eaQ * 20.0 / max(eaRR * 5.0, 0.3)) - 0.5))) * (0.35 + 0.65 * v_c.b); c = mix(c, IP * (0.72 + 0.28 * ndl), rm * 0.85); }
        c = mix(c, IW, crk * 0.9); c *= 0.38 + 0.62 * smoothstep(0.0, 2.0, eaSil);
        float A = clamp(cov * (0.8 + 0.2 * pow(1.0 - ndv, 2.0) + 0.2 * (1.0 - smoothstep(0.4, 1.6, eaEd))), 0.0, 1.0) * sh * v_c.a; gl_FragColor = vec4(min(c, vec3(1.0)) * A, A); return; }
      float ab = eaMD < 0.5 ? smoothstep(0.03, 0.12, z) : 1.0, gl = v_c.r, ed = 1.0 - smoothstep(0.3, 1.8, eaEd), tw = pow(0.5 + 0.5 * sin(tt * (2.0 + fh * 3.0) + fh * 40.0 + eaSD), 18.0), sp = pow(max(dot(eaN1.xyz, eaHv), 0.0), 10.0);
      vec3 L = mix(IS, IC, th) * gl * (0.05 + 0.6 * th * th) * 0.55 * ab + IP * ed * (0.16 * gl + 0.6 * tw * (0.3 + gl)) * ab + IW * tw * sp * 0.6;
      if (v_c.b > 0.001) L += IC * exp(-sq((zn - v_c.b) / 0.1)) * (0.5 + 0.6 * th) * ab;
      L += IW * crk * (0.6 + 0.6 * ck) * ab; L = min(L * cov * sh * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    if (v_k < 1172.5) { float gr = v_q.y, sd = v_q.x, nz = rzF3(u * 2.6 + sd), rn = r * (1.0 + (nz - 0.5) * 0.4) + (n2(u * 9.0 + sd) - 0.5) * 0.04, ins = (1.0 - smoothstep(gr * 0.9 - 0.1, gr * 0.9 + 0.01, rn)) * (1.0 - smoothstep(0.72, 0.98, rn)), fern = 0.0;
      if (ins < 0.002) { gl_FragColor = vec4(0.0); return; }
      for (int i = 0; i < 3; i++) { float fi = float(i), nb = 6.0 + fi * 5.0, x = (an / 6.2831853 + 0.5) * nb + sd * (fi + 1.0) * 1.7, ci = floor(x + 0.5), h = h1(vec2(ci + fi * 13.0, sd));
        float wob = (n2(vec2(r * 3.0 + h * 9.0, ci * 1.3 + fi * 5.0)) - 0.5) * 0.55, py = (x - ci - wob * 0.6) * 6.2831853 / nb * r, ln = (0.62 + 0.38 * h) * (1.0 - 0.27 * fi), al = rn / ln, on = (1.0 - smoothstep(0.9, 1.0, al)) * smoothstep(0.02, 0.06, r);
        float arm = exp(-sq(py / (0.0035 + 0.006 * (1.0 - al)))), w = r - abs(py) * 0.57735, F = 17.0 + 9.0 * h, br = abs(fract(w * F) - 0.5) / F * 0.866, bl = 0.1 * (1.0 - al) * (0.7 + 0.5 * h) + 0.012;
        float brn = exp(-sq(br / 0.0032)) * (1.0 - smoothstep(bl * 0.7, bl, abs(py))), tw2 = abs(fract(w * F * 3.1) - 0.5) / (F * 3.1) * 0.866, twg = exp(-sq(tw2 / 0.0022)) * (1.0 - smoothstep(0.0, bl * 0.5, abs(abs(py) - bl * 0.45))) * 0.55;
        fern = max(fern, (arm + brn + twg) * on * (1.0 - 0.22 * fi)); }
      vec2 gq = u * 5.0 + sd, gi = floor(gq); float gh = h1(gi + 3.0), star = rzFlake((fract(gq) - 0.5 + (vec2(h1(gi + 1.3), h1(gi + 2.9)) - 0.5) * 0.3) * (2.0 + gh), 1.0, gh * 6.0) * step(0.42, gh) * 0.85 * smoothstep(0.1, 0.3, r);
      float melt = clamp(v_q.z - 1.0, 0.0, 1.0), glz = min(v_q.z, 1.0);   /* v559 LA: melting: lines dissolve under a wet sheen */
      vec2 vo = rzVor(u * 6.5 + sd * 2.0, sd + 9.0); float seam = exp(-vo.y / 0.014) * (1.0 - melt), lines = clamp(fern + star, 0.0, 1.0) * (1.0 - 0.85 * melt), front = exp(-sq((rn - gr * 0.9) / 0.025)) * step(gr, 0.98);
      float glint = pow(n2(u * 46.0 + floor(tt * 6.0 + sd)), 20.0) * 6.0 * (lines + 0.2);
      vec3 c = mix(vec3(0.36, 0.6, 0.86), IW, clamp(lines * 1.15 + seam * 0.3 + front * 0.6 + glint, 0.0, 1.0));
      float wet = ins * melt * (0.18 + 0.82 * pow(max(0.0, sin(u.x * 3.0 + u.y * 5.0 - tt * 1.1 + nz * 4.0)), 8.0)); c = mix(c, mix(vec3(0.5, 0.72, 0.9), IW, wet), melt * 0.6);
      float A = (ins * ((0.1 + 0.14 * glz) * (0.6 + 0.4 * nz) + 0.08 * seam + 0.75 * lines + 0.25 * glint * (1.0 - melt)) + front * 0.4 * ins + wet * 0.3) * (1.0 - smoothstep(0.9, 1.0, r)) * v_c.a; A = clamp(A, 0.0, 1.0); gl_FragColor = vec4(c * A, A); return; }
    if (v_k < 1173.5) { gl_FragColor = vec4(0.0); return; }
    if (v_k < 1175.5) { float pw = v_q.x, S = max(v_q.z, 1.0), xu = u.x * 0.5 + 0.5, s = xu * (S + 2.8) - 1.2, yq = u.y * 1.6, sn = clamp(s / S, 0.0, 1.0), sd = v_q.y;
      float win = smoothstep(-1.2, -0.4, s) * (1.0 - smoothstep(S + 0.9, S + 1.6, s)) * (1.0 - smoothstep(0.75, 1.0, abs(u.y)));
      if (v_k > 1174.5) { float wd = mix(0.7, 1.45, sqrt(sn)), y = (yq + sin(s * 0.5 - tt * 4.0 + sd) * 0.12) / wd, m1 = rzF3(vec2(s * 0.8 - tt * 2.6, y * 1.1 + sd)), m2 = rzF3(vec2(s * 1.9 - tt * 4.0, y * 2.4 - sd));
        float env = exp(-y * y / 0.55) * smoothstep(-0.6, 1.2, s) * (1.0 - smoothstep(S - 0.6, S + 1.4, s)), roll = exp(-sq((abs(y) - 0.8) / 0.4)) * smoothstep(0.3, 0.8, m2) * sn, imp = exp(-((s - S) * (s - S) * 0.5 + yq * yq) / 1.4);
        float A = clamp((smoothstep(0.3, 0.85, m1 * 0.75 + m2 * 0.45) * env * 0.42 + roll * 0.22 + imp * smoothstep(0.35, 0.8, m2) * 0.35) * win * pw * v_c.a, 0.0, 0.6); vec3 c = mix(vec3(0.66, 0.82, 0.95), IW, m1); gl_FragColor = vec4(c * A, A); return; }
      float wob = sin(s * 0.7 - tt * 12.0 + sd) * 0.08 * (0.3 + 0.7 * sn), wd = mix(0.45, 1.0, sqrt(sn)), y = (yq + wob) / wd, ay = abs(y);
      float core = exp(-y * y / (0.035 * (0.6 + 0.4 * pw))), sheath = exp(-y * y / 0.3), stk = pow(n2(vec2(s * 1.2 - tt * 16.0, y * 5.0 + sd)), 4.0) * 2.0 * (1.0 - smoothstep(0.5, 1.1, ay)), hel = 0.0;
      for (int i = 0; i < 2; i++) { float ph = s * 1.3 - tt * 9.0 + float(i) * 3.1416, hy = sin(ph) * 0.55; hel += exp(-sq((y - hy) / 0.07)) * (0.35 + 0.65 * max(cos(ph), 0.0)); }
      vec2 cc = vec2(s * 1.5 - tt * 0.7, y * 2.0 + 0.5), ci = floor(cc), cf = (fract(cc) - 0.5); float ch = h1(ci + sd), ang = ch * 6.28 + tt * (1.0 + ch);
      cf += (vec2(h1(ci + 3.1), h1(ci + 7.7)) - 0.5) * 0.4; vec2 rq = vec2(cf.x * cos(ang) - cf.y * sin(ang), cf.x * sin(ang) + cf.y * cos(ang)), aq = abs(rq); float hd = max(aq.x * 0.866 + aq.y * 0.5, aq.y), sz = (0.09 + 0.24 * sn * (0.4 + 0.6 * ch)) * step(0.42, ch);
      float plate = (1.0 - smoothstep(sz - 0.02, sz, hd)) * 0.35 + exp(-sq((hd - sz) / 0.012)) * 0.9 + exp(-sq(min(aq.y, abs(aq.x * 0.866 - aq.y * 0.5)) / 0.008)) * (1.0 - smoothstep(0.0, sz, hd)) * 0.5, crys = plate * step(0.01, sz) * (1.0 - smoothstep(0.6, 1.3, ay)) * smoothstep(0.05, 0.25, sn);
      vec2 sp = vec2(s * 9.0 - tt * 20.0, y * 5.0), sf = fract(sp) - 0.5; float snow = step(0.82, h1(floor(sp) + sd * 3.0)) * exp(-dot(sf, sf) * 40.0) * (1.0 - smoothstep(0.8, 1.5, ay));
      float body = smoothstep(-0.4, 1.0, s) * (1.0 - smoothstep(S - 1.6, S + 0.4, s)) * (1.0 - smoothstep(0.75, 1.35, ay)), gl = pow(n2(vec2(s * 30.0, y * 12.0) + floor(tt * 12.0)), 18.0) * 5.0 * sheath;
      float d0 = s * s + yq * yq, mth = exp(-d0 / 0.35) * 0.7 + exp(-d0 / 0.08) * 0.5, ds = s - S, d1 = ds * ds * 0.8 + yq * yq, imp = exp(-d1 / 0.7) * 0.5 + exp(-d1 / 0.15) * 0.35;
      vec3 L = ((IW * core * 0.85 + mix(IS, IC, 0.6) * sheath * (0.4 + 0.2 * sn) + IP * stk * 0.35 + IC * hel * 0.42 * sheath + IW * crys * 0.95 + IW * snow * 0.7 + IW * gl) * body + mix(IC, IW, 0.6) * mth + mix(IC, IW, 0.5) * imp) * win * pw;
      L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    if (v_k < 1176.5) { float sd = v_q.x; vec2 wq = vec2(rzF3(u * 1.4 + vec2(tt * 0.07, sd)), rzF3(u * 1.4 + vec2(-tt * 0.06, sd + 3.7))) - 0.5, q = u + wq * 0.65;   /* v559 LA: curling (warped) layers */
      float m1 = rzF3(q * 2.0 + vec2(tt * 0.12, -tt * 0.09) + sd), m2 = rzF3(q * 4.6 + vec2(-tt * 0.2, tt * 0.15) + sd * 2.0), d = (m1 * 0.7 + m2 * 0.45) * (1.0 - r * r);
      float A = clamp(smoothstep(0.12, 0.85, d) * (1.0 - smoothstep(0.35, 1.0, r)) * v_q.z * v_c.a * 0.62, 0.0, 0.55); vec3 c = mix(vec3(0.62, 0.76, 0.9), IW, clamp(m1 * 1.25 - q.y * 0.35 + m2 * 0.2, 0.0, 1.0)); gl_FragColor = vec4(c * A, A); return; }
    if (v_k < 1178.5) { float spn = v_q.x, sd = v_q.y, k = v_q.z, lr = log(max(r, 0.03)), sg = spn < 0.0 ? -1.0 : 1.0, ph = an * 3.0 * sg + lr * 5.0 - tt * abs(spn) * 3.0;
      float arms = pow(0.5 + 0.5 * sin(ph + 1.5 * n2(u * 3.0 + tt * 0.3 + sd)), 2.5), stk = pow(n2(vec2((an * sg + lr * 1.6) * 6.0 - tt * abs(spn) * 4.0, r * 14.0 + sd)), 3.0), eye = smoothstep(0.06, 0.3, r), fe = 1.0 - smoothstep(0.65, 1.0, r);
      if (v_k < 1177.5) { float A = clamp((arms * 0.42 + stk * 0.55 * (0.4 + arms) + 0.06) * eye * fe * k * v_c.a, 0.0, 0.75); vec3 c = mix(vec3(0.5, 0.68, 0.88), IW, clamp(arms * 0.6 + stk * 0.5, 0.0, 1.0)); gl_FragColor = vec4(c * A, A); return; }
      float rim = exp(-sq((r - 0.82) / 0.08)) * (0.5 + 0.5 * n2(vec2(an * 7.0 - tt * abs(spn) * 2.0 * sg, tt))), gl = pow(n2(u * 30.0 + floor(tt * 8.0 + sd)), 16.0) * 5.0 * arms, ey = exp(-r * r / 0.03);
      vec3 L = (IC * arms * 0.22 * eye + IC * rim * 0.3 + IW * gl + IC * ey * 0.35 + IW * stk * arms * 0.18) * fe * k; L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    if (v_k < 1179.5) { float fr = v_q.x, md = floor(v_q.z / 10.0 + 0.001), k = v_q.z - md * 10.0, sd = v_q.y; vec3 L = vec3(0.0);
      if (md < 0.5) { float tooth = h1(vec2(floor(an * 9.549 + sd * 7.0), sd)), band = exp(-sq((r - fr) / 0.018)) * (0.75 + 0.25 * sin(an * 40.0 + tt * 3.0)), spk = exp(-sq((r - fr + 0.035 * tooth) / 0.01)) * step(0.35, tooth) * 0.8;
        float rip = exp(-sq((r - fr * 0.86) / 0.008)) * 0.45 + exp(-sq((r - fr * 0.74) / 0.007)) * 0.3 + exp(-sq((r - fr * 0.62) / 0.006)) * 0.18, trail = step(r, fr) * exp((r - fr) / 0.12) * 0.28;
        float ac = (an + tt * 0.25 + sd) * 1.5915, ci = floor(ac), ca = (ci + 0.5) / 1.5915 - tt * 0.25 - sd; vec2 P = fr * vec2(cos(ca), sin(ca)), q = (u - P) / max(0.075, fr * 0.11); float fl = length(q) < 1.0 ? rzFlake(q, 1.0, ci) : 0.0;
        float gl = pow(n2(vec2(an * 30.0, r * 30.0) + floor(tt * 9.0 + sd)), 16.0) * 5.0 * (band + trail);
        L = IW * band * 0.9 + IP * spk + IC * rip + IC * trail + IW * fl * 0.85 + IW * gl; }
      else { float band = exp(-sq((r - fr) / 0.03)), wob = n2(vec2(an * 12.0, tt * 3.0 + sd)), frg = exp(-sq((r - fr + 0.06 * wob) / 0.05)) * smoothstep(0.4, 0.8, wob), shim = step(r, fr) * exp((r - fr) / 0.1) * 0.4;
        L = IW * band * (0.6 + 0.6 * wob) + IP * frg * 0.6 + IC * shim; }
      L *= k * (1.0 - smoothstep(0.88, 1.0, r)) * (1.0 - smoothstep(0.85, 1.0, fr) * 0.7); L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    if (v_k < 1181.5) { vec2 s = vec2(u.x * 1.04, u.y * 0.81 - 0.225); float a = 1.3025, b = -1.1 * s.y, cq = dot(s, s) - 1.0, D = b * b - 4.0 * a * cq;
      if (D <= 0.0) { gl_FragColor = vec4(0.0); return; }
      float sq0 = sqrt(D), l2 = (-b + sq0) / (2.0 * a), l1 = (-b - sq0) / (2.0 * a); vec3 p2 = vec3(s.x, l2, l2 * 0.55 - s.y), p1 = vec3(s.x, l1, l1 * 0.55 - s.y); float fm = v_q.y, ck = clamp(v_q.z, 0.0, 2.0), sd = v_q.x;
      float vf = step(0.0, p2.z), vb = step(0.0, p1.z); if (vf + vb < 0.001) { gl_FragColor = vec4(0.0); return; }
      vec3 Lsum = vec3(0.0); float Asum = 0.0; vec3 Csum = vec3(0.0);
      for (int i = 0; i < 2; i++) { vec3 p = i == 0 ? p2 : p1; float vis = i == 0 ? vf : vb * (1.0 - 0.55 * vf); if (vis < 0.001) continue;
        float az = atan(p.y, p.x), el = asin(clamp(p.z, 0.0, 1.0)); vec2 g = vec2(az * 2.6 * cos(el * 0.85), el * 3.2); vec2 vo = rzVor(g + sd, sd + 2.0);
        float seam = exp(-vo.y / 0.03), ph = h1(floor(g * 1.7 + 30.0) + sd), fres = pow(1.0 - abs(dot(normalize(p), vec3(0.0, 0.8366, 0.5478))), 2.2);
        vec2 lp = fract(g * 0.9 + 0.5) - 0.5; float fl = rzFlake(lp * 2.6, 1.0, ph * 6.0) * step(0.4, ph), pe = fm * 1.25 - p.z * 0.3 - h1(floor(g * 1.7 + 30.0) + sd + 1.0) * 0.9, pv = smoothstep(0.0, 0.08, pe), fline = exp(-sq(pe / 0.05)) * step(fm, 0.995) * 0.8; seam *= 0.25 + 0.75 * max(pv, step(0.5, fm));
        float crk = 0.0, sh = 1.0; if (ck > 0.001) { float cr = abs(n3(p * 9.0 + sd) - 0.5); crk = (1.0 - smoothstep(0.012, 0.035, cr)) * smoothstep(0.0, 0.6, ck); if (ck > 1.0) sh = step((ck - 1.0) * 1.05, h1(floor(g * 2.3) + sd + 5.0)); }
        if (v_k < 1180.5) { vec3 c = mix(IS * 0.55, IP, 0.25 + 0.6 * fres) + IP * (ph - 0.5) * 0.12 + IW * seam * 0.35 + IW * crk * 0.8; float A = ((0.07 + 0.4 * fres + 0.12 * fl) * pv + 0.32 * seam + 0.5 * crk) * vis * sh * (i == 0 ? 1.0 : 0.45);
          Csum = Csum * (1.0 - A) + c * A; Asum = Asum + A * (1.0 - Asum); }
        else Lsum += (IC * seam * (0.35 + 0.3 * fres) + IW * fl * 0.35 * pv + IW * fline * 0.9 + IC * fres * 0.2 + IW * crk * 0.9 + IW * pow(n2(g * 18.0 + floor(tt * 7.0)), 18.0) * 4.0 * seam) * vis * sh * (i == 0 ? 1.0 : 0.5); }
      if (v_k < 1180.5) { float kq = min(1.0, 0.85 / max(Asum, 1e-4)); gl_FragColor = vec4(min(Csum * kq, vec3(1.0)), Asum * kq) * v_c.a; return; }
      Lsum = min(Lsum * v_c.a, vec3(1.0)); gl_FragColor = vec4(Lsum, max(max(Lsum.r, Lsum.g), Lsum.b)); return; }
    if (v_k < 1182.5) { float pg = clamp(v_q.x, 0.0, 1.0), np = max(v_q.z, 3.0), sd = v_q.y, rr = mix(1.0, 0.8, pg), ring = exp(-sq((r - rr * 0.92) / 0.02)) * (0.5 + 0.5 * pg), ring2 = exp(-sq((r - rr * 0.78) / 0.008)) * 0.4;
      float sec = 6.2831853 / np, a2 = an + sd, ci = floor(a2 / sec + 0.5), ca = ci * sec - sd; vec2 P = vec2(cos(ca), sin(ca)) * rr * 0.62, q = (u - P) / 0.11, aq = abs(q); float hd = max(aq.x * 0.866 + aq.y * 0.5, aq.y), hx = exp(-sq((hd - 0.6) / 0.08)) + exp(-hd * hd / 0.05) * pg;
      float star = 0.0; for (int i = 0; i < 3; i++) { float b0 = (float(i) * 2.0 + 1.0) * 6.2831853 / 6.0 + tt * 0.2 + sd, ln = abs(dot(u, vec2(cos(b0), sin(b0)))) ; star += exp(-sq((ln - 0.31 * rr) / 0.008)) * (1.0 - smoothstep(0.55 * rr, 0.75 * rr, r)); }
      float cen = exp(-r * r / 0.02) * pg, pul = 0.75 + 0.25 * sin(tt * 9.0 + pg * 6.0);
      vec3 L = (IC * (ring + ring2) + IP * hx * (0.4 + 0.8 * pg) + IC * star * 0.35 + IW * cen * 0.6) * pul * (1.0 - smoothstep(0.9, 1.0, r)); L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    if (v_k < 1183.5) { float ch = clamp(v_q.x, 0.0, 1.0), sd = v_q.y, m = 0.0;
      for (int i = 0; i < 3; i++) { float fi = float(i), sw = an + tt * (1.2 + fi * 0.5) + fi * 2.1, rad = fract(sd * 0.37 + fi * 0.31 - tt * (0.7 + 0.3 * fi)), ac = floor(sw * 1.9099), cf = fract(sw * 1.9099) - 0.5; float hh = h1(vec2(ac, fi + sd)), rp = rad * (0.4 + 0.6 * hh);
        m += exp(-(sq(cf * 0.55 * r * 10.0) + sq((r - rp) * 14.0))) * step(0.3, hh) * smoothstep(0.0, 0.25, rad); }
      float core = exp(-r * r / (0.006 + 0.03 * ch)), rays = exp(-sq(abs(sin(an * 3.0 + tt * 0.6)) * r / 0.012)) * (1.0 - smoothstep(0.0, 0.8 * ch + 0.1, r)), hx = exp(-sq((r - 0.25 - 0.1 * ch) / 0.01)) * 0.4 * ch;
      vec3 L = (IW * core * (0.6 + 0.8 * ch) + IP * rays * 0.6 * ch + IC * m * 0.8 + IC * hx) * (1.0 - smoothstep(0.75, 1.0, r)); L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    if (v_k < 1184.5) { float x = u.x, yb = u.y * 0.5 + 0.5, sd = v_q.y, core = exp(-x * x / 0.025), sh2 = exp(-x * x / 0.18), w = 0.6 + 0.4 * sin(yb * 9.0 + tt * 3.0 + sd);
      vec2 cc = vec2(x * 4.0, yb * 9.0 + tt * 2.5), cf = fract(cc) - 0.5; float fl = step(0.8, h1(floor(cc) + sd)) * exp(-dot(cf, cf) / 0.012) * (1.0 - smoothstep(0.5, 1.0, abs(x)));
      float stk = pow(n2(vec2(x * 6.0 + sd, yb * 3.0 + tt * 4.0)), 5.0) * 2.0 * sh2, foot = exp(-sq((yb - 1.0) / 0.08)) * exp(-x * x / 0.3), fe = smoothstep(0.0, 0.35, yb) * (1.0 - smoothstep(0.9, 1.0, abs(x)));
      vec3 L = (IW * core * 0.8 * w + IC * sh2 * 0.35 + IW * fl * 0.8 + IP * stk * 0.4 + IP * foot * 0.6) * fe * v_q.x; L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    if (v_k < 1185.5) { float sd = v_q.x, wa = v_q.y, cw = cos(wa), sw = sin(wa); vec2 p = vec2(u.x * cw + u.y * sw, -u.x * sw + u.y * cw); float st = 0.0;
      for (int i = 0; i < 3; i++) { float fi = float(i), sc = 1.0 + fi * 0.8; st += pow(n2(vec2(p.x * 1.4 * sc - tt * (5.0 + fi * 3.0), p.y * 22.0 * sc + fi * 7.0 + sd)), 7.0 - fi) * (0.9 - fi * 0.2); }
      float fog = rzF3(p * 1.6 + vec2(-tt * 0.5, tt * 0.1) + sd), fe = (1.0 - smoothstep(0.55, 1.0, r));
      float A = clamp((fog * 0.18 + st * 0.5) * fe * v_q.z * v_c.a, 0.0, 0.32); vec3 c = mix(vec3(0.42, 0.56, 0.74), IW, clamp(st * 1.4 + fog * 0.3, 0.0, 1.0)); gl_FragColor = vec4(c * A, A); return; }
    if (v_k < 1186.5) { float md = v_q.x, tw = mix(0.6 + 0.4 * sin(tt * 9.0 + v_q.y * 17.0), 0.85, step(0.5, v_q.z)),   /* (v557 LA: v_q.z 1 a steady glint: reduced motion) */ d = exp(-r * r / 0.03), rays = (exp(-sq(u.x / 0.05)) * exp(-sq(u.y / 0.7)) + exp(-sq(u.y / 0.05)) * exp(-sq(u.x / 0.7))) * 0.7;
      vec3 L = md < 0.5 ? IW * (d + rays * tw) : IP * exp(-r * r / 0.15) * 0.8; L *= 1.0 - smoothstep(0.75, 1.0, r); L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    if (v_k < 1187.5) { float md = v_q.x; vec3 c; float A;
      if (md < 0.5) { float f = rzFlake(u * 1.05, 1.0, v_q.y), d = exp(-r * r / 0.02); c = mix(vec3(0.7, 0.84, 0.97), IW, f); A = clamp(f * 1.2 + d * 0.5, 0.0, 1.0); }
      else if (md < 1.5) { vec2 aq = abs(u); float dm = aq.x / 0.45 + aq.y, side = u.x * 0.8 + u.y * 0.6 > 0.0 ? 1.0 : 0.0; c = mix(mix(IS, IC, 0.5), IP, side * 0.7) + IW * exp(-sq((dm - 0.92) / 0.06)) * 0.8; A = 1.0 - smoothstep(0.9, 1.0, dm); }
      else { c = IW; A = exp(-r * r / 0.3) * 0.9; }
      A *= (1.0 - smoothstep(0.85, 1.0, r)) * v_c.a; gl_FragColor = vec4(min(c, vec3(1.0)) * A, A); return; }
    if (v_k < 1188.5) { float A = (1.0 - smoothstep(0.2, 1.0, r)) * 0.45 * v_c.a; gl_FragColor = vec4(vec3(0.02, 0.06, 0.16) * A, A); return; }
    gl_FragColor = vec4(0.0); return; }   /*</LV-FX v554 LA>*/
  /*<WP-FX kinds 1190..1196 (v562 WP: 20b5 DunWeapon, the weapons' attack effects: one template per family, tinted by the weapon's light and the pet's
     element). A standalone block before the chain (always returns); all added light; every edge feathered. 1190 a swing ribbon (Q.lstrip: uv.x its length in
     units, uv.y across; v_q.x style (0 sword, 1 claymore, 2 dagger, 3 spear) + seed / 100, v_q.y the share along it, 0 the tail .. 1 the head): a white-hot
     edge, the colour's body, streaks running along, embers for the claymore. 1191 a focused laser (uv.x -1 the muzzle .. 1 the impact; v_q.x power, v_q.y
     seed, v_q.z flicker): a white core, a coloured sheath, energy rippling down it, a bright muzzle. 1192 a burst (v_q.x progress 0..1, v_q.y seed, v_q.z
     rays): a flash, spiked rays and a ring front. 1193 a ground shock (v_q.x progress, v_q.y seed): a front, glowing cracks, settling dust light. 1194 a
     charge (v_q.x charge 0..1, v_q.y seed): motes spiralling in, a growing core, an aperture ring. 1195 a crossed flash (v_q.x progress): two streaks in an
     X and a glint. 1196 a thrust (uv.x -1 the pet .. 1 the point; v_q.x progress, v_q.y seed): a helix of light wrapping a piercing core, a point flare>*/
  if (v_k > 1189.5 && v_k < 1200.5) { float tt = u_t; vec3 WH = vec3(1.0, 0.98, 0.94), L = vec3(0.0);
    if (v_k < 1190.5) { float st = floor(v_q.x), sd = fract(v_q.x) * 100.0, al = clamp(v_q.y, 0.0, 1.0), y = u.y, ay = abs(y);
      float wc = st > 0.5 && st < 1.5 ? 0.09 : st > 1.5 && st < 2.5 ? 0.025 : st > 2.5 ? 0.03 : 0.05;
      float core = exp(-y * y / (wc * 3.2)) * 0.85, body = exp(-y * y / (st > 0.5 && st < 1.5 ? 0.95 : 0.65)), stk = pow(n2(vec2(v_uv.x * 1.6 - tt * 9.0 + sd, y * 3.2 + sd)), 3.0) * 1.4;   /* (v569: a touch of blur: a softer core, softer streaks) */
      float head = smoothstep(0.7, 1.0, al), tail = smoothstep(0.0, 0.45, al) * (1.0 - smoothstep(0.88, 1.0, al)), fe = 1.0 - smoothstep(0.5, 1.0, ay);
      L = (WH * core * (0.75 + 0.9 * head) + col * body * (0.8 + 0.45 * head) + col * stk * body * 0.8 + col * 0.18) * tail * fe;
      if (st > 0.5 && st < 1.5) { float em = step(0.93, h1(floor(vec2(v_uv.x * 6.0 - tt * 4.0, y * 4.0) + sd))) * body; L += mix(col, vec3(1.0, 0.7, 0.3), 0.5) * em * 1.4 * tail; }
      L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    if (v_k < 1191.5) { float pw = v_q.x, sd = v_q.y, x = u.x, y = u.y, ay = abs(y);
      float cw = 0.004 + 0.016 * pw, core = exp(-y * y / cw), sheath = exp(-y * y / (0.05 + 0.1 * pw)), halo = exp(-y * y / 0.4) * 0.35;
      float rip = 0.6 + 0.4 * sin(x * 38.0 - tt * 40.0 + sd), wob = n2(vec2(x * 7.0 - tt * 12.0, sd)) * 0.5 + 0.5, fl = 0.85 + 0.15 * sin(tt * 61.0 + sd) * v_q.z;
      float ends = (1.0 - smoothstep(0.72, 1.0, x)) * smoothstep(-1.0, -0.72, x), muz = exp(-sq((x + 0.8) / 0.06)) * exp(-y * y / 0.3) * 1.4 * smoothstep(-1.0, -0.9, x);   /* (v565: the quad runs a quarter past the muzzle and the tip (beamQ): both feather out inside it) */
      L = (WH * core * 1.4 + col * sheath * rip * 1.1 + col * halo * wob + mix(col, WH, 0.5) * muz) * ends * fl * (1.0 - smoothstep(0.8, 1.0, ay));
      L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    if (v_k < 1192.5) { float pg = clamp(v_q.x, 0.0, 1.0), sd = v_q.y, nr = max(5.0, v_q.z), an = atan(u.y, u.x), eo = 1.0 - sq(1.0 - pg);
      float flash = exp(-r * r / (0.02 + 0.12 * eo)) * (1.0 - pg) * 1.6, ray = pow(abs(sin(an * nr * 0.5 + sd)), 18.0) * (0.6 + 0.4 * n2(vec2(an * 3.0, sd))), rl = 0.25 + 0.75 * eo;
      float rays = ray * smoothstep(rl, rl * 0.3, r) * (1.0 - pg), front = exp(-sq((r - 0.25 - 0.7 * eo) / (0.035 + 0.05 * pg))) * (1.0 - pg) * 0.9;
      L = (WH * flash + mix(col, WH, 0.35) * rays * 1.3 + col * front) * (1.0 - smoothstep(0.88, 1.0, r));
      L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    if (v_k < 1193.5) { float pg = clamp(v_q.x, 0.0, 1.0), sd = v_q.y, an = atan(u.y, u.x), eo = 1.0 - sq(1.0 - pg), fr = 0.15 + 0.8 * eo;
      float front = exp(-sq((r - fr) / (0.04 + 0.06 * pg))) * (1.0 - pg), ck = abs(n2(vec2(an * 9.0 / 6.283 * 6.0 + sd, r * 3.0 + sd)) - 0.5), crack = (1.0 - smoothstep(0.0, 0.05, ck)) * step(r, fr) * (1.0 - pg * 0.8);
      float glo = exp(-r * r / 0.12) * (1.0 - pg) * 0.8, dust = n2(u * 4.0 + sd + vec2(tt * 0.6, 0.0)) * smoothstep(fr, fr * 0.4, r) * (1.0 - pg) * 0.25;
      L = (mix(col, WH, 0.4) * front * 1.2 + col * crack * 1.4 + WH * glo + col * dust) * (1.0 - smoothstep(0.9, 1.0, r));
      L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    if (v_k < 1194.5) { float ch = clamp(v_q.x, 0.0, 1.0), sd = v_q.y, an = atan(u.y, u.x), sp = fract(r * 2.2 + an / 6.283 * 3.0 + tt * 2.5 * (0.5 + ch)), arm = exp(-sq((sp - 0.5) / 0.08));
      vec2 mc = vec2(an * 4.0 + tt * 3.0, r * 9.0 + tt * 8.0) + sd, mf = fract(mc) - 0.5; float mot = step(0.9, h1(floor(mc))) * exp(-dot(mf, mf) / 0.025) * smoothstep(1.0, 0.3, r),   /* (v565: round, soft motes, not cells) */ core = exp(-r * r / (0.008 + 0.06 * ch * ch)) * (0.4 + 1.2 * ch);
      float ap = exp(-sq((r - (0.7 - 0.45 * ch)) / 0.03)) * 0.7;
      L = (WH * core + col * arm * smoothstep(1.0, 0.15, r) * 0.6 * ch + col * mot * 0.9 + col * ap) * (1.0 - smoothstep(0.85, 1.0, r));
      L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    if (v_k < 1195.5) { float pg = clamp(v_q.x, 0.0, 1.0), d1 = abs(u.x - u.y) * 0.7071, d2 = abs(u.x + u.y) * 0.7071, len = 1.0 - smoothstep(0.6, 1.0, r);
      float s1 = exp(-d1 * d1 / (0.002 + 0.01 * pg)), s2 = exp(-d2 * d2 / (0.002 + 0.01 * pg)), gl2 = exp(-(d1 * d1 + 0.0) / 0.03) + exp(-d2 * d2 / 0.03), glint = exp(-r * r / 0.01) * 2.0;
      L = (WH * (s1 + s2) * 1.2 + col * gl2 * 0.5 + WH * glint * (1.0 - pg)) * len * (1.0 - pg);
      L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    if (v_k < 1196.5) { float pg = clamp(v_q.x, 0.0, 1.0), sd = v_q.y, x = u.x, y = u.y, hx = -1.0 + 2.0 * min(1.0, pg * 1.6), behind = smoothstep(hx - 1.6, hx, x) * (1.0 - smoothstep(hx - 0.05, hx + 0.12, x));
      float ph = x * 7.0 - tt * 22.0 + sd, h1y = sin(ph) * 0.42, h2y = sin(ph + 3.1416) * 0.42, hel = (exp(-sq((y - h1y) / 0.17)) + exp(-sq((y - h2y) / 0.17))) * 1.05, core = exp(-y * y / 0.075) * 1.15 + exp(-y * y / 0.35) * 0.3;   /* (v569: softened) */
      float tip = exp(-sq((x - hx) / 0.09)) * exp(-y * y / 0.25) * 1.6, fade = 1.0 - pg * 0.7, ends = smoothstep(-1.0, -0.7, x) * (1.0 - smoothstep(0.85, 1.0, x));   /* (v562 WP: both ends feathered: no hard crop at the pet) */
      L = (col * hel * 0.8 * behind + WH * core * behind * 0.9 + mix(col, WH, 0.5) * tip) * fade * ends * (1.0 - smoothstep(0.75, 1.0, abs(y)));
      L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    /* 1197 / 1198 an element's spike (Spike Bloom, 20b3 ESPIKE): the quad upright over it (uv.y -1 its tip .. 1 its foot); v_q.x seed, v_q.y lean (-1..1 of
       its half width), v_q.z glass (1) or solid (0). 1197 its body (laid over: a lit face and a shaded face meeting on the front edge, grain, an ink
       outline; v_c the element's mid colour), 1198 its light (the bright front edge, a rim on the shaded side, a glint at the tip, a glow in glass;
       v_c the element's glow). 1199 a rock chip (laid over: a faceted chip, lit from the upper left, inked; v_q.x seed). 1200 a ground scar (laid over:
       a crater, cracks running out, fading; v_q.x seed) */
    float sl = v_q.y, sT = clamp((u.y + 0.85) / 1.75, 0.0, 1.0), sC = sl * (1.0 - sT), sHW = 0.9 * sT, sD = sHW - abs(u.x - sC), sF = mix(sl, 0.08, sT);
    if (v_k < 1197.5) { float A = smoothstep(0.0, 0.035, sD) * (1.0 - smoothstep(0.93, 1.0, u.y)); if (A < 0.003) { gl_FragColor = vec4(0.0); return; }
      float gr = n2(vec2(u.x * 5.0, u.y * 11.0) + v_q.x) * 0.2 + 0.9; vec3 lit = mix(col / max(max(col.r, col.g), max(col.b, 0.05)) * 0.85, vec3(1.0), 0.2) * (0.86 + 0.18 * (1.0 - sT)), drk = col * 0.42;
      vec3 c = (u.x < sF ? lit : drk) * gr; float ink = 1.0 - smoothstep(0.035, 0.08, sD); c = mix(c, vec3(0.17, 0.14, 0.2), ink * 0.85);
      A *= v_q.z > 0.5 ? mix(0.78, 1.0, ink) : 1.0; A *= v_c.a; gl_FragColor = vec4(c * A, A); return; }
    if (v_k < 1198.5) { float ins = smoothstep(0.0, 0.03, sD), edge = exp(-sq((u.x - sF) / 0.06)) * ins * (0.4 + 0.6 * (1.0 - sT)), rim = exp(-sq(sD / 0.05)) * step(sF, u.x) * 0.9;
      float glint = exp(-(sq(u.x - sl * 0.95) + sq(u.y + 0.8)) / 0.012) * (0.7 + 0.3 * sin(tt * 9.0 + v_q.x)), inner = v_q.z > 0.5 ? ins * exp(-sq((u.y - 0.1) / 0.5)) * 0.35 : 0.0;
      L = (WH * edge + col * rim + WH * glint * 1.4 + col * inner) * (1.0 - smoothstep(0.93, 1.0, u.y)); L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    if (v_k < 1199.5) { float an = atan(u.y, u.x) + v_q.y, se = floor((an + 3.1416) / 6.2832 * 6.0), fa = fract((an + 3.1416) / 6.2832 * 6.0), r0 = 0.62 + 0.3 * h1(vec2(se, v_q.x)), r1 = 0.62 + 0.3 * h1(vec2(mod(se + 1.0, 6.0), v_q.x)), rr = mix(r0, r1, fa);
      float d = rr - r, A = smoothstep(0.0, 0.06, d); if (A < 0.003) { gl_FragColor = vec4(0.0); return; }
      float lt = clamp(0.55 - 0.45 * (u.x + u.y) * 0.7 + 0.25 * h1(vec2(se, v_q.x + 3.0)), 0.2, 1.1); vec3 c = col * lt; c = mix(c, vec3(0.17, 0.14, 0.2), 1.0 - smoothstep(0.06, 0.16, d));
      A *= v_c.a; gl_FragColor = vec4(c * A, A); return; }
    { float an = atan(u.y, u.x), sd = v_q.x, cr = exp(-r * r / 0.07), sec = 6.2832 / 7.0, id = floor((an + 3.1416) / sec), ac = -3.1416 + (id + 0.5) * sec + (h1(vec2(id, sd)) - 0.5) * sec * 0.5 + (n2(vec2(r * 7.0, id * 3.1 + sd)) - 0.5) * 0.45, ln = 0.55 + 0.4 * h1(vec2(id, sd + 1.0));
      float ab = ac + (h1(vec2(id, sd + 2.0)) - 0.5) * 0.9, crack = (1.0 - smoothstep(0.01, 0.035 * (1.2 - r), abs(an - ac) * r)) * (1.0 - smoothstep(ln * 0.7, ln, r)) * smoothstep(0.12, 0.2, r);
      crack = max(crack, (1.0 - smoothstep(0.008, 0.022, abs(an - ab) * r)) * smoothstep(ln * 0.45, ln * 0.5, r) * (1.0 - smoothstep(ln * 0.75, ln * 0.95, r)) * step(0.5, h1(vec2(id, sd + 3.0))));
      float rim = exp(-sq((r - 0.3) / 0.06)) * 0.35, A = clamp(cr * 0.7 + crack * 0.8 + rim, 0.0, 0.85) * (1.0 - smoothstep(0.85, 1.0, r)) * v_c.a;
      vec3 c = col * (0.7 + 0.3 * n2(u * 6.0 + sd)); gl_FragColor = vec4(c * A, A); return; } }   /*</WP-FX v562 WP>*/
  /*<AK-FX kinds 1320..1339 (v606 AK: 20b5b ANKLETS_RT, the Anklets' finisher and blasts). A standalone block before the chain (always returns); all
     added light except 1322 (laid over); every edge feathered. v_c the colour (the element's or the set's light), v_c.a its strength.
     1320 the fire hoop's rim, ONE strip a half (Q.lstrip: uv.x along in units, uv.y across; v_q.x seed): one continuous incandescent band, a white-gold
     core, rolling fbm flame licking out, embers. 1321 the shooting star's wake (Q.lstrip; v_q.x element 0 fire, 1 water, 2 ice, 3 wind, 4 earth,
     5 thunder, 6 light, 7 dark + seed / 100; v_q.y the share 0 tail .. 1 head): each element's own body (flame, bow-wave foam ribbons, prismatic
     bands, a mint corkscrew, an ochre dust shell, branching gold filaments, a rose comet with wing light, a lilac-rimmed shadow). 1322 the dark
     element's core (laid over: a black-violet blob). 1323 the star's head (u.x along the flight; v_q.x element): a white-hot core and its flare
     (Light: two wings of light; Thunder: forks; Fire: a flame tongue; Water: a bow wave; Dark: a lilac rim). 1324 a fracture's luminous seam
     (uv.x -1..1 along, uv.y across; v_q.x glow 0..1, v_q.y seed): a jagged molten crack, its glow, embers. 1325 a shockwave (uv the unit
     disc squashed to the floor; v_q.x progress, v_q.y seed): a double front, a refraction band, glints. 1326 a beam core (uv.x -1 the ring's
     aperture .. 1 the target; v_q.x charge, v_q.y seed): a white core, a twisting energy sheath, a muzzle flare, an impact flare. 1327 an
     explosion (uv disc; v_q.x progress, v_q.y seed): a billowing elemental fireball with a white heart and a ring of light. 1328 a heart spark.
     1329 a shadow feather. 1330 a mint leaf. 1331 a prismatic ice splinter. 1332 a lightning fork's segment (uv.x along; v_q.y seed). 1333 a lotus
     petal (u.y -1 its base .. 1 its tip; v_q.x how far it has peeled). 1334 Asteria's astrolabe (uv disc; v_q.x opening 0..1, v_q.y turn): engraved
     rings, ticks, a star chart, four violet stars. 1335 a four-pointed star / lens (v_q.x flare)>*/
  if (v_k > 1319.5 && v_k < 1339.5) { float tt = u_t; vec3 WH = vec3(1.0, 0.98, 0.94), L = vec3(0.0); float ay = abs(u.y);
    if (v_k < 1320.5) { float x = v_uv.x, y = u.y, sd = v_q.x * 13.0;
      float nf = fbm(vec2(x * 2.4 - tt * 1.2 + sd, y * 1.8 - tt * 2.8)), nb = n2(vec2(x * 7.0 + tt * 3.5, y * 5.0 + sd));
      float core = exp(-y * y / 0.045), body = exp(-y * y / 0.3), tong = smoothstep(0.4, 0.95, nf + 0.3 * (1.0 - ay)) * (1.0 - smoothstep(0.5, 1.0, ay));
      float heat = core * 0.78 + body * (0.3 + 0.42 * nf) + tong * 0.45 + nb * body * 0.12;
      vec3 c = ramp(heat) * 1.05 + vec3(1.0, 0.8, 0.4) * core * 0.3 + vec3(1.0, 0.5, 0.12) * body * 0.22;   /* (orange-gold, a thin white-gold core: never a white band) */
      float em = step(0.965, h1(floor(vec2(x * 9.0 - tt * 5.0, y * 5.0 + tt * 2.0) + sd))) * (1.0 - smoothstep(0.4, 1.0, ay));
      L = (c + vec3(1.0, 0.75, 0.35) * em) * (1.0 - smoothstep(0.82, 1.0, ay));
      L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    if (v_k < 1321.5) { float el = floor(v_q.x + 0.01), sd = fract(v_q.x) * 100.0, hd = clamp(v_q.y, 0.0, 1.0), x = v_uv.x, y = u.y * 1.45; ay = abs(y);   /* (v618: the strip is laid 1.45x the comet's half-width; the comet is drawn in y = 1.45 uv.y and feathers out to the strip's edge) */
      float core = exp(-y * y / (0.012 + 0.03 * hd)) * (0.35 + 0.55 * hd), body = exp(-y * y / (0.18 + 0.2 * hd)), halo = exp(-y * y / 0.7) * 0.25, tail = smoothstep(0.0, 0.35, hd);
      vec3 c = WH * core + col * body * 0.85 + col * halo;
      if (el < 0.5) { float f = fbm(vec2(x * 3.0 + tt * 6.0, y * 2.2 + sd)); c = ramp(core * 1.1 + body * (0.35 + 0.6 * f)) * 1.3 + WH * core * 0.5; vec2 cq = vec2(x * 8.0 + tt * 9.0, y * 6.0) + sd, fq = fract(cq) - 0.5; c += vec3(1.0, 0.6, 0.2) * step(0.95, h1(floor(cq))) * exp(-dot(fq, fq) / 0.09) * body; }
      else if (el < 1.5) { float h1y = sin(x * 5.0 - tt * 9.0 + sd) * 0.55, h2y = sin(x * 5.0 - tt * 9.0 + sd + 3.14) * 0.55, rib = exp(-sq((y - h1y) / 0.13)) + exp(-sq((y - h2y) / 0.13)); float fo = smoothstep(0.55, 0.9, n2(vec2(x * 9.0 - tt * 7.0, y * 7.0 + sd))) * body; c += WH * rib * 0.7 + WH * fo * 0.6; }
      else if (el < 2.5) { float bnd = fract(x * 1.2 - tt * 0.6 + y * 0.2); vec3 pr = 0.5 + 0.5 * cos(6.283 * (bnd + vec3(0.0, 0.33, 0.67))); c = mix(c, c * 0.6 + pr * 0.6, 0.45 * body); c += WH * pow(abs(sin(x * 11.0 + sd)), 30.0) * body * 0.8; }
      else if (el < 3.5) { float ph = x * 6.5 - tt * 14.0 + sd, h1y = sin(ph) * 0.6, h2y = sin(ph + 3.14) * 0.6, hel = exp(-sq((y - h1y) / 0.09)) + exp(-sq((y - h2y) / 0.09)); c += vec3(0.75, 1.0, 0.85) * hel * 0.8; vec2 cq = vec2(x * 6.0 - tt * 8.0, y * 4.0) + sd, fq = fract(cq) - 0.5; c += col * step(0.94, h1(floor(cq))) * exp(-dot(fq, fq) / 0.09) * 0.9 * (body + halo); }
      else if (el < 4.5) { vec2 cq = vec2(x * 10.0 - tt * 4.0, y * 8.0) + sd, fq = fract(cq) - 0.5; float ch = step(0.88, h1(floor(cq))) * exp(-dot(fq, fq) / 0.09); c = col * (body * 0.9 + halo) + vec3(1.0, 0.92, 0.7) * core + vec3(0.55, 0.4, 0.25) * ch * body * 0.8; c += col * n2(vec2(x * 4.0, y * 6.0 + tt * 3.0)) * halo * 0.8; }
      else if (el < 5.5) { float f1 = abs(fbm(vec2(x * 2.8 - tt * 3.0, y * 1.4 + sd)) - 0.5), f2 = abs(fbm(vec2(x * 3.6 + sd, y * 2.2 - tt * 4.0)) - 0.5), fil = exp(-f1 * f1 / 0.0009) + exp(-f2 * f2 / 0.0006) * 0.7; c = vec3(1.0, 0.98, 0.85) * core * 1.2 + vec3(1.0, 0.78, 0.18) * body * 0.9 + vec3(1.0, 0.85, 0.3) * fil * (0.4 * exp(-y * y / 0.9) + body) + vec3(1.0, 0.7, 0.1) * halo; }
      else if (el < 6.5) { float wing = exp(-sq((ay - 0.55) / 0.25)) * smoothstep(0.5, 0.95, hd) * 0.6; c = WH * core + col * body * 0.9 + mix(col, WH, 0.5) * wing + col * halo; vec2 hc = fract(vec2(x * 3.0 - tt * 2.0, y * 2.0 + 0.5) + sd) - 0.5; hc.y = -hc.y + 0.05; float hx = abs(hc.x) * 1.3, hk = hc.y - sqrt(hx) * 0.5, hs = hx * hx + hk * hk; c += vec3(1.0, 0.6, 0.8) * step(0.7, h1(floor(vec2(x * 3.0 - tt * 2.0, y * 2.0 + 0.5) + sd))) * exp(-hs / 0.02) * 1.2 * min(1.0, body + 2.0 * halo); }
      else { float rim = exp(-sq((ay - 0.62) / 0.14)), fe = smoothstep(0.6, 0.85, n2(vec2(x * 6.0 - tt * 5.0, y * 3.0 + sd))) * body; c = vec3(0.85, 0.65, 1.0) * rim * 0.9 * (0.5 + hd) + col * fe * 0.5 + vec3(0.6, 0.4, 0.9) * halo * 0.6; }
      L = c * tail * (1.0 - smoothstep(0.6, 1.0, abs(u.y)));
      L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    if (v_k < 1322.5) { float rr = length(u), A = (1.0 - smoothstep(0.3, 1.0, rr)) * 0.85 * v_c.a; vec3 c = mix(vec3(0.07, 0.02, 0.12), col * 0.25, smoothstep(0.0, 0.8, rr)); gl_FragColor = vec4(c * A, A); return; }
    if (v_k < 1323.5) { vec2 uh = u * 1.35; float el = floor(v_q.x + 0.01), rr = length(uh), x = uh.x, y = uh.y, rq = length(u);   /* (v618: the quad is laid 1.35x the head's size; the head drawn in uh = 1.35 u feathers out to the quad's edge) */
      float core = exp(-rr * rr / 0.015) * 1.0, glo = exp(-rr * rr / 0.18) * 0.6, back = exp(-y * y / 0.06) * smoothstep(0.3, -0.9, x) * smoothstep(-1.0, -0.6, x) * 0.6;
      vec3 c = WH * core + col * glo + col * back;
      if (el > 5.5 && el < 6.5) { float w1 = exp(-sq((y - 0.45 - 0.25 * x) / 0.12) - sq((x + 0.35) / 0.4)), w2 = exp(-sq((y + 0.45 + 0.25 * x) / 0.12) - sq((x + 0.35) / 0.4)); c += mix(col, WH, 0.4) * (w1 + w2) * 0.9; }
      else if (el > 4.5 && el < 5.5) { float an = atan(y, x), fk = pow(abs(sin(an * 3.0 + tt * 20.0)), 24.0) * smoothstep(0.9, 0.2, rr); c += vec3(1.0, 0.85, 0.3) * fk * 1.2; }
      else if (el < 0.5) { c += ramp(exp(-y * y / 0.08) * smoothstep(0.4, -1.0, x) * (0.6 + 0.6 * n2(vec2(x * 6.0 + tt * 10.0, y * 5.0)))) * 1.1; }
      else if (el > 0.5 && el < 1.5) { float bw = exp(-sq((rr - 0.55 - 0.1 * sin(tt * 9.0)) / 0.06)) * smoothstep(-0.2, 0.6, x); c += WH * bw * 0.9; }
      else if (el > 6.5) { c = vec3(0.85, 0.65, 1.0) * exp(-sq((rr - 0.42) / 0.09)) * 1.2 + col * glo * 0.6; }
      L = c * (1.0 - smoothstep(0.52, 1.0, rq)); L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    if (v_k < 1324.5) { float gw = clamp(v_q.x, 0.0, 1.0), sd = v_q.y, x = u.x, y = u.y + (n2(vec2(x * 4.0 + sd, sd)) - 0.5) * 0.5;
      float seam = exp(-y * y / (0.006 + 0.01 * gw)), glo = exp(-y * y / (0.12 + 0.2 * gw)) * 0.7, ends = smoothstep(-1.0, -0.6, x) * (1.0 - smoothstep(0.6, 1.0, x));
      float em = step(0.93, h1(floor(vec2(x * 7.0, y * 4.0 - tt * 3.0) + sd))) * glo;
      L = (mix(col, WH, 0.65) * seam * 1.4 + col * glo + mix(col, WH, 0.4) * em) * gw * ends * (1.0 - smoothstep(0.8, 1.0, ay));
      L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    if (v_k < 1325.5) { float pg = clamp(v_q.x, 0.0, 1.0), sd = v_q.y, rr = length(u), eo = 1.0 - sq(1.0 - pg), fr = 0.1 + 0.85 * eo;
      float f1 = exp(-sq((rr - fr) / (0.03 + 0.05 * pg))), f2 = exp(-sq((rr - fr * 0.78) / 0.025)) * 0.5, band = smoothstep(fr - 0.25, fr, rr) * (1.0 - smoothstep(fr, fr + 0.02, rr)) * 0.25, gl2 = step(0.97, h1(floor(vec2(atan(u.y, u.x) * 6.0, rr * 10.0) + sd))) * smoothstep(fr, fr - 0.2, rr);
      L = (mix(col, WH, 0.5) * f1 * 1.3 + col * f2 + col * band + WH * gl2 * 0.8) * (1.0 - pg) * (1.0 - smoothstep(0.9, 1.0, rr));
      L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    if (v_k < 1326.5) { float pw = clamp(v_q.x, 0.0, 1.0), sd = v_q.y, x = u.x, y = u.y, ends = smoothstep(-1.0, -0.8, x) * (1.0 - smoothstep(0.8, 1.0, x));
      float core = exp(-y * y / (0.006 + 0.012 * pw)), sheath = exp(-y * y / (0.06 + 0.08 * pw)), halo = exp(-y * y / 0.45) * 0.35, ph = x * 9.0 - tt * 30.0 + sd, tw = exp(-sq((y - sin(ph) * 0.35) / 0.08)) + exp(-sq((y - sin(ph + 3.14) * 0.35) / 0.08));
      float muz = exp(-sq((x + 0.8) / 0.07)) * exp(-y * y / 0.25) * 1.5, imp = exp(-sq((x - 0.8) / 0.08)) * exp(-y * y / 0.35) * 1.3;
      L = (WH * core * 1.5 + col * sheath * 1.0 + mix(col, WH, 0.3) * tw * 0.55 * sheath + col * halo + mix(col, WH, 0.5) * (muz + imp)) * ends * (1.0 - smoothstep(0.85, 1.0, ay));
      L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    if (v_k < 1327.5) { float pg = clamp(v_q.x, 0.0, 1.0), sd = v_q.y, rr = length(u), eo = 1.0 - sq(1.0 - pg), R0 = 0.25 + 0.6 * eo, f = fbm(u * 3.0 + sd + vec2(0.0, -tt * 1.5));
      float ball = smoothstep(R0, R0 * 0.3, rr + (f - 0.5) * 0.35) * (1.0 - pg * 0.85), heart = exp(-rr * rr / (0.02 + 0.08 * (1.0 - pg))) * (1.0 - pg) * 1.5, ring2 = exp(-sq((rr - R0 * 1.1) / 0.04)) * (1.0 - pg) * 0.7;
      L = (eramp(ball * (0.5 + 0.4 * f), col) * 0.85 + WH * heart * 0.6 + col * ring2) * (1.0 - smoothstep(0.9, 1.0, rr));   /* (an elemental fireball, never a white-out) */
      L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    if (v_k < 1328.5) { vec2 p = u * 1.25; p.y = -p.y + 0.15; float hx = abs(p.x), hk = p.y - sqrt(hx) * 0.55, d = hx * hx + hk * hk; float A = exp(-max(0.0, d - 0.2) / 0.01), gl3 = exp(-d / 0.35) * 0.4;
      L = (mix(col, WH, 0.35) * A + col * gl3) * (1.0 - smoothstep(0.8, 1.0, length(u))); L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    if (v_k < 1329.5) { float x = u.x, y = u.y, w = 0.32 * (1.0 - x * x), vane = smoothstep(w, w * 0.7, ay) * (1.0 - smoothstep(0.85, 1.0, abs(x))), barb = 0.6 + 0.4 * sin(x * 30.0 + sign(y) * 4.0), rim = smoothstep(w * 0.6, w, ay) * vane;
      L = (vec3(0.18, 0.08, 0.3) * vane * barb + vec3(0.85, 0.65, 1.0) * rim * 1.2 + WH * exp(-y * y / 0.002) * 0.4 * vane); L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    if (v_k < 1330.5) { float x = u.x, y = u.y, w = 0.42 * sqrt(max(0.0, 1.0 - x * x)), lf = smoothstep(w, w * 0.8, ay), vein = exp(-y * y / 0.003) * lf;
      L = (col * lf * 0.8 + WH * vein * 0.5 + col * exp(-(x * x + y * y) / 0.5) * 0.2) * (1.0 - smoothstep(0.85, 1.0, length(u))); L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    if (v_k < 1331.5) { float x = u.x, y = u.y, w = 0.28 * (1.0 - abs(x)), sh = smoothstep(w, w * 0.6, ay) * step(abs(x), 1.0), edge = exp(-sq((ay - w * 0.8) / 0.03)) * sh; vec3 pr = 0.5 + 0.5 * cos(6.283 * (x * 0.6 + tt * 0.4 + vec3(0.0, 0.33, 0.67)));
      L = (mix(col, WH, 0.6) * sh * 0.7 + pr * edge * 0.9 + WH * exp(-y * y / 0.002) * sh * 0.6); L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    if (v_k < 1332.5) { float x = u.x, sd = v_q.y, y = u.y + (fbm(vec2(x * 3.0 + sd, tt * 4.0)) - 0.5) * 0.9, core = exp(-y * y / 0.004), glo = exp(-y * y / 0.08) * 0.6, ends = smoothstep(-1.0, -0.5, x) * (1.0 - smoothstep(0.5, 1.0, x));
      L = (WH * core * 1.4 + col * glo) * ends * (0.75 + 0.25 * sin(tt * 47.0 + sd)); L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    if (v_k < 1333.5) { float pe = clamp(v_q.x, 0.0, 1.0), x = u.x, y = u.y, w = 0.55 * sqrt(max(0.0, 1.0 - sq(y * 0.9 - 0.05))) * (0.4 + 0.6 * smoothstep(-1.0, 0.2, y)), A = smoothstep(w, w * 0.85, abs(x)) * (1.0 - smoothstep(0.85, 1.0, abs(y)));
      vec3 c = mix(vec3(0.9, 0.12, 0.22), vec3(1.0, 0.5, 0.58), smoothstep(-1.0, 0.8, y)) * A * 0.85 + vec3(1.0, 0.78, 0.3) * exp(-sq((abs(x) - w * 0.92) / 0.035)) * A * 0.9;
      L = c * (1.0 - pe * 0.6); L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    if (v_k < 1334.5) { float op = clamp(v_q.x, 0.0, 1.0), tn = v_q.y, rr = length(u), an = atan(u.y, u.x) + tn;
      float r1 = exp(-sq((rr - 0.9) / 0.018)), r2 = exp(-sq((rr - 0.72 * op - 0.1) / 0.015)), r3 = exp(-sq((rr - 0.45 * op) / 0.012)), tk = step(0.92, fract(an / 6.283 * 36.0)) * smoothstep(0.78, 0.82, rr) * (1.0 - smoothstep(0.88, 0.9, rr));
      float ax = exp(-sq(sin(an * 2.0) * rr / 0.012)) * step(rr, 0.88) * op * 0.6, sc = step(0.985, h1(floor(u * 24.0))) * step(rr, 0.7) * op;
      vec2 sp = vec2(cos(an), sin(an)) * rr; float st4 = 0.0; for (int i = 0; i < 4; i++) { float a4 = float(i) * 1.5708 + tn * 2.0; vec2 c4 = vec2(cos(a4), sin(a4)) * 0.9 * op; vec2 d4 = u - c4; float s4 = abs(d4.x) * abs(d4.y); st4 += exp(-dot(d4, d4) / 0.004) + exp(-s4 / 0.0004) * exp(-dot(d4, d4) / 0.03); }
      L = (vec3(1.0, 0.85, 0.45) * (r1 + r2 + r3 + tk) * 0.9 + vec3(1.0, 0.85, 0.45) * ax + WH * sc + vec3(0.75, 0.55, 1.0) * st4 * 1.3) * (1.0 - smoothstep(0.93, 1.0, rr));
      L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    { float fl = clamp(v_q.x, 0.0, 2.0), x = abs(u.x), y = abs(u.y), st = exp(-x * y / 0.0025) * exp(-(x + y) / (0.25 + 0.2 * fl)), gl4 = exp(-(x * x + y * y) / 0.05) * 1.2;
      L = (WH * st * 1.4 + col * gl4 + col * exp(-(x * x + y * y) / 0.4) * 0.3 * fl) * (1.0 - smoothstep(0.85, 1.0, length(u))); L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; } }   /*</AK-FX v606 AK>*/
  /*<MI-FX kinds 1340..1353 (v613 MI: 20gc-michael-fx.js MICH_FX for 20ga / 20gb, Michael the Crown of Heaven's golden Thunder). A standalone block before the chain
     (always returns); all added light except 1344 (storm clouds) and 1347 (a metallic crown ring), laid over. Gold only: white-hot cores, golden sheaths, amber
     sparks; never purple, blue or pink, never flame. The kinds in the air keep the pet's face clear (pk). v_c.a the strength.
     1340 a lightning bolt, ONE quad along it (uv.x -1 its start .. 1 its end, uv.y across in half-widths; v_q.x seed, re-seeded by the caller several times a
     second; v_q.y floor the quad's aspect (length / half-width), fract the core's width in half-widths; v_q.z floor the forks 0..8, fract x 10 the style: 0 a
     strike, 1 a thin chain arc, 2 colossal, 3 a fine filament): a jagged channel of layered noise pinned at both ends, its thickness varying along it, a white-hot
     core in a golden sheath and halo, a filament twisting round it, the forks (each a jagged line drifting off to one side and thinning out, with a sub-fork),
     sharp temporal pulses. 1341 an electrical shockwave (uv disc, squashed by the caller; v_q.x progress, v_q.y seed, v_q.z 0 a floor ring, 1 a spherical shell):
     a jagged white-gold front, its glow, radial energy streaks in its wake, short forks thrown out of the front, a refracting band. 1342 ground fractures (uv disc
     on the floor; v_q.x how far they have run, v_q.y seed): Tiamat's branching discharge (tmBr) in gold, flickering. 1343 a crescent blade of lightning (uv disc,
     the arc of radius 0.8, its head at angle 0, its tail round toward -v; v_q.x span (rad), v_q.y seed, v_q.z thickness): a white-hot edge, a golden body,
     crackling filaments, a fraying tail. 1344 storm clouds (laid over; a quad far larger than the view, centred on the eye; v_c.a darkness, v_q.x a lightning
     flash, v_q.y swirl (rad), v_q.z seed): two layers of domain-warped fbm turning round the eye, dark slate-umber with lit rims, golden light from inside.
     1345 compressed plasma (uv disc, the sphere 0.74 of it; v_q.x seed, v_q.y compression): roiling fbm3, a white-hot heart, a bright golden limb, ridged
     lightning crawling over it, arcs leaping off it. 1346 an electrical field on the floor (uv disc; v_q.x seed, v_q.y build-up): engraved rings turning, a
     lattice of charge, ground arcs. 1347 a metallic crown ring (laid over, polished gold; uv disc squashed by its tilt; v_q.x turn, v_q.y fract lit + 10 x the
     node count, v_q.z thickness): a bevelled band, engraved inscriptions turning round it, a moving highlight, glowing nodes. 1348 a pillar of lightning (uv.x
     across, uv.y -1 its top .. 1 its foot; v_q.x seed, v_q.y progress): a turbulent white-hot column in a golden sheath, filaments spiralling up it, forks off
     its sides, a blooming foot. 1349 a spectral electrical ellipsoid (uv disc; v_q.x seed, v_q.y heat): a fresnel rim, filaments crawling inside, a faint body.
     1353 an electrical aura over armour (uv disc; v_q.x seed, v_q.y intensity): arcs crawling over an ellipsoid, flashes at its joints>*/
  if (v_k > 1339.5 && v_k < 1379.5) { float tt = u_t; vec3 WH = vec3(1.0, 0.985, 0.93), GD = vec3(1.0, 0.79, 0.22), AM = vec3(1.0, 0.62, 0.14), L = vec3(0.0); float ay = abs(u.y), rr = length(u);
    if (v_k < 1340.5) { float sd = v_q.x, asp = max(1.0, floor(v_q.y + 0.001)), wr = max(0.004, fract(v_q.y)), nb = floor(v_q.z + 0.01), sty = floor(fract(v_q.z) * 10.0 + 0.5);
      float x = u.x * 0.5 + 0.5, X = x * asp, amp = sty < 0.5 ? 0.85 : sty < 1.5 ? 0.6 : sty < 2.5 ? 1.0 : 0.45, pin = sqrt(max(0.0, sin(3.14159 * clamp(x, 0.0, 1.0))));
      float p = (n2(vec2(X * 1.3 + sd, sd * 0.37)) - 0.5) * 0.62 + (n2(vec2(X * 3.1 + sd * 1.7, 3.1)) - 0.5) * 0.3 + (n2(vec2(X * 7.3 + sd * 2.3, 7.7)) - 0.5) * 0.14 + (n2(vec2(X * 17.0 + sd * 3.1, 1.9)) - 0.5) * 0.06;
      float y0 = p * pin * amp, d = abs(u.y - y0), wv = wr * (0.65 + 0.7 * n2(vec2(X * 0.8 + sd * 5.0, 2.0))) * (0.45 + 0.55 * pin);
      float core = exp(-sq(d / (wv * 0.5))), body = exp(-sq(d / (wv * 1.6))), halo = exp(-d / (wv * 6.0 + 0.02)) * 0.45;
      float f1 = y0 + (n2(vec2(X * 3.6 - tt * 4.0, sd + 11.0)) - 0.5) * (wv * 7.0 + 0.04) * pin, fil = exp(-sq((u.y - f1) / (wv * 0.32 + 0.004))) * 0.55 * pin;
      float br = 0.0, brg = 0.0;
      for (int i = 0; i < 8; i++) { float fi = float(i); if (fi >= nb) break;
        float h = h1(vec2(fi * 7.13 + 1.0, sd)), h2 = h1(vec2(fi * 3.71 + 5.0, sd + 1.7)), s0 = 0.08 + 0.74 * h, S0 = s0 * asp, Lb = asp * (0.1 + 0.2 * h2) * (sty > 2.5 ? 0.6 : 1.0), xb = X - S0;
        if (xb < 0.0 || xb > Lb) continue;
        float pS = (n2(vec2(S0 * 1.3 + sd, sd * 0.37)) - 0.5) * 0.62 + (n2(vec2(S0 * 3.1 + sd * 1.7, 3.1)) - 0.5) * 0.3 + (n2(vec2(S0 * 7.3 + sd * 2.3, 7.7)) - 0.5) * 0.14;
        float yS = pS * sqrt(max(0.0, sin(3.14159 * s0))) * amp, sg = h2 > 0.5 ? 1.0 : -1.0, kk = sg * (0.3 + 0.45 * fract(h * 7.0)), ub = xb / Lb;
        float yb = yS + kk * xb + (n2(vec2(xb * 4.0 + fi * 9.0, sd + fi)) - 0.5) * 0.35 * ub, wb = wv * 0.55 * (1.0 - ub) + 0.002, db = abs(u.y - yb);
        br = max(br, exp(-sq(db / wb)) * (1.0 - ub * 0.5)); brg = max(brg, exp(-db / (wb * 5.0)) * (1.0 - ub));
        float xs = xb - Lb * 0.45; if (xs > 0.0 && xs < Lb * 0.4) { float us = xs / (Lb * 0.4), ys = yS + kk * Lb * 0.45 - kk * 0.6 * xs + (n2(vec2(xs * 6.0, fi * 3.0 + sd)) - 0.5) * 0.25 * us, ws = wv * 0.3 * (1.0 - us) + 0.0015, ds = abs(u.y - ys); br = max(br, exp(-sq(ds / ws)) * 0.8); brg = max(brg, exp(-ds / (ws * 5.0)) * (1.0 - us) * 0.6); } }
      float pul = 0.72 + 0.28 * step(0.3, h1(vec2(floor(tt * 26.0), sd))), ends = 1.0 - smoothstep(0.93, 1.0, abs(u.x));
      L = (WH * (core * 1.7 + br * 1.1) + mix(GD, WH, 0.35) * (body * 0.95 + fil) + GD * (halo * 0.7 + brg * 0.55)) * pul * ends * (1.0 - smoothstep(0.85, 1.0, ay)) * pk;
      L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    if (v_k < 1341.5) { float pg = clamp(v_q.x, 0.0, 1.0), sd = v_q.y, sph = v_q.z, an = atan(u.y, u.x), eo = 1.0 - sq(1.0 - pg) * (1.0 - pg), fr = 0.06 + 0.84 * eo;
      float jag = (n2(vec2(an * 5.0 + sd, tt * 9.0)) - 0.5) * 0.06 + (n2(vec2(an * 19.0 - sd, tt * 17.0)) - 0.5) * 0.03, dd = rr - fr - jag * (0.4 + pg);
      float front = exp(-sq(dd / (0.01 + 0.018 * pg))), glo = exp(-sq(dd / (0.06 + 0.07 * pg))) * (sph > 0.5 ? 0.3 : 0.55), wake = smoothstep(fr - 0.32, fr, rr) * (1.0 - smoothstep(fr - 0.01, fr + 0.01, rr)) * (sph > 0.5 ? 0.08 : 0.2);
      float stk = pow(abs(sin(an * 21.0 + sd * 3.0 + n2(vec2(rr * 5.0 - tt * 2.0, an * 2.0)) * 4.0)), 24.0) * smoothstep(fr - 0.28, fr - 0.04, rr) * (1.0 - smoothstep(fr - 0.04, fr, rr));
      float ci = floor((an / 6.2831853 + 0.5) * 48.0), hc = h1(vec2(ci, sd + floor(tt * 14.0))), ca = fract((an / 6.2831853 + 0.5) * 48.0) - 0.5, ln = 0.03 + 0.07 * hc, ou = rr - fr;
      float spk = step(0.62, hc) * exp(-sq((ca + (n2(vec2(ou * 30.0, ci)) - 0.5) * 0.6) / 0.08)) * smoothstep(0.0, 0.01, ou) * (1.0 - smoothstep(ln * 0.5, ln, ou));
      float band = exp(-sq((rr - fr * 0.84) / 0.03)) * 0.18;
      float shell = sph > 0.5 ? (1.0 - smoothstep(fr * 0.98, fr, rr)) * pow(clamp(rr / max(fr, 0.01), 0.0, 1.0), 4.0) * 0.16 * (0.6 + 0.4 * n2(u * 9.0 + tt * 3.0)) : 0.0;
      L = (WH * front * 1.3 + GD * glo + GD * wake + mix(GD, WH, 0.4) * stk * 0.7 + mix(GD, WH, 0.5) * spk * 0.9 + WH * band + GD * shell) * (1.0 - pg * pg) * (1.0 - smoothstep(0.92, 1.0, rr)) * (sph > 0.5 ? pk : 1.0);
      L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    if (v_k < 1342.5) { float gr = clamp(v_q.x, 0.0, 1.0), sd = v_q.y; vec2 b = tmBr(u * 4.0, 4.0 * gr + 0.05, sd, tt); float fk = 0.8 + 0.2 * sin(tt * 37.0 + sd * 5.0);
      L = (mix(GD, WH, 0.6) * b.x * 1.25 + GD * b.y * 0.55 + AM * b.y * 0.15) * fk * (1.0 - smoothstep(0.85, 1.0, rr));
      L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    if (v_k < 1343.5) { float span = max(0.1, v_q.x), sd = v_q.y, th = clamp(v_q.z, 0.02, 0.45), an = atan(u.y, u.x), s = mod(-an + 0.05, 6.2831853) - 0.05, v = s / span;
      float tk = th * (1.0 - 0.75 * clamp(v, 0.0, 1.0)) * smoothstep(-0.05, 0.06, v), dr = (0.8 - rr) / max(tk, 0.004), on = step(v, 1.0) * step(-0.05, v);
      float nz = n2(vec2(s * 9.0 - tt * 6.0, sd)), edge = exp(-sq((dr - 0.05 - 0.15 * nz) / 0.12)) * on, body = smoothstep(1.15, 0.1, dr) * smoothstep(-0.25, 0.1, dr) * on;
      float fl1 = exp(-sq((dr - 0.45 - 0.35 * (n2(vec2(s * 14.0 + tt * 9.0, sd + 3.0)) - 0.5)) / 0.07)) * on * 0.7, halo = exp(-abs(dr - 0.4) * 1.6) * on * 0.35;
      float tail = pow(clamp(1.0 - v, 0.0, 1.0), 1.4), fray = smoothstep(0.55, 0.85, n2(vec2(s * 20.0 - tt * 12.0, dr * 3.0 + sd))) * smoothstep(0.4, 1.0, v) * on;
      L = (WH * edge * 1.6 + mix(GD, WH, 0.3) * body * 0.75 + mix(GD, WH, 0.5) * fl1 + GD * halo + AM * fray * 0.4) * tail * (1.0 - smoothstep(0.93, 1.0, rr)) * pk;
      L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    if (v_k < 1344.5) { float fla = clamp(v_q.x, 0.0, 1.5), sw = v_q.y, sd = v_q.z; vec2 p = u * 3.2; float r0 = length(p), a0 = atan(p.y, p.x) + sw / (0.6 + r0 * 0.5);
      vec2 q = vec2(cos(a0), sin(a0)) * r0, w = vec2(fbm(q * 0.8 + sd), fbm(q * 0.8 + sd + 5.2));
      float d1 = fbm(q * 1.1 + w * 1.6 + vec2(tt * 0.03, sd)), d2 = fbm(q * 2.6 - w + vec2(-tt * 0.05, sd * 0.5)), den = smoothstep(0.32, 0.78, d1 * 0.72 + d2 * 0.38);
      float lit = smoothstep(0.45, 0.9, d2) * fla * exp(-r0 * 0.45), rim = smoothstep(0.5, 0.75, d1) * (1.0 - smoothstep(0.75, 0.95, d1));
      vec3 c = mix(vec3(0.05, 0.045, 0.06), vec3(0.2, 0.17, 0.15), den) + vec3(0.55, 0.42, 0.2) * rim * 0.25 + mix(GD, WH, 0.35) * lit * 0.9 + GD * exp(-r0 * 1.2) * 0.25 * (0.5 + fla);
      float A = v_c.a * (0.35 + 0.6 * den) * (1.0 - smoothstep(0.5, 1.0, abs(u.y))) * (1.0 - smoothstep(0.8, 1.0, abs(u.x)));   /* (a soft edge top and bottom: a bank of cloud, never a box) */
      gl_FragColor = vec4(min(c, vec3(1.0)) * A, A); return; }
    if (v_k < 1345.5) { float sd = v_q.x, cp = clamp(v_q.y, 0.0, 1.0); vec2 p = u / 0.74; float r2 = length(p), ins = step(r2, 1.0), zz = sqrt(max(0.0, 1.0 - r2 * r2));
      float f = fbm3(vec3(p * 2.2, tt * 0.9 + sd) + vec3(0.0, 0.0, zz)), g2 = fbm3(vec3(p * 4.5 + f, tt * 1.7 - sd)), rid = 1.0 - abs(g2 * 2.0 - 1.0), lt = pow(rid, 10.0) * ins;
      float body = ins * (0.35 + 0.65 * f), limb = smoothstep(0.55, 1.0, r2) * ins, heart = exp(-r2 * r2 / (0.08 + 0.1 * (1.0 - cp))), halo = exp(-max(0.0, r2 - 1.0) * 5.0) * (1.0 - ins) * 0.6;
      float an = atan(p.y, p.x), arc = 0.0;
      for (int i = 0; i < 4; i++) { float fi = float(i), aa = h1(vec2(fi, floor(tt * 7.0) + sd)) * 6.2831853, dA = abs(mod(an - aa + 3.14159, 6.2831853) - 3.14159), rl = 1.0 + 0.35 * h1(vec2(fi + 3.0, floor(tt * 7.0)));
        float wig = (n2(vec2(r2 * 9.0, fi + tt * 20.0)) - 0.5) * 0.25; arc = max(arc, exp(-sq((dA + wig) * r2 / 0.03)) * step(1.0, r2) * (1.0 - smoothstep(1.0, rl, r2))); }
      L = (eramp(body * (0.6 + 0.5 * f), GD) * 0.7 + WH * heart * (1.2 + cp) + mix(GD, WH, 0.5) * limb * 0.6 + WH * lt * 1.1 + GD * halo + mix(GD, WH, 0.6) * arc) * (1.0 - smoothstep(0.92, 1.0, rr)) * pk;
      L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    if (v_k < 1346.5) { float sd = v_q.x, bu = clamp(v_q.y, 0.0, 1.0), an = atan(u.y, u.x);
      float r1 = exp(-sq((rr - 0.94) / 0.012)) + exp(-sq((rr - 0.88) / 0.008)) * 0.6, r2 = exp(-sq((rr - 0.62) / 0.01)) * 0.7, r3 = exp(-sq((rr - 0.3) / 0.008)) * 0.5, a1 = an + tt * 0.6, a2 = an - tt * 0.9;
      float tick = step(0.85, fract(a1 / 6.2831853 * 48.0)) * smoothstep(0.88, 0.9, rr) * (1.0 - smoothstep(0.93, 0.94, rr));
      float glyph = step(0.55, h1(vec2(floor(a2 / 6.2831853 * 24.0), sd))) * step(0.3, fract(a2 / 6.2831853 * 24.0)) * smoothstep(0.66, 0.68, rr) * (1.0 - smoothstep(0.76, 0.78, rr)) * 0.6;
      vec2 hx = u * 7.0; float latt = (1.0 - smoothstep(0.0, 0.08, abs(fract(hx.x + 0.5 * hx.y) - 0.5) * abs(fract(hx.y * 1.15) - 0.5))) * 0.12 * (0.6 + 0.4 * sin(tt * 4.0 + rr * 9.0));
      vec2 b = tmBr(u * 3.0, 3.0, sd + floor(tt * 6.0), tt); float fillk = smoothstep(1.0, 0.2, rr) * 0.12 * (0.6 + 0.4 * sin(tt * 5.0 + rr * 12.0));
      L = (WH * r1 * 0.9 + GD * (r2 + r3) + GD * tick * 0.8 + mix(GD, WH, 0.3) * glyph + GD * latt * bu + (mix(GD, WH, 0.6) * b.x + GD * b.y * 0.4) * (0.35 + 0.65 * bu) + GD * fillk) * (1.0 - smoothstep(0.95, 1.0, rr));
      L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    if (v_k < 1347.5) { float tn = v_q.x, lit = fract(v_q.y), nn = max(1.0, floor(v_q.y / 10.0 + 0.001)), th = clamp(v_q.z, 0.05, 1.0), an = atan(u.y, u.x), w = 0.035 + 0.06 * th, rc = 0.96 - w, d = (rr - rc) / w;
      float band = 1.0 - smoothstep(0.82, 1.0, abs(d)); vec3 nrm = normalize(vec3(cos(an) * d * 0.9, sin(an) * d * 0.9, 0.5 + 0.5 * (1.0 - abs(d)))), Ld = normalize(vec3(-0.4, -0.6, 0.7));
      float df = max(dot(nrm, Ld), 0.0), spc = pow(max(dot(reflect(-Ld, nrm), vec3(0.0, 0.0, 1.0)), 0.0), 24.0), aa = an + tn;
      float ins = step(0.5, h1(vec2(floor(aa / 6.2831853 * 64.0), 3.0))) * step(0.25, fract(aa / 6.2831853 * 64.0)) * (1.0 - smoothstep(0.35, 0.5, abs(d))), hl = pow(max(0.0, cos(aa - 0.8)), 6.0);
      vec3 c = (mix(vec3(0.42, 0.27, 0.07), vec3(1.0, 0.82, 0.42), df) + vec3(1.0, 0.96, 0.85) * (spc * 0.8 + hl * 0.35)) * (1.0 - ins * 0.45);
      float na = mod(aa, 6.2831853 / nn) - 3.14159 / nn, nd = length(vec2(na * rc, rr - rc)), node = exp(-sq(nd / (w * 0.9))); vec3 glw = mix(GD, WH, 0.5) * node * (0.25 + 0.95 * lit) * v_c.a;
      float A = band * v_c.a; gl_FragColor = vec4(min(c * A + glw, vec3(1.0)), max(A, min(1.0, max(max(glw.r, glw.g), glw.b)))); return; }
    if (v_k < 1348.5) { float sd = v_q.x, pg = clamp(v_q.y, 0.0, 1.0), x = u.x, yv = u.y * 0.5 + 0.5;
      float wob = (n2(vec2(yv * 6.0 - tt * 5.0, sd)) - 0.5) * 0.25 + (n2(vec2(yv * 17.0 - tt * 11.0, sd + 4.0)) - 0.5) * 0.1, xx = x - wob, wv = 0.22 * (1.0 - 0.5 * pg) * (0.8 + 0.4 * n2(vec2(yv * 3.0, sd + tt * 2.0)));
      float core = exp(-sq(xx / (wv * 0.45))), sheath = exp(-sq(xx / (wv * 1.6))), halo = exp(-abs(xx) / 0.35) * 0.4;
      float sp1 = exp(-sq((xx - sin(yv * 22.0 - tt * 14.0 + sd) * wv * 1.8) / 0.03)), sp2 = exp(-sq((xx - sin(yv * 22.0 - tt * 14.0 + sd + 3.14) * wv * 1.8) / 0.03));
      float ci = floor(yv * 9.0), hb = h1(vec2(ci, sd + floor(tt * 12.0))), fy = fract(yv * 9.0), sg = hb > 0.5 ? 1.0 : -1.0, bx = xx * sg - (0.05 + fy * 0.6 * hb);
      float frk = step(0.55, hb) * exp(-sq(bx / 0.03)) * step(0.0, xx * sg) * (1.0 - fy) * 0.8, foot = exp(-sq((yv - 1.0) / 0.08)) * exp(-x * x / 0.3) * 1.2, top = smoothstep(0.0, 0.12, yv);
      L = (WH * core * 1.6 + mix(GD, WH, 0.3) * sheath + GD * halo + mix(GD, WH, 0.5) * (sp1 + sp2) * sheath * 0.6 + mix(GD, WH, 0.4) * frk + WH * foot) * top * (1.0 - smoothstep(0.85, 1.0, abs(x))) * pk;
      L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    if (v_k < 1349.5) { float sd = v_q.x, ht = clamp(v_q.y, 0.0, 1.5), zz = sqrt(max(0.0, 1.0 - rr * rr)), fres = pow(1.0 - zz, 2.5) * step(rr, 1.0);
      float f = fbm(vec2(u.x * 3.0 + sd, u.y * 3.0 - tt * 2.0)), fil = pow(1.0 - abs(n2(vec2(u.x * 5.0 + tt * 3.0, u.y * 5.0 + sd)) * 2.0 - 1.0), 8.0) * step(rr, 1.0);
      float body = step(rr, 1.0) * (0.12 + 0.18 * f) * (0.6 + 0.4 * zz), hot = exp(-rr * rr / 0.15) * ht * 0.6;
      L = (mix(GD, WH, 0.45) * fres * 1.1 + GD * body + WH * fil * 0.55 + WH * hot) * (1.0 - smoothstep(0.9, 1.0, rr)) * pk;
      L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    { float sd = v_q.x, kk = clamp(v_q.y, 0.0, 1.0), an = atan(u.y, u.x), shl = smoothstep(1.0, 0.75, rr) * smoothstep(0.35, 0.8, rr);
      float arcs = pow(1.0 - abs(n2(vec2(an * 4.0 + tt * 2.0, rr * 6.0 - tt * 5.0 + sd)) * 2.0 - 1.0), 14.0), fl2 = step(0.93, h1(vec2(floor(an * 3.0 + sd), floor(tt * 9.0)))) * exp(-sq((rr - 0.85) / 0.06));
      L = (WH * arcs * 0.9 + GD * arcs * 0.5 + mix(GD, WH, 0.5) * fl2 * 0.8) * shl * (0.4 + 0.6 * kk) * pk;
      L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; } }   /*</MI-FX v613 MI>*/
  /*<PB-FX kinds 1290..1309 (PB: 20zj2-pisces-boss.js PISCES_BOSS, the Pisces Gate's Leviathan: its icy energy orbs, the lit warnings of its new moves, the
     ice shockwave, the glacial wall's band, the Oracle's rune rings, the ice nova). A standalone block before the chain (always returns), separate ifs inside;
     every edge feathered; all added light (output premultiplied). v_c its colour, v_c.a its strength. 1296..1309 reserved.
     1290 an icy energy orb (the quad 2.2 x the orb's radius: its body at uv 0.45; v_q.x pulse 0..1, v_q.y seed, v_q.z spin): a white frost core with a six-fold
     crystal in it, faceted seams turning inside, a bright rim, a cold halo, a glint from the upper left. 1291 its trail (a strip: uv.x -1 at the orb .. 1 its
     tail; v_q.y seed): a tapering cold wake with trailing crystals twinkling in it. 1292 a lit ice warning on the floor (the unit disc; v_q.x progress 0..1,
     v_q.y seed, v_q.z mode: 0 danger (ice white and cyan), 1 safe (gold)): frost seams in a faint fill, a front of light growing from the middle to the rim
     as it comes, a bright double rim with rune ticks turning on it. 1293 a lit sector (the unit disc; v_q.x its first angle, v_q.y its span (both rad, the
     uv angle), v_q.z mode + 0.99 x its inner radius: mode 0 danger, 1 safe): a fill, streaks of frost running outward, bright edges and arc, its inner part
     left dark. 1294 a ring with gaps (the unit disc, laid as its band; v_q.x floor(1000 x thickness) + the ring's radius (both of uv), v_q.y the gaps'
     phase (rad), v_q.z mode x 100 + gaps x 10 + the gaps' half width (rad); mode 0 an ice shockwave (a jagged crystalline front, frost trailing inside it),
     1 the glacial wall's frost band, 2 the Oracle's rune ring (glyphs riding it)). 1295 an ice nova (the unit disc; v_q.x progress 0..1, v_q.y seed): a flash,
     crystalline spikes, a ring running out, frost sparks>*/
  if (v_k > 1289.5 && v_k < 1309.5) { float tt = u_t, an = atan(u.y, u.x), sd = v_q.y; vec3 IW = vec3(0.97, 0.99, 1.0), IP = vec3(0.78, 0.94, 1.0), IC = vec3(0.4, 0.84, 1.0), IS = vec3(0.16, 0.42, 0.9), GD = vec3(1.0, 0.84, 0.45), L = vec3(0.0);
    if (v_k < 1290.5) { float rb = 0.45, q = r / rb, pul = clamp(v_q.x, 0.0, 1.0), ca = cos(v_q.z), sa = sin(v_q.z); vec2 p = vec2(ca * u.x - sa * u.y, sa * u.x + ca * u.y) / rb;
      float body = 1.0 - smoothstep(0.92, 1.02, q), core = exp(-q * q / (0.05 + 0.05 * pul)) * 1.5, fl = rzFlake(p * 1.1, 1.0, sd) * body;
      vec2 vo = rzVor(p * 2.2 + vec2(sd, tt * 0.25), sd); float seam = exp(-sq(vo.y / 0.05)) * body * (0.35 + 0.65 * smoothstep(0.2, 0.9, q)), fres = pow(clamp(q, 0.0, 1.0), 3.0) * body;
      float rim = exp(-sq((q - 0.96) / 0.06)) * 1.3, halo = exp(-max(0.0, q - 0.9) * 2.4) * (1.0 - body * 0.6) * (0.35 + 0.2 * pul), gl = exp(-(sq(p.x + 0.38) + sq(p.y + 0.42)) / 0.012) * 1.2 * body;
      float sw = 0.5 + 0.5 * sin(atan(p.y, p.x) * 3.0 - q * 6.0 + tt * 5.0 + sd), swirl = sw * body * smoothstep(0.15, 0.7, q) * 0.35;
      L = IW * (core + fl * 0.9 + gl) + IP * (seam * 0.8 + fres * 0.6 + swirl) + mix(IC, IW, 0.35) * rim + IC * halo * 0.8 + IS * body * 0.25;
      L *= (0.85 + 0.15 * pul) * (1.0 - smoothstep(0.82, 1.0, r)); }
    else if (v_k < 1291.5) { float s = (u.x + 1.0) * 0.5, ay = abs(u.y), w = mix(0.95, 0.15, s), core = exp(-sq(u.y / max(0.05, w * 0.35))) * (1.0 - s) * 0.9, wake = exp(-sq(u.y / max(0.08, w * 0.8))) * (1.0 - s) * 0.45;
      vec2 cc = vec2(s * 9.0 - tt * 0.6, u.y * 2.0) + sd, cf = fract(cc) - 0.5; float hh = h1(floor(cc)), cry = step(0.55, hh) * exp(-dot(cf, cf) / 0.02) * (1.0 - s) * (0.5 + 0.5 * sin(tt * 14.0 + hh * 40.0));
      L = (IP * core + IC * wake + IW * cry * 0.9) * (1.0 - smoothstep(0.75, 1.0, ay)) * smoothstep(-1.0, -0.85, u.x); }
    else if (v_k < 1292.5) { float pg = clamp(v_q.x, 0.0, 1.0), md = v_q.z; vec3 C1 = md > 0.5 ? GD : IC, C2 = md > 0.5 ? vec3(1.0, 0.95, 0.8) : IW;
      vec2 vo = rzVor(u * 3.2 + sd, sd); float seam = exp(-sq(vo.y / 0.04)) * 0.3 * smoothstep(0.1, 0.9, rzF3(u * 4.0 + sd + tt * 0.1)), fill = (0.06 + 0.06 * pg) * (1.0 - smoothstep(0.9, 1.0, r));
      float fr = pg * 0.97, front = exp(-sq((r - fr) / 0.05)) * 0.9 * step(0.02, pg) * (1.0 - step(0.999, pg)), inner = (1.0 - smoothstep(fr - 0.02, fr + 0.02, r)) * 0.1;
      float rim = exp(-sq((r - 0.955) / 0.02)) * (0.8 + 0.3 * sin(tt * 9.0)), rim2 = exp(-sq((r - 0.885) / 0.01)) * 0.3, tk = step(0.82, fract(an / 6.2832 * 24.0 + tt * (md > 0.5 ? 0.05 : 0.12))) * exp(-sq((r - 0.92) / 0.03)) * 0.7;
      L = C1 * (fill + seam * (0.5 + 0.5 * pg) + inner + rim2 + tk) + C2 * (rim + front);
      L *= 1.0 - smoothstep(0.97, 1.0, r); }
    else if (v_k < 1293.5) { float a0 = v_q.x, sp = max(0.01, v_q.y), md = floor(v_q.z), r0 = fract(v_q.z) / 0.99; vec3 C1 = md > 0.5 ? GD : IC, C2 = md > 0.5 ? vec3(1.0, 0.95, 0.8) : IW;
      float d = mod(an - a0 + 12.5664, 6.2832), inS = step(d, sp), e0 = d * r, e1 = (sp - d) * r, ein = min(e0, e1);
      float msk = inS * smoothstep(r0 - 0.01, r0 + 0.02, r) * (1.0 - smoothstep(0.97, 1.0, r)), edge = exp(-sq(ein / 0.018)) * 1.1, arc = exp(-sq((r - 0.955) / 0.02)) * 0.9, inn = r0 > 0.02 ? exp(-sq((r - r0) / 0.02)) * 0.7 : 0.0;
      float st = smoothstep(0.55, 1.0, n2(vec2(an * 18.0, r * 3.0 - tt * 1.6) + sd)) * (md > 0.5 ? 0.3 : 0.16), fill = md > 0.5 ? 0.14 + 0.06 * smoothstep(r0, 1.0, r) : 0.035 + 0.035 * smoothstep(r0, 1.0, r);
      L = (C1 * (fill + st) + C2 * (edge + arc + inn)) * msk; }
    else if (v_k < 1294.5) { float th = max(0.004, floor(v_q.x) / 1000.0), rr = fract(v_q.x), md = floor(v_q.z / 100.0), ng = floor(mod(v_q.z, 100.0) / 10.0), hw = mod(v_q.z, 10.0);
      float dr = r - rr; if (abs(dr) > th * 3.0 + 0.02) { gl_FragColor = vec4(0.0); return; }
      float gm = 1.0; if (ng > 0.5) { float per = 6.2832 / ng, aa = mod(an - v_q.y + 31.4159, per), dg = min(aa, per - aa); gm = smoothstep(hw - 0.02 / max(0.05, rr), hw + 0.03 / max(0.05, rr), dg); }
      if (md < 0.5) { float jag = (n2(vec2(an * 40.0, sd)) - 0.5) * th * 0.8, fd = dr - jag, front = exp(-sq(fd / (th * 0.35))) * 1.4, trail = (1.0 - smoothstep(0.0, th * 2.6, -fd)) * step(fd, 0.0) * 0.55;
        vec2 vo = rzVor(vec2(an * rr * 14.0, r * 14.0) + sd, sd); float cr = exp(-sq(vo.y / 0.06)) * trail * 1.2;
        L = (IW * front + IP * trail * 0.6 + IC * cr) * gm; }
      else if (md < 1.5) { float band = exp(-sq(dr / th)) * 0.8, core = exp(-sq(dr / (th * 0.3))) * 0.6, fz = rzF3(vec2(an * rr * 9.0, r * 9.0 - tt * 0.3) + sd);
        L = (IC * band * (0.6 + 0.6 * fz) + IW * core * (0.7 + 0.3 * sin(tt * 4.0 + an * 6.0))) * gm; }
      else { float cells = max(8.0, floor(rr * 60.0)), ca = (an - v_q.y) / 6.2832 * cells, ci = floor(ca); vec2 g = vec2((fract(ca) - 0.5) * 1.1, dr / th * 0.5); float hh = h1(vec2(ci, sd)), gl = rzRune(g, hh) * step(abs(g.y), 0.5);
        float band = exp(-sq(dr / th)) * 0.3, lines = (exp(-sq((dr - th * 0.95) / (th * 0.12))) + exp(-sq((dr + th * 0.95) / (th * 0.12)))) * 0.6;
        L = (IC * (band + lines) + IW * gl * (0.9 + 0.3 * sin(tt * 6.0 + hh * 30.0))) * gm; }
      L *= 1.0 - smoothstep(th * 2.5, th * 3.0 + 0.02, abs(dr)); }
    else if (v_k < 1295.5) { float pg = clamp(v_q.x, 0.0, 1.0), fl = exp(-r * r / (0.02 + 0.2 * pg)) * (1.0 - pg) * 1.6, rf = 0.15 + 0.8 * sqrt(pg), ring = exp(-sq((r - rf) / (0.03 + 0.04 * pg))) * (1.0 - pg) * 1.2;
      float sp = pow(abs(sin(an * 4.0 + sd + 0.4 * n2(vec2(an * 3.0, sd)))), 16.0) * smoothstep(rf + 0.1, 0.05, r) * (1.0 - pg) * 1.1, sp2 = pow(abs(sin(an * 7.0 + sd * 2.0)), 30.0) * smoothstep(rf, 0.0, r) * (1.0 - pg) * 0.7;
      vec2 mc = vec2(an / 6.2832 * 20.0, r * 9.0 - pg * 7.0) + sd, mf = fract(mc) - 0.5; float mot = step(0.82, h1(floor(mc))) * exp(-dot(mf, mf) / 0.03) * (1.0 - pg) * smoothstep(rf + 0.15, rf - 0.2, r);
      L = (IW * (fl + sp * 0.8 + mot) + IP * (ring + sp2) + IC * sp * 0.5) * (1.0 - smoothstep(0.85, 1.0, r)); }
    L = min(L * col * v_c.a * 1.0, vec3(1.0)); L = min(L, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }   /*</PB-FX>*/
  /*<CT-FX kinds 1240..1259 (R13 CTG: 20zzmc3-r13-cthu-fx.js R13_CTHU_FX, Cthulhu's attacks in Rift 13: the death rays, the abyssal orbs, the weight of his
     blows and the Voices'). A standalone block before the chain (always returns), separate ifs inside; every edge feathered; output premultiplied. Solid (laid
     over): 1250, 1255, 1256, 1257, 1258; the rest added light. v_c its colour, v_c.a its strength. 1254 and 1259 reserved.
     STRIPS (R13_CTHU_FX's strip(): uv.x along, -1 .. 1 over the quad, which runs one half width past each end; uv.y across; v_q.z the quad's half length in half
     widths, so s = uv.x * v_q.z is in half widths and the strip's ends lie at |s| = v_q.z - 1): 1240 a death ray (the quad 2.4 x its half width: |uv.y| 0.42 is its
     edge; v_q.x power 0..1, v_q.y seed): a white-hot core, the coloured sheath with energy flowing out along it, a turbulent teal edge, a violet haze and a heat
     shimmer, its ends rounded. 1241 a traced path (the quad 1.6 x the beam's half width: the rails at the beam's edges; v_q.x how far it is drawn 0..1, v_q.y
     seed): a thin flickering scan line, pulses running out along it, dashed rails, a faint fill, a bright head where it is being drawn. 1244 glowing cooling
     cracks along a scorch (v_q.x heat 1 .. 0): crazed cracks and a seam, white-hot to orange to ember red, embers twinkling. 1246 an orb's trailing wisps (uv.x
     -1 at the orb .. 1 its tail). 1247 a soft light path (a telegraph lane: chevrons flowing toward +x, a band, rails). 1249 a slash's light trail (its head at
     uv.x 1; v_q.x the head's heat). 1251 a water wall's crest light (uv.y -1 behind .. 1 its leading edge): foam breaking, lace, caustics, spray. 1256 a water
     wall's body (solid; the same strip). 1258 a scorched mark on the floor (solid: v_q.z >= 1 a strip; else a disc, v_q.z 0).
     DISCS (uv the unit disc): 1242 energy gathering (v_q.x charge 0..1, v_q.y seed, v_q.z spin sign): swirling arms, motes drawn inward, a growing white core,
     an aperture closing, a violet halo. 1243 a beam's impact flare where it meets the floor (v_q.x power): core, rays, sparks thrown out, a shimmer ring.
     1245 an orb's light (the quad 2.2 x the orb's radius; v_q.z spin): its teal rim, the swirl inside it, a glint, the halo. 1250 an orb's dark heart (solid,
     the quad the orb). 1248 a shockwave (the front at uv radius 0.8; v_q.x its thickness / that radius, v_q.y seed, v_q.z mode + 4 x round(100 x half arc):
     mode 0 energy, 1 water (a foam front, droplets), 2 dust; half arc 0 a whole ring, else an arc about uv +x). 1252 a burst (v_q.x progress 0..1, v_q.z mode:
     0 an energy burst (flash, rays, sparks, a ring), 1 a splash crown (droplets, foam, mist), 2 a dust puff's light). 1253 a mark lit (v_q.x heat, v_q.z mode:
     0 cracks running out of a crater, 1 a ring of runes, 2 a wet sheen). 1255 a stone chip (solid; Q.rq: v_q.x seed, v_q.y heat (its glowing edge), v_q.z
     its turn, so the light stays from the upper left). 1257 a puff of dust or steam (solid; v_q.x age 0..1)>*/
  if (v_k > 1239.5 && v_k < 1259.5) { float tt = u_t, an = atan(u.y, u.x), sd = v_q.y; vec3 WH = vec3(1.0, 0.98, 0.96), TE = vec3(0.36, 0.96, 0.86), VI = vec3(0.6, 0.34, 1.0), L = vec3(0.0);
    if (v_k < 1240.5) { float asp = max(1.2, v_q.z), s = u.x * asp, y = u.y * 2.4, ay = abs(y), pw = clamp(v_q.x, 0.0, 1.0), ee = abs(s) - (asp - 1.0), caps = 1.0 - smoothstep(-0.25, 0.15, ee);   /* (the ends kept tight: a gap between two beams stays open on a phone) */
      float flow = 0.62 + 0.38 * sin(s * 1.1 - tt * 22.0 + sd) * (0.55 + 0.45 * n2(vec2(s * 0.35 - tt * 6.0, sd)));
      float tur = n2(vec2(s * 0.3 - tt * 9.0, y * 2.2 + sd)) * 0.6 + n2(vec2(s * 0.8 - tt * 15.0, y * 4.0 - sd)) * 0.4, wid = 0.65 + 0.35 * pw, pk2 = pow(n2(vec2(s * 0.22 - tt * 11.0, y * 2.5 + sd * 2.0)), 3.0) * 2.2;
      float core = exp(-y * y / (0.035 * wid)) * 1.45, sheath = exp(-y * y / (0.5 * wid)) * (flow + pk2 * 0.5), edg = exp(-sq((ay - wid) / 0.35)) * smoothstep(0.35, 0.85, tur) * 0.9;
      float halo = exp(-y * y / 2.2) * 0.34, shim = exp(-sq((ay - 1.7 - 0.2 * sin(s * 0.8 - tt * 5.0 + sd)) / 0.08)) * 0.2 * n2(vec2(s * 0.5 - tt * 3.0, sd + 3.0)), fl = 0.9 + 0.1 * sin(tt * 53.0 + sd * 3.0);
      L = (WH * core + mix(col, WH, 0.1) * sheath * 1.0 + TE * edg + mix(col, VI, 0.6) * halo + mix(TE, WH, 0.5) * shim) * caps * fl * pw * (1.0 - smoothstep(2.0, 2.4, ay)); }
    else if (v_k < 1241.5) { float asp = max(1.2, v_q.z), s = u.x * asp, y = u.y * 1.6, ay = abs(y), ee = abs(s) - (asp - 1.0), caps = 1.0 - smoothstep(-0.4, 0.6, ee), al = clamp((s + asp - 1.0) / max(0.1, 2.0 * (asp - 1.0)), 0.0, 1.0), fr = clamp(v_q.x, 0.0, 1.0);
      float vis = 1.0 - smoothstep(fr - 0.015, fr + 0.015, al), pulse = exp(-sq((fract(s * 0.09 - tt * 1.5 + sd) - 0.5) / 0.07)), fk = 0.7 + 0.3 * step(0.32, n2(vec2(s * 0.6 - tt * 24.0, tt * 7.0 + sd)));
      float centre = exp(-y * y / 0.03) * 1.6, rails = exp(-sq((ay - 1.0) / 0.09)) * 1.0 * (0.55 + 0.45 * step(0.42, fract(s * 0.16 - tt * 2.2))), fill = 0.12 * (1.0 - smoothstep(0.85, 1.05, ay)), head = exp(-sq((al - fr) * asp / 1.1)) * exp(-y * y / 0.25) * 1.3 * step(fr, 0.995);
      L = (col * (centre * (0.55 + 0.9 * pulse) * fk + rails + fill) * vis + mix(col, WH, 0.6) * head) * caps * (1.0 - smoothstep(1.3, 1.6, ay)); }
    else if (v_k < 1242.5) { float ch = clamp(v_q.x, 0.0, 1.0), sp = v_q.z >= 0.0 ? 1.0 : -1.0;
      float sw = fract(r * 2.0 + sp * an / 6.2832 * 3.0 + tt * 1.6), arm = exp(-sq((sw - 0.5) / 0.09)) * smoothstep(1.0, 0.15, r) * smoothstep(0.02, 0.15, r);
      vec2 mc = vec2(an / 6.2832 * 14.0 + sp * tt * 0.8, r * 7.0 + tt * (3.0 + 4.0 * ch)) + sd, mf = fract(mc) - 0.5; float mot = step(0.8, h1(floor(mc))) * exp(-dot(mf, mf) / 0.03) * smoothstep(1.0, 0.25, r);
      float core = exp(-r * r / (0.003 + 0.04 * ch * ch)) * (0.6 + 1.6 * ch), halo = exp(-r * r / 0.18) * (0.25 + 0.5 * ch), ap = exp(-sq((r - (0.82 - 0.5 * ch)) / 0.03)) * 0.55 * (0.4 + 0.6 * ch);
      L = (WH * core + col * arm * (0.35 + 0.65 * ch) + mix(col, WH, 0.5) * mot * 0.9 + VI * halo + mix(col, VI, 0.5) * ap) * (1.0 - smoothstep(0.85, 1.0, r)); }
    else if (v_k < 1243.5) { float pw = clamp(v_q.x, 0.0, 1.5), fk = 0.85 + 0.15 * sin(tt * 41.0 + sd * 5.0);
      float core = exp(-r * r / 0.012) * 1.6, glo = exp(-r * r / 0.12) * 0.7, rays = pow(abs(sin(an * 4.0 + sd + 0.6 * n2(vec2(an * 2.0, tt * 3.0)))), 20.0) * smoothstep(0.95, 0.1, r) * 0.9;
      vec2 pc = vec2(an / 6.2832 * 18.0, r * 6.0 - tt * 7.0) + sd, pf = fract(pc) - 0.5; float spk = step(0.88, h1(floor(pc))) * exp(-dot(pf, pf) / 0.02) * smoothstep(1.0, 0.2, r);
      float shim = exp(-sq((r - 0.62 - 0.05 * sin(an * 6.0 + tt * 9.0)) / 0.05)) * 0.3;
      L = (WH * core + col * glo + mix(col, WH, 0.4) * rays + mix(TE, WH, 0.4) * spk + col * shim) * pw * fk * (1.0 - smoothstep(0.85, 1.0, r)); }
    else if (v_k < 1244.5) { float asp = max(1.2, v_q.z), s = u.x * asp, y = u.y * 1.3, ee = abs(s) - (asp - 1.0), caps = 1.0 - smoothstep(-0.8, 0.8, ee), ht = clamp(v_q.x, 0.0, 1.0);
      float sy = y - (n2(vec2(s * 0.16, sd)) - 0.5) * 0.7, seam = exp(-sy * sy / (0.02 + 0.03 * ht)), brk = 0.45 + 0.55 * smoothstep(0.25, 0.7, n2(vec2(s * 0.45 - tt * 0.4, sd + 5.0))), glo = exp(-sy * sy / 0.4);
      float ck = abs(n2(vec2(s * 0.3, y * 0.8) + sd) - 0.5), crack = (1.0 - smoothstep(0.0, 0.028, ck)) * exp(-sy * sy / 0.6);
      vec2 ep = vec2(s * 0.9, y * 1.2) + sd, ec = floor(ep), ef = fract(ep) - 0.5; float em = step(0.9, h1(ec)) * exp(-dot(ef, ef) / 0.03) * (0.5 + 0.5 * sin(tt * 4.0 + h1(ec + 3.7) * 30.0));
      vec3 hot = mix(mix(vec3(0.42, 0.04, 0.03), vec3(1.0, 0.36, 0.12), smoothstep(0.12, 0.5, ht)), mix(col, WH, 0.45), smoothstep(0.6, 0.95, ht));
      L = (hot * (seam * brk * (0.3 + 0.9 * ht) + crack * (0.2 + 0.6 * ht) + glo * 0.3 * ht) + vec3(1.0, 0.45, 0.18) * em * (0.15 + 0.45 * ht) * (1.0 - smoothstep(0.6, 1.0, abs(y)))) * caps * (1.0 - smoothstep(0.8, 1.3, abs(y))); }
    else if (v_k < 1245.5) { float rr = r * 2.2, sp = v_q.z >= 0.0 ? 1.0 : -1.0, pul = 0.85 + 0.15 * sin(tt * 5.0 + sd);
      float rim = exp(-sq((rr - 0.84) / 0.1)) * 1.15, arms = pow(0.5 + 0.5 * sin(an * 3.0 - rr * 7.0 + sp * tt * 5.0 + sd), 6.0) * smoothstep(0.8, 0.25, rr) * 0.5, core = exp(-rr * rr / 0.02) * 0.7;
      float halo = (exp(-rr * rr / 0.5) * 0.3 + exp(-rr * rr / 2.2) * 0.2) * smoothstep(0.95, 1.25, rr) + exp(-rr * rr / 0.25) * 0.08, gl = exp(-(sq(u.x * 2.2 + 0.28) + sq(u.y * 2.2 + 0.32)) / 0.01) * 0.9;
      L = (col * rim + mix(VI, col, 0.3) * arms + mix(col, WH, 0.6) * core + col * halo * pul + WH * gl) * (1.0 - smoothstep(0.82, 1.0, r)); }
    else if (v_k < 1246.5) { float asp = max(1.2, v_q.z), s = u.x * asp, al = clamp((u.x + 1.0) * 0.5, 0.0, 1.0), y = u.y, w = pow(1.0 - al, 0.8) * 0.85 + 0.05;
      float n = n2(vec2(s * 0.8 + tt * 7.0, y * 2.0 + sd)) * 0.65 + n2(vec2(s * 1.9 + tt * 11.0, y * 4.0 - sd)) * 0.35;
      L = mix(col, VI, al) * exp(-sq(y / w) * 2.2) * (0.35 + 0.9 * n) * (1.0 - al) * (1.0 - smoothstep(0.88, 1.0, al)); }
    else if (v_k < 1247.5) { float asp = max(1.2, v_q.z), s = u.x * asp, y = u.y, ay = abs(y), ee = abs(s) - (asp - 1.0), caps = 1.0 - smoothstep(-0.6, 0.8, ee), al = clamp((s + asp - 1.0) / max(0.1, 2.0 * (asp - 1.0)), 0.0, 1.0);
      float ch = fract((s + ay * 0.9) * 0.3 - tt * 1.5 + sd), chev = exp(-sq((ch - 0.5) / 0.07)) * (1.0 - smoothstep(0.55, 0.8, ay));
      float band = exp(-y * y / 0.18) * 0.3, rails = exp(-sq((ay - 0.82) / 0.07)) * 0.45, sh = 0.7 + 0.3 * sin(al * 9.0 - tt * 4.0);
      L = col * (band * sh + rails + chev * 0.75 * smoothstep(0.0, 0.15, al)) * caps * (1.0 - smoothstep(0.9, 1.0, ay)); }
    else if (v_k < 1248.5) { float th = max(0.02, v_q.x), md = mod(v_q.z, 4.0), hw = floor(v_q.z / 4.0 + 0.001) / 100.0, rr = r / 0.8;
      float arc = hw > 0.001 ? 1.0 - smoothstep(hw - 0.2, hw, abs(an)) : 1.0, d = (rr - 1.0) / th, nb = n2(vec2(an * 6.0, rr * 3.0) + sd), nb2 = n2(vec2(an * 6.0 + sd, rr * 5.0 - tt * 1.5)) * 0.6 + n2(vec2(an * 13.0 - sd, rr * 9.0 + tt)) * 0.4;
      float front = exp(-d * d * 3.0) * (0.55 + 0.6 * nb), wash = step(d, 0.0) * exp((rr - 1.0) * 2.5) * 0.24 * smoothstep(0.0, 0.5, rr), outg = step(0.0, d) * exp(-d * 1.5) * 0.3;
      if (md < 0.5) L = mix(col, WH, 0.45) * front + col * (wash + outg);
      else if (md < 1.5) { float foam = smoothstep(0.35, 0.7, nb2 * 0.6 + nb * 0.6) * exp(-d * d * 2.0); vec2 dc = vec2(an * 30.0, rr * 14.0) + sd, df = fract(dc) - 0.5; float drp = step(0.9, h1(floor(dc))) * exp(-dot(df, df) / 0.02) * exp(-sq(d + 0.6) * 0.8);
        L = WH * foam * 1.1 + col * (front * 0.5 + wash * 1.2) + WH * drp * 0.8; }
      else L = col * (front * 0.45 + wash * 0.6 + outg * 0.5) * (0.6 + 0.5 * nb);
      L *= arc * (1.0 - smoothstep(0.92, 1.0, r)); }
    else if (v_k < 1249.5) { float asp = max(1.2, v_q.z), s = u.x * asp, y = u.y, ay = abs(y), al = clamp((u.x + 1.0) * 0.5, 0.0, 1.0), hd = clamp(v_q.x, 0.0, 1.0);
      float core = exp(-y * y / 0.025), body = exp(-y * y / 0.28), stk = pow(n2(vec2(s * 0.7 - tt * 14.0, y * 3.0 + sd)), 2.5) * 1.5;
      float prof = smoothstep(0.0, 0.85, al) * (1.0 - smoothstep(0.96, 1.0, al)), head = exp(-sq((al - 0.93) / 0.05)) * exp(-y * y / 0.2) * 1.6 * hd;
      L = ((WH * core * (0.6 + 0.6 * hd) + col * body * (0.6 + stk * 0.6)) * prof + mix(col, WH, 0.5) * head) * (1.0 - smoothstep(0.85, 1.0, ay)); }
    else if (v_k < 1250.5) { float A = 1.0 - smoothstep(0.86, 1.0, r); if (A < 0.003) { gl_FragColor = vec4(0.0); return; }
      float sp = v_q.z >= 0.0 ? 1.0 : -1.0, z = sqrt(max(0.0, 1.0 - r * r)), lt = clamp(dot(normalize(vec3(u, z)), normalize(vec3(-0.5, -0.6, 0.6))), 0.0, 1.0), sw = n2(vec2(an * 2.0 + sp * tt * 2.0 + r * 4.0, r * 5.0 - tt) + sd);
      vec3 c = mix(vec3(0.01, 0.0, 0.03), vec3(0.13, 0.04, 0.28), lt * 0.7 + sw * 0.35) * smoothstep(1.0, 0.8, r); A *= v_c.a; gl_FragColor = vec4(min(c, vec3(1.0)) * A, A); return; }
    else if (v_k < 1251.5) { float asp = max(1.2, v_q.z), s = u.x * asp, y = u.y, ee = abs(s) - (asp - 1.0), caps = 1.0 - smoothstep(-0.5, 0.6, ee);
      float n1 = n2(vec2(s * 0.7 + sd, y * 1.8 - tt * 3.5)) * 0.6 + n2(vec2(s * 1.5 - sd, y * 3.2 - tt * 4.0)) * 0.4, n3 = n2(vec2(s * 1.8 - tt * 1.2, y * 4.0 - tt * 6.0) + sd) * 0.6 + n2(vec2(s * 3.7 + tt, y * 7.0 - tt * 7.0) - sd) * 0.4, crest = exp(-sq((y - 0.55) / 0.22)), foam = smoothstep(0.45, 0.75, n1 * 0.55 + n3 * 0.5) * crest;
      float lace = smoothstep(0.55, 0.8, n3) * exp(-sq((y + 0.1) / 0.5)) * 0.35, caus = pow(1.0 - abs(sin(s * 1.3 + n1 * 4.0 + tt * 1.5)), 10.0) * exp(-sq((y + 0.3) / 0.45)) * 0.35;
      vec2 dc = vec2(s * 3.0, y * 6.0 - tt * 9.0) + sd, df = fract(dc) - 0.5; float drp = step(0.93, h1(floor(dc))) * exp(-dot(df, df) / 0.03) * smoothstep(0.2, 0.9, y);
      L = (WH * (foam * 1.1 + lace + drp * 0.9) + col * caus) * caps * (1.0 - smoothstep(0.85, 1.0, abs(y))); }
    else if (v_k < 1252.5) { float pg = clamp(v_q.x, 0.0, 1.0), md = v_q.z, eo = 1.0 - sq(1.0 - pg), fr = 0.15 + 0.75 * eo;
      if (md < 0.5) { float flash = exp(-r * r / (0.015 + 0.1 * eo)) * (1.0 - pg) * 1.7, rays = pow(abs(sin(an * 5.0 + sd + 0.8 * n2(vec2(an * 3.0, sd)))), 16.0) * smoothstep(fr * 1.1, fr * 0.2, r) * (1.0 - pg) * 1.2;
        vec2 pc = vec2(an / 6.2832 * 22.0, r * 8.0 - pg * 9.0) + sd, pf = fract(pc) - 0.5; float spk = step(0.86, h1(floor(pc))) * exp(-dot(pf, pf) / 0.02) * smoothstep(fr + 0.1, fr - 0.2, r) * (1.0 - pg), ring = exp(-sq((r - fr) / (0.03 + 0.04 * pg))) * (1.0 - pg) * 0.8;
        L = WH * flash + mix(col, WH, 0.35) * rays + mix(col, WH, 0.5) * spk * 1.2 + col * ring; }
      else if (md < 1.5) { vec2 dc = vec2(an / 6.2832 * 26.0, (r - fr * 0.9) * 10.0) + sd, df = fract(dc) - 0.5; float drp = step(0.72, h1(floor(dc))) * exp(-dot(df, df) / 0.04) * smoothstep(fr + 0.12, fr - 0.3, r) * smoothstep(fr - 0.45, fr - 0.2, r);
        float foam = smoothstep(0.4, 0.75, n2(vec2(an * 5.0, r * 6.0) + sd) * 0.6 + n2(vec2(an * 11.0, r * 13.0) - sd) * 0.4) * exp(-sq((r - fr * 0.85) / 0.08)), mist = exp(-r * r / (0.05 + 0.3 * eo)) * 0.45;
        L = (WH * (drp * 1.2 + foam * 0.9) + col * mist) * (1.0 - pg * 0.85); }
      else L = col * exp(-r * r / (0.04 + 0.4 * eo)) * (0.5 + 0.5 * n2(u * 5.0 + sd + vec2(0.0, -pg * 2.0))) * (1.0 - pg) * 0.6;
      L *= 1.0 - smoothstep(0.88, 1.0, r); }
    else if (v_k < 1253.5) { float ht = clamp(v_q.x, 0.0, 1.0), md = v_q.z;
      if (md < 0.5) { float sec = 6.2832 / 8.0, id = floor((an + 3.1416) / sec), ac = -3.1416 + (id + 0.5) * sec + (h1(vec2(id, sd)) - 0.5) * sec * 0.6 + (n2(vec2(r * 6.0, id * 3.1 + sd)) - 0.5) * 0.5, ln = 0.6 + 0.35 * h1(vec2(id, sd + 1.0)), ab = ac + (h1(vec2(id, sd + 2.0)) - 0.5);
        float crack = (1.0 - smoothstep(0.012, 0.04 * (1.3 - r), abs(an - ac) * r)) * (1.0 - smoothstep(ln * 0.75, ln, r)) * smoothstep(0.05, 0.15, r);
        crack = max(crack, (1.0 - smoothstep(0.008, 0.025, abs(an - ab) * r)) * smoothstep(ln * 0.4, ln * 0.45, r) * (1.0 - smoothstep(ln * 0.7, ln * 0.9, r)) * step(0.45, h1(vec2(id, sd + 3.0))));
        vec3 hc = mix(vec3(0.5, 0.06, 0.04), mix(col, WH, 0.35), smoothstep(0.3, 0.9, ht)); L = hc * (crack * (0.4 + 1.0 * ht) + exp(-r * r / 0.03) * 0.3 * ht * ht) + col * exp(-sq((r - 0.85) / 0.06)) * 0.4 * ht; }
      else if (md < 1.5) { float ring = exp(-sq((r - 0.84) / 0.025)), seg = step(0.35, fract(an / 6.2832 * 24.0 + tt * 0.15)), g2 = 0.0; for (int i = 0; i < 8; i++) { float a0 = float(i) * 0.785398 + tt * 0.2; vec2 dq = u - vec2(cos(a0), sin(a0)) * 0.84; g2 += exp(-dot(dq, dq) / 0.004); }
        L = col * (ring * seg * 0.9 + g2 * 0.8 + exp(-sq((r - 0.84) / 0.12)) * 0.2) * ht; }
      else { float w1 = n2(u * 6.0 + vec2(tt * 0.4, -tt * 0.3) + sd), w2 = n2(u * 11.0 - vec2(tt * 0.6, tt * 0.2) - sd), web = pow(1.0 - abs(w1 + w2 - 1.0), 8.0); L = (mix(col, WH, 0.4) * web * 0.5 * exp(-r * r / 0.35) + col * exp(-r * r / 0.3) * 0.12) * ht; }
      L *= 1.0 - smoothstep(0.9, 1.0, r); }
    else if (v_k < 1254.5) { gl_FragColor = vec4(0.0); return; }
    else if (v_k < 1255.5) { float se = floor((an + 3.1416) / 6.2832 * 6.0), fa = fract((an + 3.1416) / 6.2832 * 6.0), r0 = 0.6 + 0.35 * h1(vec2(se, v_q.x)), r1 = 0.6 + 0.35 * h1(vec2(mod(se + 1.0, 6.0), v_q.x)), d = mix(r0, r1, fa) - r, A = smoothstep(0.0, 0.08, d);
      if (A < 0.003) { gl_FragColor = vec4(0.0); return; }
      float ca = cos(v_q.z), sa = sin(v_q.z); vec2 w = vec2(ca * u.x - sa * u.y, sa * u.x + ca * u.y); float lt = clamp(0.5 - 0.5 * (w.x + w.y) * 0.75 + 0.35 * h1(vec2(se, v_q.x + 3.0)), 0.15, 1.15), ht = clamp(v_q.y, 0.0, 1.0);
      vec3 c = col * lt; c = mix(c, c * 0.35, 1.0 - smoothstep(0.05, 0.18, d)); c += vec3(1.0, 0.45, 0.15) * ht * (1.0 - smoothstep(0.0, 0.22, d)) * 1.2 + mix(TE, WH, 0.3) * 0.3 * smoothstep(0.3, -0.6, w.x + w.y) * (1.0 - smoothstep(0.0, 0.15, d));
      A *= v_c.a; gl_FragColor = vec4(min(c, vec3(1.0)) * A, A); return; }
    else if (v_k < 1256.5) { float asp = max(1.2, v_q.z), s = u.x * asp, y = u.y, ee = abs(s) - (asp - 1.0), caps = 1.0 - smoothstep(-0.5, 0.5, ee);
      float n1 = n2(vec2(s * 0.45 + sd, y * 1.2 - tt * 2.0)) * 0.65 + n2(vec2(s * 1.0 + sd, y * 2.6 - tt * 2.6)) * 0.35, n3 = n2(vec2(s * 1.2 - tt * 0.8, y * 2.8 - tt * 3.0) - sd) * 0.6 + n2(vec2(s * 2.6 - tt, y * 5.0 - tt * 4.0) + sd) * 0.4, dep = smoothstep(-1.0, 0.7, y);
      vec3 c = mix(vec3(0.02, 0.12, 0.16), vec3(0.12, 0.48, 0.52), dep * 0.7 + n1 * 0.3); c = mix(c, vec3(0.55, 0.85, 0.85), smoothstep(0.5, 0.85, n3) * 0.22 * dep);
      float A = (0.45 + 0.4 * dep) * smoothstep(-1.0, -0.55, y + (n1 - 0.5) * 0.4) * (1.0 - smoothstep(0.82, 1.0, y + (n3 - 0.5) * 0.2)) * caps * v_c.a; gl_FragColor = vec4(c * A, A); return; }
    else if (v_k < 1257.5) { float ag = clamp(v_q.x, 0.0, 1.0), n = n2(u * 3.0 + sd + vec2(0.0, -ag * 1.5)) * 0.6 + n2(u * 6.5 - sd) * 0.4, A = smoothstep(0.15, 0.7, n * (1.0 - r * r)) * (1.0 - ag) * 0.75 * (1.0 - smoothstep(0.75, 1.0, r)) * v_c.a;
      gl_FragColor = vec4(min(col * (0.75 + 0.35 * n), vec3(1.0)) * A, A); return; }
    else if (v_k < 1258.5) { float A; vec3 c = mix(vec3(0.02, 0.03, 0.035), col * 0.12, 0.4);
      if (v_q.z >= 1.0) { float asp = v_q.z, s = u.x * asp, ee = abs(s) - (asp - 1.0), n = n2(vec2(s * 0.8, u.y * 2.0) + sd); A = (1.0 - smoothstep(0.25 + 0.25 * n, 1.0, abs(u.y))) * (1.0 - smoothstep(-0.6, 0.6, ee)) * (0.7 + 0.3 * n); }
      else { float n = n2(u * 4.0 + sd); A = (1.0 - smoothstep(0.35 + 0.2 * n, 1.0, r)) * (0.75 + 0.25 * n); }
      A *= v_c.a; gl_FragColor = vec4(c * A, A); return; }
    else { gl_FragColor = vec4(0.0); return; }
    L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }   /*</CT-FX>*/
  /*<PG-FX kinds 1280..1289 (Gate 08 Pisces: 20zj1-pisces-gate-gl.js PISCES_GL.fx, the Silverline Basin's light on the GPU: the starlit pool, the landing ripples, the reflection's stars and cords, splashes, the eclipse eels' marks, Leviathan's frost wedges, the dais's runes, the leaps' trails).
     A standalone block before the chain (always returns), separate ifs inside; every edge feathered; output premultiplied. Solid (laid over): 1285, 1286; the rest added light. v_c its colour, v_c.a its strength.
     DISCS (uv the unit disc): 1280 the starlit pool's light (v_q.x how lit the reflection is 0..1, v_q.y seed, v_q.z calm 1 = no motion): reflected stars twinkling, slow ripples catching the moon, a sheen of moonlight, a glow at the kerb.
     1281 a landing ripple (v_q.x progress 0..1, v_q.z mode 0 silver / 1 gold, + 10 when the pet stands in it): a steady outer ring turning, an inner ring closing on it, a wash rising, a four-point star at its heart, a flash as it lands.
     1283 a star of the reflection (v_q.x 0 dark .. 1 lit .. 1.5 flaring): core, cross and diagonal rays, a halo, a twinkle. 1284 a burst (v_q.x progress 0..1, v_q.z mode 0 a silver splash crown, 1 a golden burst, 2 ice shattering).
     1285 an eclipse eel's mark (solid; v_q.x progress): a violet-black stain, a violet rim, a moon eclipsing at its heart (the crescent thins as it nears). 1288 the dais's ring of runes (v_q.x strength, v_q.z turn): twelve glyph lights at r 0.86 breathing round a soft band.
     SECTORS (the quad the whole annulus round the pool's centre, uv its unit disc): 1286 a frost wedge (solid) and 1287 its light: v_q.x 0..1 the warning (frost film creeping, a bright rimed edge), 1..2 the eruption (an ice sheet, crystals, fading after 1.6); v_q.y its half arc (rad);
     v_q.z = (its direction + 4) + 10 x round(100 x its inner radius / outer).
     STRIPS (uv.x -1 .. 1 along, the quad one half width past each end; v_q.z its half length / half width): 1282 a cord of the reflection (v_q.x lit 0..1: dim and dashed, or bright with light flowing along it). 1289 a leap's trail (uv.x -1 at the fish .. 1 its tail end; v_q.x mode 0 silver, 1 gold, 2 violet): droplets and stardust thinning away.>*/
  if (v_k > 1279.5 && v_k < 1289.5) { float tt = u_t, an = atan(u.y, u.x), sd = v_q.y; vec3 WH = vec3(1.0, 0.99, 0.97), L = vec3(0.0);
    if (v_k < 1280.5) { float lit = clamp(v_q.x, 0.0, 1.0), mv = v_q.z > 0.5 ? 0.0 : 1.0, ts = tt * mv;
      vec2 sp = u * 11.0 + sd, si = floor(sp), sf = fract(sp) - 0.5, so = vec2(h1(si + 3.1), h1(si + 7.7)) - 0.5; float hh = h1(si), tw = 0.55 + 0.45 * sin(ts * (1.2 + hh * 3.0) + hh * 40.0);
      float star = step(0.8, hh) * exp(-dot(sf - so * 0.6, sf - so * 0.6) / (0.004 + 0.006 * h1(si + 1.3))) * tw * (0.6 + 0.4 * lit);
      float rip = pow(0.5 + 0.5 * sin(r * 26.0 - ts * 1.4 + n2(u * 3.0 + ts * 0.15) * 3.5), 8.0) * (0.12 + 0.12 * lit);
      float sheen = exp(-sq((u.x * 0.6 + u.y * 0.8 + 0.3) / 0.16)) * (0.4 + 0.6 * n2(vec2(u.x * 16.0 - ts * 0.7, u.y * 4.0))) * 0.45;
      float kerb = exp(-sq((r - 0.96) / 0.05)) * 0.35, deep = exp(-r * r / 0.3) * 0.12 * lit;
      L = WH * star * 1.3 + col * (rip + sheen + kerb + deep); L *= 1.0 - smoothstep(0.93, 1.0, r); }
    else if (v_k < 1281.5) { float u0 = clamp(v_q.x, 0.0, 1.0), md = mod(v_q.z, 10.0), on = v_q.z >= 9.5 ? 1.0 : 0.0, ri = 0.86 * (1.0 - u0 * 0.9);
      float seg = 0.55 + 0.45 * step(0.42, fract(an / 6.2832 * 18.0 + tt * 0.25 * (md > 0.5 ? -1.0 : 1.0)));
      float outer = exp(-sq((r - 0.86) / 0.04)) * seg, inner = exp(-sq((r - ri) / (0.03 + 0.02 * u0))) * (0.55 + 0.45 * u0), wash = (1.0 - smoothstep(0.1, 0.9, r)) * (0.08 + 0.22 * u0);
      vec2 q = abs(u) / (0.3 + 0.12 * u0); float glyph = exp(-q.y * q.y * 90.0 - q.x * 3.0) + exp(-q.x * q.x * 90.0 - q.y * 3.0); glyph *= (0.5 + 0.5 * u0) * (0.85 + 0.15 * sin(tt * 9.0));
      float sp = 0.0; for (int i = 0; i < 5; i++) { float a0 = float(i) * 1.2566 + tt * (1.1 + 0.6 * u0); vec2 dq = u - vec2(cos(a0), sin(a0)) * ri; sp += exp(-dot(dq, dq) / 0.003); }
      float fl = smoothstep(0.88, 1.0, u0) * exp(-r * r / 0.25) * 0.8;
      L = mix(col, WH, 0.25) * (outer * (0.7 + 0.3 * on) + inner + wash * (1.0 + on)) + WH * (glyph * 0.9 + sp * 0.5 * u0 + fl) + col * exp(-sq((r - 0.86) / 0.16)) * 0.15 * (1.0 + on);
      L *= 1.0 - smoothstep(0.93, 1.0, r); }
    else if (v_k < 1282.5) { float asp = max(1.2, v_q.z), s = u.x * asp, y = u.y, ee = abs(s) - (asp - 1.0), caps = 1.0 - smoothstep(-0.4, 0.4, ee), lit = clamp(v_q.x, 0.0, 1.0);
      float core = exp(-y * y / 0.025), halo = exp(-y * y / 0.3) * 0.4, dash = mix(0.25 + 0.75 * step(0.45, fract(s * 0.35 - tt * 0.3)), 1.0, lit), flow = 0.7 + 0.3 * sin(s * 1.1 - tt * 4.5 + sd);
      L = (WH * core * (0.35 + 0.65 * lit) + col * halo * flow) * dash * caps * (0.22 + 0.78 * lit); L *= 1.0 - smoothstep(0.75, 1.0, abs(y)); }
    else if (v_k < 1283.5) { float lit = clamp(v_q.x, 0.0, 1.6), tw = 0.82 + 0.18 * sin(tt * 3.1 + sd * 7.0); vec2 q = abs(u), d = abs(vec2(u.x + u.y, u.x - u.y)) * 0.7071;
      float rays = exp(-q.y * q.y * 500.0 - q.x * 3.2) + exp(-q.x * q.x * 500.0 - q.y * 3.2) + 0.45 * (exp(-d.y * d.y * 700.0 - d.x * 6.0) + exp(-d.x * d.x * 700.0 - d.y * 6.0));
      float core = exp(-r * r / 0.006), halo = exp(-r * r / 0.1) * 0.45;
      L = (WH * core * 1.5 + mix(col, WH, 0.45) * rays * min(lit, 1.0) * (1.0 + max(0.0, lit - 1.0) * 2.0) + col * halo * (0.3 + 0.7 * min(lit, 1.0))) * tw * (0.12 + 0.88 * min(lit, 1.0)); L *= 1.0 - smoothstep(0.85, 1.0, r); }
    else if (v_k < 1284.5) { float pg = clamp(v_q.x, 0.0, 1.0), md = v_q.z, eo = 1.0 - sq(1.0 - pg), fr = 0.15 + 0.75 * eo;
      if (md < 0.5 || md > 1.5) { vec2 dc = vec2(an / 6.2832 * (md > 1.5 ? 14.0 : 26.0), (r - fr * 0.9) * 10.0) + sd, df = fract(dc) - 0.5; float drp = step(md > 1.5 ? 0.55 : 0.7, h1(floor(dc))) * exp(-dot(df, df) / (md > 1.5 ? 0.02 : 0.04)) * smoothstep(fr + 0.12, fr - 0.3, r) * smoothstep(fr - 0.45, fr - 0.2, r);
        float foam = smoothstep(0.4, 0.75, n2(vec2(an * 5.0, r * 6.0) + sd) * 0.6 + n2(vec2(an * 11.0, r * 13.0) - sd) * 0.4) * exp(-sq((r - fr * 0.85) / 0.08)), mist = exp(-r * r / (0.05 + 0.3 * eo)) * 0.4;
        float shard = 0.0; if (md > 1.5) { float sec = floor((an + 3.1416) / 6.2832 * 9.0 + sd); shard = exp(-sq(abs(fract((an + 3.1416) / 6.2832 * 9.0 + sd) - 0.5) * 6.0 * r)) * smoothstep(fr + 0.05, fr - 0.15, r) * step(0.3, h1(vec2(sec, sd))); }
        L = (WH * (drp * 1.2 + foam * 0.8 + shard) + col * (mist + shard * 0.6)) * (1.0 - pg * 0.85); }
      else { float flash = exp(-r * r / (0.015 + 0.1 * eo)) * (1.0 - pg) * 1.6, rays = pow(abs(sin(an * 4.0 + sd)), 18.0) * smoothstep(fr * 1.1, fr * 0.2, r) * (1.0 - pg) * 1.2, ring = exp(-sq((r - fr) / (0.03 + 0.04 * pg))) * (1.0 - pg) * 0.8;
        vec2 pc = vec2(an / 6.2832 * 20.0, r * 8.0 - pg * 9.0) + sd, pf = fract(pc) - 0.5; float spk = step(0.84, h1(floor(pc))) * exp(-dot(pf, pf) / 0.02) * smoothstep(fr + 0.1, fr - 0.2, r) * (1.0 - pg);
        L = WH * flash + mix(col, WH, 0.35) * rays + mix(col, WH, 0.5) * spk * 1.2 + col * ring; }
      L *= 1.0 - smoothstep(0.88, 1.0, r); }
    else if (v_k < 1285.5) { float u0 = clamp(v_q.x, 0.0, 1.0), nz = n2(u * 4.0 + sd + vec2(tt * 0.3, 0.0)), pool = 1.0 - smoothstep(0.62 + 0.1 * nz, 0.86, r);
      vec3 c = mix(vec3(0.05, 0.02, 0.1), vec3(0.17, 0.07, 0.3), nz); float A = pool * (0.42 + 0.36 * u0);
      float rim = exp(-sq((r - 0.86) / 0.045)) * (0.75 + 0.25 * step(0.4, fract(an / 6.2832 * 14.0 - tt * 0.3)));
      float mr = 0.34, moon = 1.0 - smoothstep(mr - 0.02, mr, r), off = mr * 2.1 * (1.0 - u0) + 0.05, occ = 1.0 - smoothstep(mr - 0.03, mr, length(u - vec2(-off * 0.8, -off * 0.6))), cres = moon * (1.0 - occ), corona = exp(-sq((r - mr) / 0.05)) * u0 * 0.8;
      c = mix(c, vec3(0.7, 0.5, 1.0), rim); A = max(A, rim * 0.92); c = mix(c, vec3(0.92, 0.84, 1.0), cres); A = max(A, cres * 0.95); c = mix(c, vec3(0.8, 0.65, 1.0), corona * (1.0 - cres)); A = max(A, corona * 0.7);
      A *= v_c.a * (1.0 - smoothstep(0.93, 1.0, r)); gl_FragColor = vec4(min(c, vec3(1.0)) * A, A); return; }
    else if (v_k < 1287.5) { float stg = v_q.x, ha = v_q.y, rin = floor(v_q.z / 10.0 + 0.001) / 100.0, ang = mod(v_q.z, 10.0) - 4.0, da = abs(atan(sin(an - ang), cos(an - ang)));
      float inA = 1.0 - smoothstep(ha - 0.02, ha + 0.005, da), inR = smoothstep(rin - 0.012, rin + 0.004, r) * (1.0 - smoothstep(0.985, 1.0, r)), inS = inA * inR;
      float edA = exp(-sq((ha - da) * r / 0.018)) * inR, edR = (exp(-sq((r - rin) / 0.014)) + exp(-sq((r - 0.985) / 0.014))) * inA, ed = max(edA, edR);
      if (inS + ed < 0.002) { gl_FragColor = vec4(0.0); return; }   /* (most of the annulus: nothing, cheaply) */
      vec2 cp = u * 13.0 + sd; float crk = 0.0; { vec2 i = floor(cp), f = fract(cp); float d1 = 8.0, d2 = 8.0; for (int y = -1; y <= 1; y++) { for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)), o = vec2(h1(i + g), h1(i + g + 17.1)); float d = length(g + o - f); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) { d2 = d; } } } crk = 1.0 - smoothstep(0.0, 0.08, d2 - d1); }
      float fil = n2(u * 7.0 + sd) * 0.5 + n2(u * 19.0 - sd) * 0.5;
      if (v_k < 1286.5) { float A; vec3 c;
        if (stg < 1.0) { float creep = smoothstep(stg * 1.15 - 0.15, stg * 1.15, (0.985 - r) / max(0.05, 0.985 - rin) * 0.5 + fil * 0.5); creep = 1.0 - creep;
          c = mix(vec3(0.12, 0.3, 0.55), vec3(0.75, 0.9, 1.0), crk * 0.6 + creep * 0.3); A = inS * (0.2 + 0.3 * stg + crk * 0.25 * creep) * (0.5 + 0.5 * creep); c = mix(c, vec3(0.92, 0.97, 1.0), ed); A = max(A, ed * (0.6 + 0.35 * stg)); }
        else { float e = stg - 1.0, fade = 1.0 - smoothstep(0.55, 1.0, e); c = mix(vec3(0.6, 0.82, 0.98), vec3(0.97, 0.99, 1.0), crk * 0.7 + fil * 0.3); A = inS * (0.7 + 0.25 * crk) * fade; c = mix(c, vec3(1.0), ed * 0.6); A = max(A, ed * 0.9 * fade); }
        A *= v_c.a; gl_FragColor = vec4(min(c, vec3(1.0)) * A, A); return; }
      if (stg < 1.0) L = (mix(col, WH, 0.4) * ed * (0.35 + 0.5 * stg) * (0.8 + 0.2 * sin(tt * 10.0)) + col * inS * crk * 0.12 * stg);
      else { float e = stg - 1.0, fade = 1.0 - smoothstep(0.45, 1.0, e); vec2 gp = u * 30.0 + sd, gf = fract(gp) - 0.5; float gli = step(0.9, h1(floor(gp))) * exp(-dot(gf, gf) / 0.01) * (0.5 + 0.5 * sin(tt * 12.0 + h1(floor(gp)) * 30.0));
        L = (WH * (gli * 1.2 + crk * 0.25 + exp(-sq(e / 0.12)) * 0.6) + col * 0.25) * inS * fade + WH * ed * 0.5 * fade; } }
    else if (v_k < 1288.5) { float k = clamp(v_q.x, 0.0, 1.5), g2 = 0.0; for (int i = 0; i < 12; i++) { float a0 = float(i) * 0.5236 + tt * 0.05 * v_q.z; vec2 dq = u - vec2(cos(a0), sin(a0)) * 0.86; float br = 0.6 + 0.4 * sin(tt * 1.3 + float(i) * 1.7); g2 += exp(-dot(dq, dq) / 0.0025) * br + exp(-dot(dq, dq) / 0.02) * 0.25 * br; }
      L = col * (g2 * 0.9 + exp(-sq((r - 0.86) / 0.035)) * 0.35 + exp(-sq((r - 0.86) / 0.12)) * 0.12) * k; L *= 1.0 - smoothstep(0.95, 1.0, r); }
    else { float asp = max(1.2, v_q.z), s = u.x * asp, y = u.y, al = clamp((s + asp - 1.0) / max(0.1, 2.0 * (asp - 1.0)), 0.0, 1.0), md = v_q.x;
      vec2 dc = vec2(s * 1.6, y * 2.0) + vec2(-tt * 2.0, 0.0) + sd, df = fract(dc) - 0.5; float drp = step(0.7, h1(floor(dc))) * exp(-dot(df, df) / 0.03) * (1.0 - al);
      float core = exp(-y * y / (0.05 + 0.3 * al)) * (1.0 - al) * (1.0 - al) * 0.7;
      vec3 c2 = md > 1.5 ? vec3(0.7, 0.45, 1.0) : md > 0.5 ? vec3(1.0, 0.85, 0.45) : vec3(0.8, 0.92, 1.0);
      L = (WH * drp * 1.1 + mix(col, c2, 0.5) * core) * (1.0 - smoothstep(0.7, 1.0, abs(y))) * (1.0 - smoothstep(-0.3, 0.4, abs(s) - (asp - 1.0))); }
    L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }   /*</PG-FX>*/
  /*<TG-FX kinds 808..810 (v479 TG: 24c3-hub-ground-gl.js, Pocket Town's water, in the town's one ground pass under everything standing). A standalone block before the chain (always returns), separate ifs inside; every edge feathered.
     All light (added). 808 the river's light: ripples catching the sky, sun glints twinkling, flow streaks, foam lace breathing at the banks, caustics in the shallows. On a stretch of the river: uv.x along, uv.y across (+ south); v_q.x the stretch's middle along the river / 100 (px), v_q.y 1000 x (its half span across x 10) + its half length (px), v_q.z its half width to the feather (px) + 1000 x (its offset across + 500); the water's edge 6 px inside that; neighbouring stretches overlap by 8 px and cross-fade there (no seam).
     809 a ripple ring (uv the unit disc): v_q.x its age 0..1. 810 the sanctuary's runes breathing (uv the ring's ellipse, the runes at r 0.84): a soft band and eight glyph glows>*/
  if (v_k > 807.5 && v_k < 814.5) { float tt = u_t; vec3 L = vec3(0.0);
    if (v_k < 808.5) { float hl = mod(v_q.y, 1000.0), hv = floor(v_q.y / 1000.0 + 0.001) / 10.0, hq = mod(v_q.z, 1000.0), dv = floor(v_q.z / 1000.0 + 0.001) - 500.0, hw = hq - 6.0;
      float s = v_q.x * 100.0 + u.x * hl, a = dv + u.y * hv, ad = abs(a), inW = (1.0 - smoothstep(hw - 4.0, hw + 0.5, ad)) * clamp((1.0 - abs(u.x)) * hl / 8.0, 0.0, 1.0), dep = clamp(1.0 - ad / hw, 0.0, 1.0);
      vec2 f1 = vec2(s * 0.045 - tt * 0.85, a * 0.11), f2 = vec2(s * 0.09 - tt * 1.5 + 3.0, a * 0.19 + 5.0);
      float h0 = n2(f1) + 0.55 * n2(f2), hx = n2(f1 + vec2(0.06, 0.0)) + 0.55 * n2(f2 + vec2(0.12, 0.0)), hy = n2(f1 + vec2(0.0, 0.12)) + 0.55 * n2(f2 + vec2(0.0, 0.2));
      vec2 sl = vec2(h0 - hx, h0 - hy) * 9.0; vec3 nw = normalize(vec3(sl * 0.7, 1.0));
      float sp = pow(max(0.0, dot(nw, vec3(-0.35, 0.24, 0.906))), 120.0), tw = 0.55 + 0.45 * sin(tt * 2.6 + s * 0.21 + a * 0.37), sky = smoothstep(0.0, 0.5, dot(nw.xy, vec2(0.15, -0.9)));
      float lane = floor(a / 20.0 + 0.5), streak = exp(-sq((a - lane * 20.0 - 3.0 * sin(s * 0.013 + lane)) / 1.6)) * smoothstep(0.5, 0.85, n2(vec2(s * 0.025 - tt * 1.0, lane * 3.7))) * step(abs(lane), 1.5);
      float foam = (exp(-sq((ad - hw + 2.5) / 2.2)) * smoothstep(0.35, 0.8, n2(vec2(s * 0.16 - tt * 0.9, ad * 0.4 + tt * 0.25))) + exp(-sq((ad - hw + 7.0) / 2.0)) * smoothstep(0.62, 0.8, n2(vec2(s * 0.12 - tt * 0.7, tt * 0.4))) * 0.5) * clamp((1.0 - abs(u.x)) * hl / 8.0, 0.0, 1.0);
      float cs = caus(vec2(s, a) * 0.03 + vec2(-tt * 0.12, 0.0), tt * 0.5) * (1.0 - smoothstep(0.2, 0.7, dep));
      L = (vec3(0.75, 0.88, 1.0) * sky * 0.09 + vec3(1.0, 0.98, 0.9) * sp * 0.55 * tw + vec3(0.85, 0.95, 1.0) * streak * 0.08 + vec3(0.6, 0.85, 1.0) * cs * 0.16) * inW + vec3(0.92, 0.97, 1.0) * foam * 0.24;
      L *= 1.0 - smoothstep(hw + 0.5, hw + 3.0, ad); }
    if (v_k > 808.5 && v_k < 809.5) { float ag = clamp(v_q.x, 0.0, 1.0), rr = 0.12 + 0.8 * ag, ring = exp(-sq((r - rr) / (0.05 + 0.05 * ag))) + 0.45 * exp(-sq((r - rr * 0.68) / 0.045)) * step(0.25, ag); L = col * ring * (1.0 - ag) * 0.7 * (1.0 - smoothstep(0.9, 1.0, r)); }
    if (v_k > 809.5 && v_k < 810.5) { float br = 0.55 + 0.45 * sin(tt * 1.1), band = exp(-sq((r - 0.84) / 0.03)) * 0.45 + exp(-sq((r - 0.84) / 0.12)) * 0.2, gs = 0.0;
      for (int i = 0; i < 8; i++) { float a0 = float(i) * 0.785398 + 0.392699; gs += exp(-sq(length(u - vec2(cos(a0), sin(a0)) * 0.84) / 0.09)) * (0.65 + 0.35 * sin(tt * 1.7 + float(i) * 1.3)); }
      L = col * (band + gs * 0.55) * br * (1.0 - smoothstep(0.92, 1.0, r)); }
    L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
  /*</TG-FX>*/
  /*<CE-FX kinds 850..855 (v481 CE: 20zo3-colours-props.js, 20zo3b-colours-pieces.js, 20zo4-colours-sky.js: the Sea of Fallen Colours' light). A standalone block before the chain (always returns), separate ifs inside. 850, 851, 852, 854 added light; 853, 855 laid over (solid: they must read on pale glass sand); every edge feathered, glow only (no outline, no numbers); v_c its colour, v_c.a its strength.
     850 the sea's light over a rectangle of open sea (uv -1..1): v_q.x mode + 3 x its land edges (1 left, 2 right, 4 top, 8 bottom: only those feathered) + 50 x round(half width x 4) + 20000 x round(half height x 4) (tiles), v_q.y / v_q.z the rectangle's middle in the world (tiles): mode 0 the still grey sea (long low swells catching a pale sheen, a lost colour sinking now and then), 1 the reefs' liquid light (a web of caustics in every hue, glints), 2 the deep (the fallen colour welling up in slow blooms, its two hues, starlight twinkling); its edges feathered over a third of a tile.
     851 a rainbow (v_q.y 0: an arch's bow on the sand, uv the quad -1..1, the bow the upper half of the ellipse at r v_q.z; 1: a ray thrown by a prism, uv.x -1 its source .. 1 its end, uv.y across): six bands of colour shimmering; v_q.x seed.
     852 the fallen colour welling up out of a well (uv.x -1..1 across, uv.y -1 its top .. 1 its foot): soft blooms rising and swaying, its two hues trading places, narrowing as they rise; v_q.x seed.
     853 a line tell (uv.x -1 .. 1 along, uv.y across): v_q.y 0..1 how near, v_q.x seed + 100 x mode (0 harm: an even band kindling from its ends, a bead scanning along; 1 a prism crystal's line (where its beam will run): a faint band, sparks of its colour running outward); v_q.z its length in its widths.
     854 a prism crystal's beam firing (uv.x -1 its source .. 1 its end, uv.y across): a white-hot core in its colour, a fringe of the rainbow, fading by v_q.y (its age 0..1); v_q.x seed.
     855 a circle (uv the unit disc): v_q.z mode: 0 a tell (v_q.x 0..1: an even fill, its true edge lit, a band closing in), 1 a stain of the fallen colour (v_q.x its age 0..1: an iridescent pool, its two hues swirling, fading), 2 a ring of a colour under a thing (the quad squashed as the ground; v_q.x 0..1 its strength: brighter with a soft fill); v_q.y seed>*/
  if (v_k > 849.5 && v_k < 855.5) { float tt = u_t; vec3 L = vec3(0.0);
    if (v_k < 850.5) { float m50 = mod(v_q.x, 50.0), md = mod(m50, 3.0), fl = floor(m50 / 3.0 + 0.001), hw = mod(floor(v_q.x / 50.0 + 0.001), 400.0) / 4.0, hv = floor(v_q.x / 20000.0 + 0.001) / 4.0; vec2 p = vec2(v_q.y, v_q.z) + u * vec2(hw, hv);
      /* (v481 CE: only the edges against the land are feathered (fl: 1 left, 2 right, 4 top, 8 bottom): rectangles of sea stacked against each other join with no seam) */
      float fL = mod(fl, 2.0), fR = mod(floor(fl / 2.0 + 0.001), 2.0), fT = mod(floor(fl / 4.0 + 0.001), 2.0), fB = floor(fl / 8.0 + 0.001);
      float ex = u.x < 0.0 ? mix(9.0, (1.0 + u.x) * hw, fL) : mix(9.0, (1.0 - u.x) * hw, fR), ey = u.y < 0.0 ? mix(9.0, (1.0 + u.y) * hv, fT) : mix(9.0, (1.0 - u.y) * hv, fB);
      float fe = clamp(min(ex, ey) / 0.35, 0.0, 1.0); fe = fe * fe * (3.0 - 2.0 * fe);
      if (md < 0.5) { float sw = sin(p.y * 2.3 + fbm(p * 0.35 + vec2(tt * 0.03, 0.0)) * 5.0 - tt * 0.35), crest = exp(-sq((sw - 0.85) / 0.12)) * (0.5 + 0.5 * n2(p * vec2(0.6, 2.0) + vec2(tt * 0.1, 0.0)));
        float sh = n2(p * vec2(0.25, 0.9) + vec2(-tt * 0.04, tt * 0.02)), gl = pow(n2(p * 3.0 + vec2(tt * 0.3, -tt * 0.2)), 18.0) * 3.0;
        vec2 cc = floor(p / 5.0); float hz = h1(cc + 7.1), lost = 0.0; vec3 lc = vec3(1.0);
        if (hz > 0.55) { vec2 cp = (cc + vec2(0.2 + 0.6 * h1(cc + 1.3), fract(h1(cc + 2.7) + tt * 0.02))) * 5.0; float d = length((p - cp) * vec2(1.0, 0.7)); lost = exp(-d * d * 1.2) * 0.6; float hi = floor(h1(cc + 3.9) * 6.0); lc = hi < 0.5 ? vec3(1.0, 0.36, 0.48) : hi < 1.5 ? vec3(1.0, 0.62, 0.26) : hi < 2.5 ? vec3(1.0, 0.89, 0.48) : hi < 3.5 ? vec3(0.37, 0.88, 0.63) : hi < 4.5 ? vec3(0.31, 0.72, 1.0) : vec3(0.69, 0.49, 1.0); }
        L = vec3(0.86, 0.87, 0.93) * (crest * 0.16 + sh * 0.05 + gl * 0.12) + lc * lost * 0.12; }
      if (md > 0.5 && md < 1.5) { /* (v481 CE round 2: a crisp caustic net (the edges of two drifting cell layers, warped), thin lines only and nothing lit between them: no veil; lowFx (v_c.a < 0.7) one layer) */
        vec2 w = p * 0.8 + 0.45 * vec2(n2(p * 0.55 + vec2(tt * 0.1, 0.0)), n2(p * 0.55 + vec2(5.3, -tt * 0.1))), wb = w * 0.62 + vec2(7.1, 2.3); float e1 = 9.0, e2 = 9.0, g1 = 9.0, g2 = 9.0, two = step(0.7, v_c.a);
        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 o = vec2(float(i), float(j)), c1 = floor(w) + o, c2 = floor(wb) + o;
          float d = length(c1 + 0.5 + 0.4 * sin(tt * vec2(0.6, 0.5) + 6.2831 * vec2(h1(c1), h1(c1 + vec2(3.7, 1.3)))) - w); e2 = d < e1 ? e1 : min(e2, d); e1 = min(e1, d);
          if (two > 0.5) { d = length(c2 + 0.5 + 0.4 * sin(tt * vec2(0.48, 0.4) + 6.2831 * vec2(h1(c2), h1(c2 + vec2(3.7, 1.3)))) - wb); g2 = d < g1 ? g1 : min(g2, d); g1 = min(g1, d); } }
        float cs = 1.0 - smoothstep(0.0, 0.08, e2 - e1), cs2 = two * (1.0 - smoothstep(0.0, 0.11, g2 - g1));
        float hu = fract(p.x * 0.07 + p.y * 0.05 + tt * 0.03 + n2(p * 0.2) * 0.4); vec3 hc = clamp(abs(fract(hu + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0);
        float gl = pow(n2(p * 2.4 + vec2(tt * 0.4, tt * 0.25)), 20.0) * 3.0;
        L = mix(vec3(0.82, 1.0, 1.0), hc, 0.4) * (cs * 0.34 + cs2 * 0.16) + vec3(1.0) * gl * 0.08; }
      if (md > 1.5) { vec2 q = p * 0.22 + vec2(0.0, tt * 0.06); float b = fbm(q + fbm(q * 1.7 + vec2(tt * 0.02, 0.0)) * 1.4), bl = smoothstep(0.5, 0.78, b), w = 0.5 + 0.5 * sin(tt * 0.4 + p.x * 0.15 + b * 6.0);
        vec3 uc = mix(vec3(0.88, 0.3, 1.0), vec3(0.3, 1.0, 0.85), w); vec2 sc = floor(p * 3.0); float st = pow(h1(sc), 40.0) * (0.5 + 0.5 * sin(tt * 2.5 + h1(sc + 2.0) * 30.0)), sd2 = exp(-sq(length(fract(p * 3.0) - 0.5) / 0.12));
        L = uc * bl * 0.22 + vec3(0.95, 0.94, 1.0) * st * sd2 * 0.8; }
      L *= fe; }
    if (v_k > 850.5 && v_k < 851.5) {
      if (v_q.y < 0.5) { float rr = length(u), r0 = max(0.2, v_q.z), w = 0.17, x = clamp((rr - (r0 - w)) / (2.0 * w), -0.2, 1.2), band = smoothstep(0.0, 0.14, x) * (1.0 - smoothstep(0.86, 1.0, x)) * (1.0 - smoothstep(-0.08, 0.22, u.y)), sh = 0.72 + 0.28 * sin(tt * 1.2 + atan(u.y, u.x) * 5.0 + v_q.x);
        vec3 hc = clamp(abs(fract((1.0 - clamp(x, 0.0, 1.0)) * 0.8 + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0);
        L = hc * band * 0.34 * sh * (1.0 - smoothstep(0.9, 1.0, rr)); }
      else { float y01 = u.y * 0.5 + 0.5, band = smoothstep(0.0, 0.18, y01) * (1.0 - smoothstep(0.82, 1.0, y01)), along = smoothstep(-1.0, -0.75, u.x) * (1.0 - smoothstep(-0.3, 1.0, u.x)), sh = 0.75 + 0.25 * sin(tt * 1.6 - u.x * 4.0 + v_q.x);
        vec3 hc = clamp(abs(fract(y01 * 0.8 + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); L = hc * band * along * sh * 0.3; } }
    if (v_k > 851.5 && v_k < 852.5) { float y = u.y * 0.5 + 0.5, wdt = mix(0.35, 0.85, y), sway = sin(tt * 0.9 + y * 5.0 + v_q.x) * 0.12 * (1.0 - y), x = (u.x - sway) / wdt;
      float body = exp(-sq(x / 0.55)) * smoothstep(0.0, 0.35, y) * (1.0 - smoothstep(0.9, 1.0, y)), bl = fbm(vec2(x * 1.5 + v_q.x, y * 3.0 + tt * 0.55)), blob = smoothstep(0.35, 0.75, bl), w = 0.5 + 0.5 * sin(tt * 0.8 + y * 6.0 + bl * 4.0 + v_q.x);
      vec3 uc = mix(vec3(0.88, 0.3, 1.0), vec3(0.3, 1.0, 0.85), w); L = (uc * body * (0.18 + 0.35 * blob) + vec3(1.0) * body * pow(blob, 4.0) * 0.12) * (1.0 - smoothstep(0.85, 1.0, abs(u.x))); }
    if (v_k > 852.5 && v_k < 853.5) { float md = floor(v_q.x / 100.0 + 0.001), sd = v_q.x - md * 100.0, k = clamp(v_q.y, 0.0, 1.0), x = u.x, d = abs(u.y), asp = max(1.0, v_q.z), ends = 1.0 - smoothstep(0.92, 1.0, abs(x)), side = 1.0 - smoothstep(0.6, 1.0, d); vec3 C = col; float A = 0.0;
      if (md < 0.5) { float core = exp(-sq(d / 0.22)), fill = side * (0.22 + 0.25 * k) * (0.85 + 0.3 * n2(vec2(x * asp * 0.8 + sd, u.y * 2.0))), th = 1.0 - k * 1.1, kin = smoothstep(th - 0.15, th, abs(x)), rails = exp(-sq((d - 0.78) / 0.12));
        float bp = fract(tt * 0.8 + sd * 0.13) * 2.0 - 1.0, bead = exp(-sq((x - bp) * asp / 1.4)) * core;
        A = (fill + rails * (0.35 + 0.3 * k) + core * kin * (0.35 + 0.45 * k) + bead * 0.45) * ends; C = mix(col, vec3(1.0), clamp(core * kin * k * 0.5 + bead * 0.5, 0.0, 0.8)); }
      else { float xs = x * asp * 0.5, sp = exp(-sq((fract(xs * 0.35 - tt * 0.9 + sd * 0.1) - 0.5) / 0.08)) * exp(-sq(d / 0.35)), pu = 0.7 + 0.3 * sin(tt * 3.0 + sd);
        A = (side * 0.12 * pu + exp(-sq((d - 0.7) / 0.14)) * 0.22 * pu + sp * 0.5) * ends * smoothstep(-1.0, -0.85, x); C = mix(col, vec3(1.0), sp * 0.4); }
      float a = clamp(A * v_c.a, 0.0, 0.92); gl_FragColor = vec4(C * a, a); return; }
    if (v_k > 853.5 && v_k < 854.5) { float ag = clamp(v_q.y, 0.0, 1.0), d = abs(u.y), x = u.x, f = pow(1.0 - ag, 1.3), ends = smoothstep(-1.0, -0.9, x) * (1.0 - smoothstep(0.82, 1.0, x)), core = exp(-sq(d / 0.12)), glo = exp(-sq(d / 0.45)), fr = exp(-sq((d - 0.55) / 0.18));
      float y01 = u.y * 0.5 + 0.5; vec3 hc = clamp(abs(fract(y01 * 0.8 + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); float fl = 0.85 + 0.15 * sin(tt * 40.0 + x * 9.0 + v_q.x);
      L = (vec3(1.0) * core * 0.9 + col * glo * 0.55 + hc * fr * 0.25) * f * ends * fl; }
    if (v_k > 854.5) { float fade = 1.0 - smoothstep(0.9, 1.0, r); vec3 C = col; float A = 0.0;
      if (v_q.z < 0.5) { float tl = clamp(v_q.x, 0.0, 1.0), band = exp(-sq((r - 0.86) / 0.05)), close = exp(-sq((r - max(0.05, 1.0 - tl) * 0.86) / 0.045)) * step(0.04, 1.0 - tl), wash = (1.0 - smoothstep(0.8, 0.9, r)) * (0.2 + 0.22 * tl) * (0.85 + 0.3 * fbm(u * 3.0 + v_q.y));
        A = clamp(band * (0.55 + 0.35 * tl) + close * (0.4 + 0.4 * tl) + wash, 0.0, 1.0); C = mix(col, vec3(1.0), close * 0.45 + band * 0.2); }
      if (v_q.z > 0.5 && v_q.z < 1.5) { float ag = clamp(v_q.x, 0.0, 1.0), f = fbm(u * 2.5 + v_q.y + vec2(tt * 0.05, 0.0)), pr = r + 0.18 * (f - 0.5), blot = 1.0 - smoothstep(0.55, 0.95, pr), w = 0.5 + 0.5 * sin(atan(u.y, u.x) * 2.0 + tt * 0.8 + f * 6.0 + v_q.y);
        C = mix(vec3(0.88, 0.3, 1.0), vec3(0.3, 1.0, 0.85), w); A = blot * (0.32 + 0.1 * f) * min(1.0, (1.0 - ag) * 3.0) * min(1.0, ag * 12.0 + 0.3); C = mix(C, vec3(1.0), exp(-sq((pr - 0.7) / 0.06)) * 0.4); }
      if (v_q.z > 1.5) { float k = clamp(v_q.x, 0.0, 1.0), band = exp(-sq((r - 0.8) / (0.07 + 0.03 * k))), fill = (1.0 - smoothstep(0.6, 0.85, r)) * 0.14 * k, sp = 0.8 + 0.2 * sin(atan(u.y, u.x) * 3.0 - tt * 2.0 + v_q.y);   /* (v481 CE: mode 2, a ring of a colour under a thing: the Painted Horde's) */
        A = band * (0.42 + 0.4 * k) * sp + fill; C = mix(col, vec3(1.0), band * 0.25 * k); }
      A *= fade; float a = clamp(A * v_c.a, 0.0, 0.92); gl_FragColor = vec4(C * a, a); return; }
    L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
  /*</CE-FX>*/
  /*<KE-FX kinds 900..905 (v482 KE: 20zy3-choir-props.js, 20zy3b-choir-pieces.js, 20zy4-choir-sky.js: the Choir Before Creation's light, drum pads and beat previews). A standalone block before the chain (always returns), separate ifs inside. 900 added light; 902..905 laid over (solid: they must read on pale bone plates as on near-black stone); every edge feathered, glow only (no hard outline, no numbers); v_c its colour, v_c.a its strength.
     900 the darkness under the plates over a rectangle of open gap (uv -1..1; v_q.x packed as CE's 850: mode + 3 x its land edges + 50 x round(half width x 4) + 20000 x round(half height x 4); v_q.y / v_q.z its middle in the world, tiles): a coral haze far below drifting up in slow breaths, a veil of darker air, motes (mode 0 bone, 1 coral rolls of breath, 2 gold specks); only the edges against the plates feathered.
     902 a beat preview: ring / disc / sector / cone (uv the unit disc in the shape's own frame, its middle angle along +x; its outer edge at uv 0.94): v_q.x progress 0..1 + 2 x flags (1 hush, 2 next, 4 echo: a smaller second outline, 8 struck: a flash of strength v_q.x), v_q.y its inner radius / outer, v_q.z its half span (pi: whole): an even fill, its true edge lit, a band closing in from the rim as the strike nears.
     903 a band (uv.x -1..1 along, uv.y -1..1 across; its edges at 0.95 / 0.9): v_q.z mode: 0 a beat lane (v_q.x as 902; the band closing in from both sides), 1 a hazard line kindling from its ends (v_q.x 0..1 how near), 2 a tether (a soft thread, light running along it), 3 a flat wash (v_q.x its strength), 4 a rim (v_q.x its strength); v_q.y its length in its widths.
     904 an arc band (uv the unit disc): a band at radius v_q.y, half width v_q.z, from the top clockwise over the fraction (v_q.x = frac + 2 x n: n segments with soft gaps, 0 none), its head brightest.
     905 a soft fill (uv the unit disc in the shape's frame, its middle angle along +x; outer edge at 0.94): v_q.y inner radius / outer, v_q.z half span + 10 x mode: 0 a shelter dome (a fill rising to a lit rim, a slow shimmer), 1 a flat fill, 2 a dark veil, 3 a rim only; v_q.x its strength 0..1.>*/
  if (v_k > 899.5 && v_k < 905.5) { float tt = u_t; vec3 L = vec3(0.0);
    if (v_k < 900.5) { float m50 = mod(v_q.x, 50.0), md = mod(m50, 3.0), fl = floor(m50 / 3.0 + 0.001), hw = mod(floor(v_q.x / 50.0 + 0.001), 400.0) / 4.0, hv = floor(v_q.x / 20000.0 + 0.001) / 4.0; vec2 p = vec2(v_q.y, v_q.z) + u * vec2(hw, hv);
      float fL = mod(fl, 2.0), fR = mod(floor(fl / 2.0 + 0.001), 2.0), fT = mod(floor(fl / 4.0 + 0.001), 2.0), fB = floor(fl / 8.0 + 0.001);
      float ex = u.x < 0.0 ? mix(9.0, (1.0 + u.x) * hw, fL) : mix(9.0, (1.0 - u.x) * hw, fR), ey = u.y < 0.0 ? mix(9.0, (1.0 + u.y) * hv, fT) : mix(9.0, (1.0 - u.y) * hv, fB);
      float fe = clamp(min(ex, ey) / 0.45, 0.0, 1.0); fe = fe * fe * (3.0 - 2.0 * fe);
      float h = fbm(p * 0.16 + vec2(tt * 0.01, tt * 0.045)), haze = smoothstep(0.42, 0.86, h), veil = smoothstep(0.35, 0.75, n2(p * 0.07 - vec2(tt * 0.006, tt * 0.015)));
      vec2 mq = p * 1.1 + vec2(0.0, tt * 0.18), cc = floor(mq); float mh = h1(cc + 3.7); vec2 mp = fract(mq) - 0.5 - (vec2(h1(cc + 1.1), h1(cc + 2.3)) - 0.5) * 0.6; float mote = step(0.88, mh) * exp(-dot(mp, mp) / 0.006) * (0.55 + 0.45 * sin(tt * 1.7 + mh * 40.0));
      vec3 C = col * (haze * 0.2 + veil * 0.05);
      if (md > 0.5 && md < 1.5) C += col * 0.12 * smoothstep(0.55, 1.0, sin(p.y * 0.55 - tt * 1.2 + h * 3.0)) * (0.4 + 0.6 * haze);
      if (md > 1.5) C = C * 0.7 + vec3(0.85, 0.72, 0.45) * mote * 0.45; else C += vec3(0.98, 0.88, 0.82) * mote * 0.3;
      L = C * fe; }
    if (v_k > 901.5 && v_k < 902.5) { float fl = floor(v_q.x / 2.0 + 0.0001), pr = clamp(v_q.x - fl * 2.0, 0.0, 1.0), hu = mod(fl, 2.0), nx = mod(floor(fl / 2.0 + 0.001), 2.0), ec = mod(floor(fl / 4.0 + 0.001), 2.0), fi = mod(floor(fl / 8.0 + 0.001), 2.0);
      float R = r / 0.94, r0 = clamp(v_q.y, 0.0, 0.97), hs = v_q.z, an = abs(atan(u.y, u.x)), din = min(R - r0, 1.0 - R); if (r0 < 0.01) din = 1.0 - R; if (hs < 3.1) din = min(din, (hs - an) * R);
      float ew = 0.035, ins = smoothstep(-ew * 0.5, ew * 0.5, din), eg = exp(-sq(din / ew)) * step(-ew * 2.0, din); vec3 C = col; float A = 0.0;
      if (fi > 0.5) { A = ins * 0.42 * pr + eg * 0.3 * pr; C = mix(col, vec3(1.0), 0.35 * pr); }
      else { float bR = mix(1.0, r0, pr), band = exp(-sq((R - bR) / 0.045)) * ins * (1.0 - hu) * step(0.02, pr), sh = 0.85 + 0.15 * n2(u * 3.0 + vec2(tt * 0.2, 0.0));
        A = ins * (hu > 0.5 ? 0.06 : nx > 0.5 ? 0.06 + 0.14 * pr : 0.04) * sh + eg * (nx > 0.5 ? 0.75 : 0.45) + band * (nx > 0.5 ? 0.42 : 0.22);   /* (v482 KE round 3: a soft even wash, the true edge bright) */
        if (ec > 0.5) { float R2 = R / 0.8, d2 = min(R2 - r0, 1.0 - R2); if (r0 < 0.01) d2 = 1.0 - R2; if (hs < 3.1) d2 = min(d2, (hs - an) * R2); A += exp(-sq(d2 / 0.03)) * 0.6 * step(-0.06, d2); }
        C = mix(col, vec3(1.0), clamp(band * 0.45 + eg * 0.12, 0.0, 0.6)); }
      float a = clamp(A * v_c.a, 0.0, 0.92); gl_FragColor = vec4(C * a, a); return; }
    if (v_k > 902.5 && v_k < 903.5) { float md = v_q.z, asp = max(1.0, v_q.y), x = u.x / 0.95, y = u.y / 0.9, din = min((1.0 - abs(x)) * asp, 1.0 - abs(y)), ins = smoothstep(-0.06, 0.06, din), eg = exp(-sq(din / 0.12)) * step(-0.25, din); vec3 C = col; float A = 0.0;
      if (md < 0.5) { float fl = floor(v_q.x / 2.0 + 0.0001), pr = clamp(v_q.x - fl * 2.0, 0.0, 1.0), hu = mod(fl, 2.0), nx = mod(floor(fl / 2.0 + 0.001), 2.0), fi = mod(floor(fl / 8.0 + 0.001), 2.0);
        if (fi > 0.5) { A = ins * 0.42 * pr + eg * 0.3 * pr; C = mix(col, vec3(1.0), 0.35 * pr); }
        else { float band = exp(-sq((abs(y) - (1.0 - pr)) / 0.08)) * ins * (1.0 - hu) * step(0.02, pr), sh = 0.85 + 0.15 * n2(vec2(x * asp * 0.7 - tt * 0.6, y * 2.0));
          A = ins * (hu > 0.5 ? 0.06 : nx > 0.5 ? 0.06 + 0.14 * pr : 0.04) * sh + eg * (nx > 0.5 ? 0.7 : 0.42) + band * (nx > 0.5 ? 0.4 : 0.2); C = mix(col, vec3(1.0), clamp(band * 0.45 + eg * 0.1, 0.0, 0.6)); } }
      if (md > 0.5 && md < 1.5) { float k = clamp(v_q.x, 0.0, 1.0), d = abs(y), core = exp(-sq(d / 0.25)), side = 1.0 - smoothstep(0.55, 1.0, d), th = 1.0 - k * 1.1, kin = smoothstep(th - 0.15, th, abs(x)), ends = 1.0 - smoothstep(0.9, 1.0, abs(x)), bp = fract(tt * 0.7) * 2.0 - 1.0, bead = exp(-sq((x - bp) * asp / 1.6)) * core;
        A = (side * (0.18 + 0.22 * k) + core * kin * (0.4 + 0.4 * k) + bead * 0.35) * ends; C = mix(col, vec3(1.0), clamp(core * kin * k * 0.5 + bead * 0.4, 0.0, 0.8)); }
      if (md > 1.5 && md < 2.5) { float d = abs(y), core = exp(-sq(d / 0.3)), run = 0.65 + 0.35 * sin(x * asp * 1.4 - tt * 5.0), ends = smoothstep(-1.0, -0.85, x) * (1.0 - smoothstep(0.85, 1.0, x)); A = core * run * 0.75 * ends; C = mix(col, vec3(1.0), core * 0.3); }
      if (md > 2.5 && md < 3.5) A = ins * clamp(v_q.x, 0.0, 1.0) * (0.85 + 0.15 * n2(vec2(x * asp * 0.5, y * 1.5 + tt * 0.3)));
      if (md > 3.5) A = eg * clamp(v_q.x, 0.0, 1.0);
      float a = clamp(A * v_c.a, 0.0, 0.92); gl_FragColor = vec4(C * a, a); return; }
    if (v_k > 903.5 && v_k < 904.5) { float n = floor(v_q.x / 2.0 + 0.0001), fr = clamp(v_q.x - n * 2.0, 0.0, 1.0), rad = v_q.y, hw = max(0.004, v_q.z), d = abs(r - rad), band = 1.0 - smoothstep(hw * 0.55, hw, d);
      float tq = fract((atan(u.y, u.x) + 1.5707963) / 6.2831853 + 1.0), on = fr > 0.999 ? 1.0 : 1.0 - smoothstep(fr - 0.004, fr + 0.004, tq);
      if (n > 0.5) { float s = fract(tq * n); on *= smoothstep(0.0, 0.08, s) * (1.0 - smoothstep(0.92, 1.0, s)); }
      float head = exp(-sq((tq - fr) / 0.03)) * step(fr, 0.999) * step(0.001, fr), A = band * on * (0.8 + 0.2 * (1.0 - d / hw)) + band * head * 0.5; vec3 C = mix(col, vec3(1.0), head * 0.5);
      float a = clamp(A * v_c.a, 0.0, 0.95); gl_FragColor = vec4(C * a, a); return; }
    if (v_k > 904.5) { float md = floor(v_q.z / 10.0 + 0.001), hs = v_q.z - md * 10.0, k = clamp(v_q.x, 0.0, 1.0), R = r / 0.94, r0 = clamp(v_q.y, 0.0, 0.97), an = abs(atan(u.y, u.x)), din = min(R - r0, 1.0 - R); if (r0 < 0.01) din = 1.0 - R; if (hs < 3.1) din = min(din, (hs - an) * R);
      float ins = smoothstep(-0.02, 0.03, din), eg = exp(-sq(din / 0.04)) * step(-0.08, din); vec3 C = col; float A = 0.0;
      if (md < 0.5) { float sh = 0.85 + 0.15 * sin(tt * 2.0 + an * 3.0 + R * 6.0); A = ins * (0.05 + 0.2 * smoothstep(0.3, 1.0, R)) * sh * k + eg * 0.55 * k; C = mix(col, vec3(1.0), eg * 0.3); }
      if (md > 0.5 && md < 1.5) A = ins * k * (0.9 + 0.1 * n2(u * 4.0 + vec2(tt * 0.3)));
      if (md > 1.5 && md < 2.5) A = (1.0 - smoothstep(0.7, 1.0, R)) * k;
      if (md > 2.5) A = eg * k;
      float a = clamp(A * v_c.a, 0.0, 0.92); gl_FragColor = vec4(C * a, a); return; }
    L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
  /*</KE-FX>*/
  /*<XE-FX kinds 1000..1003 (v484 XE: 20zzk3-cath-props.js, 20zzk3b-cath-pieces.js, 20zzk4-cath-sky.js: the Cathedral of Uncreation's light). A standalone block before the chain (always returns), separate ifs inside. All four are added light (nothing laid over); every edge feathered, glow only; v_c its colour, v_c.a its strength.
     1000 the deep under a polished floor, over a rectangle of floor (uv -1..1; v_q.x packed as KE's 900: mode + 3 x its edges + 50 x round(half width x 4) + 20000 x round(half height x 4); v_q.y / v_q.z its middle in the deep's own space, tiles: the caller slides that space slower than the floor, so the stars lie far below it): two depths of stars, the brightest with a four-point glint, a faint nebula (mode 0 plum and mint, 2 coral and gold).
     1001 the abyss over a rectangle of open gap (packed as 1000; v_q.y / v_q.z its middle in the world): a haze far below in slow breaths, motes rising, (mode 0) pale shafts climbing, (mode 1) the hollow sphere's own small stars, (mode 2) a coral warmth; only the edges against the floor feathered.
     1002 a candle flame (uv.x across; uv.y -1 its tip .. 1 its foot on the wick): v_q.x 1 alive (it sways and breathes) / 0.5 still; v_q.y its phase.
     1003 the deep under a round floor (uv the unit disc, feathered at its rim): v_q.x its radius in tiles + 100 x mode; v_q.y / v_q.z its middle in the deep's space: the same field as 1000.>*/
  if (v_k > 999.5 && v_k < 1003.5) { float tt = u_t; vec3 L = vec3(0.0);
    if (v_k > 1001.5 && v_k < 1002.5) { float lv = step(0.75, v_q.x), ph = v_q.y, y = (1.0 - u.y) * 0.5, sway = lv * (sin(tt * 9.0 + ph) + sin(tt * 5.3 + ph * 1.7)) * 0.08 * y * y, x = u.x - sway;
      float w = 0.64 * sqrt(max(y, 0.0)) * (1.0 - y) * 2.0 * (1.0 + lv * 0.08 * sin(tt * 13.0 + ph * 3.0)) + 0.001;
      float b = (1.0 - smoothstep(w * 0.25, w + 0.02, abs(x))) * smoothstep(0.0, 0.06, y) * (1.0 - smoothstep(0.9, 1.0, y)), core = (1.0 - smoothstep(0.0, w * 0.55 + 0.01, abs(x))) * smoothstep(0.02, 0.2, y) * (1.0 - smoothstep(0.35, 0.8, y));
      L = col * b * 0.9 + vec3(1.0, 0.97, 0.88) * core * 0.9 + vec3(0.3, 0.5, 1.0) * b * (1.0 - smoothstep(0.0, 0.14, y)) * 0.45 + col * exp(-(x * x * 5.0 + sq(y - 0.35) * 6.0)) * 0.2;
      L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    vec2 p = vec2(0.0); float fe = 1.0, md = 0.0;
    if (v_k > 1002.5) { float R = mod(v_q.x, 100.0); md = floor(v_q.x / 100.0 + 0.001); p = vec2(v_q.y, v_q.z) + u * R; fe = 1.0 - smoothstep(0.9, 0.985, r); }
    else { float m50 = mod(v_q.x, 50.0), fl = floor(m50 / 3.0 + 0.001), hw = mod(floor(v_q.x / 50.0 + 0.001), 400.0) / 4.0, hv = floor(v_q.x / 20000.0 + 0.001) / 4.0; md = mod(m50, 3.0); p = vec2(v_q.y, v_q.z) + u * vec2(hw, hv);
      float fL = mod(fl, 2.0), fR = mod(floor(fl / 2.0 + 0.001), 2.0), fT = mod(floor(fl / 4.0 + 0.001), 2.0), fB = floor(fl / 8.0 + 0.001);
      float ex = u.x < 0.0 ? mix(9.0, (1.0 + u.x) * hw, fL) : mix(9.0, (1.0 - u.x) * hw, fR), ey = u.y < 0.0 ? mix(9.0, (1.0 + u.y) * hv, fT) : mix(9.0, (1.0 - u.y) * hv, fB);
      fe = clamp(min(ex, ey) / (v_k < 1000.5 ? 0.3 : 0.45), 0.0, 1.0); fe = fe * fe * (3.0 - 2.0 * fe); }
    if (v_k > 1000.5 && v_k < 1001.5) { float h = fbm(p * 0.14 + vec2(tt * 0.008, tt * 0.03)), haze = smoothstep(0.4, 0.86, h), veil = smoothstep(0.35, 0.75, n2(p * 0.07 - vec2(tt * 0.005, tt * 0.012)));
      vec2 mq = p + vec2(0.0, tt * 0.14), cc = floor(mq); float mh = h1(cc + 3.7); vec2 mp = fract(mq) - 0.5 - (vec2(h1(cc + 1.1), h1(cc + 2.3)) - 0.5) * 0.6; float mote = step(0.86, mh) * exp(-dot(mp, mp) / 0.005) * (0.55 + 0.45 * sin(tt * 1.5 + mh * 40.0));
      vec3 C = col * (haze * 0.16 + veil * 0.04) + mix(vec3(1.0, 0.86, 0.6), col, md > 1.5 ? 0.1 : 0.6) * mote * 0.4;
      if (md < 0.5) C += col * 0.07 * smoothstep(0.6, 1.0, sin(p.x * 0.7 + h * 4.0)) * haze;
      if (md > 0.5 && md < 1.5) { vec2 g1 = p * 2.1, c1 = floor(g1); float a1 = h1(c1 + 7.1); vec2 d1 = fract(g1) - 0.5 - (vec2(h1(c1 + 1.3), h1(c1 + 4.7)) - 0.5) * 0.7; C += mix(vec3(1.0, 0.92, 0.78), col, 0.5) * step(0.6, a1) * exp(-dot(d1, d1) / 0.004) * (0.6 + 0.4 * sin(tt * (0.7 + a1 * 2.0) + a1 * 50.0)) * 0.6; }
      if (md > 1.5) C += vec3(0.9, 0.45, 0.42) * 0.05 * veil;
      L = C * fe; }
    else { vec2 g1 = p * 2.6, c1 = floor(g1); float a1 = h1(c1 + 7.1); vec2 d1 = fract(g1) - 0.5 - (vec2(h1(c1 + 1.3), h1(c1 + 4.7)) - 0.5) * 0.7;
      float s1 = step(0.66, a1) * exp(-dot(d1, d1) / 0.0035) * (0.65 + 0.35 * sin(tt * (0.7 + a1 * 2.3) + a1 * 50.0));
      vec2 g2 = p * 1.05 + 13.7, c2 = floor(g2); float a2 = h1(c2 + 2.9); vec2 d2 = fract(g2) - 0.5 - (vec2(h1(c2 + 5.3), h1(c2 + 8.1)) - 0.5) * 0.6; float e2 = dot(d2, d2);
      float s2 = step(0.74, a2) * (exp(-e2 / 0.0012) + 0.3 * exp(-e2 / 0.02)) * (0.75 + 0.25 * sin(tt * 1.1 + a2 * 31.0)), g4 = step(0.93, a2) * exp(-min(abs(d2.x), abs(d2.y)) * 26.0) * exp(-e2 / 0.03) * 0.8;
      float neb = smoothstep(0.42, 0.92, n2(p * 0.19 + vec2(tt * 0.004, 0.0)) * 0.62 + n2(p * 0.47 + 9.0) * 0.38);
      vec3 C = mix(vec3(1.0, 0.9, 0.72), col, 0.55) * s1 * 0.5 + col * (s2 + g4) * 0.95;
      if (md < 1.5) C += vec3(0.42, 0.3, 0.78) * neb * 0.085 + col * neb * 0.02; else C += vec3(0.85, 0.42, 0.42) * neb * 0.06;
      L = C * fe; }
    L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
  /*</XE-FX>*/
  /*<YE-FX kinds 1004..1005 (v485 YE: 20zzk3-cath-props.js, 20zzk4-cath-sky.js: Rift 12's three elemental dungeons' light). A standalone block (always returns), separate ifs inside; both added light (nothing laid over), every edge feathered. Rect packing as XE-FX 1000 (v_q.x mode + 3 x edges + 50 x round(half width x 4) + 20000 x round(half height x 4); v_q.y / v_q.z the rect's middle in world tiles).
     1004 the Storm Belfry's abyss over a rectangle of open gap: storm clouds drifting far below, faintly lit, and SILENT SHEET LIGHTNING: v_c.rg the flash's middle (world tiles / 64), v_c.b the clouds' strength, v_c.a 0.5 + 0.5 x the flash (0.5: none).
     1005 a dungeon floor's own light over a rectangle of floor, on its inlay (the same geometry as 20zzk3's litFloor / stmFloor, 6-tile period): mode 0 the Radiant Nave (a gleam sliding round the gold rings, the sun medallions breathing, slow window light), mode 1 the Storm Belfry (pulses of light running along the gold circuit's traces, the pads flickering), mode 2 either held still (reduced motion; v_c.b > v_c.g: the nave).>*/
  if (v_k > 1003.5 && v_k < 1005.5) { vec3 L = vec3(0.0); float m50 = mod(v_q.x, 50.0), fl = floor(m50 / 3.0 + 0.001), hw = mod(floor(v_q.x / 50.0 + 0.001), 400.0) / 4.0, hv = floor(v_q.x / 20000.0 + 0.001) / 4.0, md = mod(m50, 3.0); vec2 p = vec2(v_q.y, v_q.z) + u * vec2(hw, hv);
    float fL = mod(fl, 2.0), fR = mod(floor(fl / 2.0 + 0.001), 2.0), fT = mod(floor(fl / 4.0 + 0.001), 2.0), fB = floor(fl / 8.0 + 0.001);
    float ex = u.x < 0.0 ? mix(9.0, (1.0 + u.x) * hw, fL) : mix(9.0, (1.0 - u.x) * hw, fR), ey = u.y < 0.0 ? mix(9.0, (1.0 + u.y) * hv, fT) : mix(9.0, (1.0 - u.y) * hv, fB);
    float fe = clamp(min(ex, ey) / (v_k < 1004.5 ? 1.4 : 0.3), 0.0, 1.0); fe = fe * fe * (3.0 - 2.0 * fe);
    if (v_k < 1004.5) { float tt = u_t; vec2 q = p * 0.24 + vec2(tt * 0.02, tt * 0.007); float c1 = fbm(q), c2 = fbm(q * 2.1 + vec2(5.1, 1.3) - vec2(tt * 0.015, 0.0)), cl = smoothstep(0.42, 0.82, c1) * (0.5 + 0.5 * c2), rim = smoothstep(0.5, 0.62, c1) * (1.0 - smoothstep(0.62, 0.78, c1));
      float ca = fbm(q - vec2(0.0, 0.26)), und = smoothstep(0.0, 0.1, ca - c1) * smoothstep(0.4, 0.62, ca);   /* (v485 YE polish: the clouds' undersides lit gold from below, as by the circuits above; the gaps between them stay dark) */
      vec3 C = (vec3(0.36, 0.44, 0.62) * cl * 0.2 + vec3(0.55, 0.62, 0.8) * rim * 0.06 + vec3(1.0, 0.78, 0.32) * und * (0.22 + 0.06 * sin(tt * 0.7 + p.x * 0.13))) * v_c.b;
      float fi = max(0.0, v_c.a - 0.5) * 2.0, d = length(p - v_c.rg * 64.0), fd = exp(-d * d / 40.0); C += vec3(0.8, 0.86, 1.0) * fi * fd * (cl * cl * 0.7 + rim * 0.45) + vec3(1.0, 0.88, 0.55) * fi * exp(-d * d / 8.0) * cl * 0.3;
      L = min(C * fe, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
    { vec2 q = mod(p, 6.0); float still = step(1.5, md), tm = u_t * (1.0 - still); vec2 cl = floor(p / 6.0); vec3 C = vec3(0.0);
      if ((still < 0.5 && md < 0.5) || (still > 0.5 && col.b > col.g)) { vec2 a = q - 3.0; float dA = length(a), an = atan(a.y, a.x), ph = h1(cl + 3.3) * 6.2832;
        float gleam = exp(-sq((dA - 2.36) / 0.1)) * pow(0.5 + 0.5 * cos(an - tm * 0.35 - ph), 10.0) * (1.0 - still * 0.6), med = exp(-dA * dA / 0.35) * (0.6 + 0.4 * sin(tm * 0.8 + ph));
        vec2 s = q - floor(q / 3.0 + 0.5) * 3.0; float cor = exp(-dot(s, s) / 0.02) * (0.55 + 0.45 * sin(tm * 1.3 + h1(floor(p / 3.0)) * 30.0)), win = smoothstep(0.55, 0.85, n2(p * 0.12 + vec2(tm * 0.01, -tm * 0.006)));
        C = col * (gleam * 0.55 + med * 0.3 + win * 0.05) + vec3(1.0, 0.95, 0.85) * cor * 0.3; }
      else { float dH = abs(q.y - 1.5), dV = abs(q.x - 1.5), dA = (q.x > 1.5 && q.x < 4.5) ? abs(q.y - 4.5) : 9.0, dB = (q.y >= 4.5 || q.y <= 1.5) ? abs(q.x - 4.5) : 9.0;
        float sH = fract(p.x / 18.0 - tm * 0.3 + h1(vec2(cl.y, 1.7))), sV = fract(p.y / 18.0 - tm * 0.26 + h1(vec2(cl.x, 4.1))), sa = (q.x > 1.5 && q.x < 4.5 && dA < 0.3) ? q.x - 1.5 : (q.y >= 4.5 ? q.y - 1.5 : q.y + 4.5), sL = fract(sa / 6.0 - tm * 0.45 + h1(cl + 9.2));
        float pH = smoothstep(0.78, 0.97, sH) * (1.0 - smoothstep(0.97, 1.0, sH)), pV = smoothstep(0.78, 0.97, sV) * (1.0 - smoothstep(0.97, 1.0, sV)), pL = smoothstep(0.7, 0.96, sL) * (1.0 - smoothstep(0.96, 1.0, sL)), mv = 1.0 - still;
        float dL = min(dA, dB), gl = (exp(-dH * dH / 0.0025) + 0.25 * exp(-dH * dH / 0.03)) * 0.07 + (exp(-dH * dH / 0.008) * 0.55 + 0.4 * exp(-dH * dH / 0.05)) * 1.3 * pH * mv + (exp(-dV * dV / 0.0025) + 0.25 * exp(-dV * dV / 0.03)) * 0.07 + (exp(-dV * dV / 0.008) * 0.55 + 0.4 * exp(-dV * dV / 0.05)) * 1.3 * pV * mv + (exp(-dL * dL / 0.0025) + 0.25 * exp(-dL * dL / 0.03)) * 0.06 + (exp(-dL * dL / 0.008) * 0.55 + 0.4 * exp(-dL * dL / 0.05)) * 1.1 * pL * mv;   /* (v492 WV: a pulse's light a soft feathered glow along the trace, not a hard bright line: the user, "feather out the edges of the rays") */
        float pd = length(q - 1.5), vi = length(q - 4.5), fk = step(0.6, h1(cl + floor(tm * 7.0) * 0.37)) * mv; gl += exp(-pd * pd / 0.04) * (0.1 + 0.3 * fk) + exp(-vi * vi / 0.01) * 0.22;
        C = mix(col, vec3(1.0, 0.98, 0.86), 0.3) * gl; }
      L = C * fe; }
    L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
  /*</YE-FX>*/
  /*<WV-FX kinds 1110..1119 (v488 WV: 20zzk3d-storm-levels-gl.js: the Storm Belfry's islands at their levels, its zip lines and storm launchers). A standalone block (always returns), separate ifs inside. 1110..1112 laid over (solid: they stand over the abyss and the slate), 1113 added light; every edge feathered (a cliff fades into the storm, a part's rim antialiased).
     1110 the depth wash over ONE tile (uv -1..1 its square): its four corners' shadow (v_q.x: 4 x 5 bits, c00 + 32 c10 + 1024 c01 + 32768 c11) and haze (v_q.y, the same), bilinear across the tile so neighbours join; v_q.z the tile (x + 1024 y); v_c the haze's colour, v_c.a the strength: an island's shadow on the abyss far below (a cold near-black: laid on open abyss only) and the storm's haze lying over a low island (slow wisps drifting).
     (v493 WV: 1111 is now an island's FOOTING: a cornice moulding, dressed stone courses, a rounded rock keel under the whole island fading into the deep; its v_q packing is written at the 1111 branch.) 1111 a cliff face under an island's southern edge (uv.x across the run of columns, uv.y -1 its top .. 1 the drawn depth): v_q.x the run's middle (world x), v_q.y round(half width x 4) + 256 x round(drawn depth x 16), v_q.z round(the level's full depth x 16) + 256 x ends (1 the left end free, 2 the right) + 1024 x level; v_c the haze's colour: wet slate in strata, buttress columns lit from the left, a copper seam under the lip, the floor's gold circuit traces running on down it, an underside of hanging spires fading into the storm (lower islands hazier).
     1112 a part of a station or a pad, shaded in its matter (v_q.x mode + 16 x matter: 0 slate, 1 copper, 2 brass, 3 gunmetal, 4 copper cable (twisted), 5 live gold): mode 0 an upright column (uv.y -1 top .. 1 foot; v_q.z its top's share of its width), 1 a rod between two points (uv.x along, uv.y across; v_q.z its screen angle; v_q.y round(half length / half width x 10) x 4 + caps (1 the start round, 2 the end round)), 2 a disc (uv the unit disc; v_q.y its face: 0 plain, 1 a coiled storm pad seen from above, 2 a pulley wheel (v_q.z its turn), 3 a plate with the bolt emblem), 3 a ball, 4 a panel (uv -1..1; v_q.z 0 a top face, 1 a front face, 2 a side; v_q.y 0 plain, 1 gold circuit, 2 riveted), 5 a ring (a torus seen from above: its tube from radius v_q.z to 1).
     1113 a storm pad's light (uv the unit disc, an ellipse on the floor): v_q.x charge 0..1 + 10 x mode (0 a launcher: a spiral of current winding in, faster and brighter as it charges, crackling near full; 1 a zip station's boarding ring: a slow gold pulse; 2 a landing pad's target rings), v_q.y seed, v_q.z the burst 0..1 (a flash and a ring racing out).
     v490 WV: 1111 / 1112 take a land (pal 0 storm slate + copper + brass, 1 the Radiant Nave's white marble + rose gold + pale gold, 2 the Eclipsed Crypt's obsidian + violet silver + silver: 1111 v_q.z + 4096 x pal, 1112 v_q.x + 128 x pal); 1112 disc face 4 a gate ring on its edge;
     1115 a gate ring's membrane of energy (added; uv the unit disc in the ring's plane): v_q.x how ready, v_q.z a flash; 1116 the zooming machine's rail, ONE strip with Q.lstrip (added): a violet tube, chevrons of light running the way it last shot (v_q.x seed + 50: b -> a).
     1114 a launch's arc trail, added light, laid as ONE strip with Q.lstrip (no links, no beads): a gold-white core, two crackling filaments writhing about it, beads of light running to the head; v_q.x seed, v_q.y the share of the way to its head (its alpha per station fades the tail).
     (1112 mode 6: a soft shadow line on the ground, e.g. a cable's far below it: col its colour, v_c.a its darkness.)>*/
  if (v_k > 1109.5 && v_k < 1119.5) { float tt = u_t;
    if (v_k < 1110.5) { vec2 f = u * 0.5 + 0.5; float q = floor(v_q.x + 0.5), s00 = mod(q, 32.0); q = floor(q / 32.0 + 0.001); float s10 = mod(q, 32.0); q = floor(q / 32.0 + 0.001); float s01 = mod(q, 32.0), s11 = floor(q / 32.0 + 0.001);
      float w = floor(v_q.y + 0.5), h00 = mod(w, 32.0); w = floor(w / 32.0 + 0.001); float h10 = mod(w, 32.0); w = floor(w / 32.0 + 0.001); float h01 = mod(w, 32.0), h11 = floor(w / 32.0 + 0.001);
      float s = mix(mix(s00, s10, f.x), mix(s01, s11, f.x), f.y) / 31.0, h = mix(mix(h00, h10, f.x), mix(h01, h11, f.x), f.y) / 31.0, tz = floor(v_q.z + 0.5);
      vec2 p = vec2(mod(tz, 1024.0), floor(tz / 1024.0 + 0.001)) + f;
      float as = s * 0.7 * (0.82 + 0.3 * n2(p * 0.45 + vec2(tt * 0.02, 0.0))), wi = n2(p * 0.3 + vec2(tt * 0.05, tt * 0.017)) * 0.66 + n2(p * 0.71 - vec2(tt * 0.03, tt * 0.05)) * 0.34, wi2 = n2(p * 0.9 - vec2(tt * 0.08, 0.0)), ah = h * (0.2 + 0.34 * smoothstep(0.35, 0.78, wi) + 0.08 * wi2);   /* (three plain noises, no fbm: the wash covers much of the screen) */
      vec3 SH = col * 0.07, HZ = col * (0.85 + 0.4 * smoothstep(0.5, 0.85, wi));
      float A = clamp(ah + as * (1.0 - ah), 0.0, 0.95) * v_c.a; vec3 P = (HZ * ah + SH * as * (1.0 - ah)) * v_c.a;
      gl_FragColor = vec4(P, A); return; }
    if (v_k < 1111.5) { float q0 = floor(v_q.x + 0.5), qy = floor(v_q.y + 0.5), hw = mod(qy, 256.0) / 4.0, H = mod(floor(qy / 256.0 + 0.001), 256.0) / 16.0, kdx = floor(qy / 65536.0 + 0.001) / 2.0 - 64.0, mid = mod(q0, 1024.0) / 2.0, khw = max(floor(q0 / 1024.0 + 0.001) / 2.0, 0.5);
      float qz = floor(v_q.z + 0.5), D = max(mod(qz, 256.0) / 16.0, 0.3), fl = mod(floor(qz / 256.0 + 0.001), 4.0), lv = mod(floor(qz / 1024.0 + 0.001), 4.0), pal = mod(floor(qz / 4096.0 + 0.001), 4.0), kb = floor(qz / 16384.0 + 0.001) / 4.0;   /* (v493 WV: an island's FOOTING: v_q.x run middle x 2 + 1024 x the island's keel half width x 2; v_q.y half width x 4 + 256 x drawn depth x 16 + 65536 x (keel middle - run middle + 64) x 2; v_q.z depth x 16 + 256 x free ends + 1024 x level + 4096 x land + 16384 x (the island's base line under this run's top) x 4) */
      vec3 BASE = pal < 0.5 ? vec3(0.32, 0.36, 0.43) : pal < 1.5 ? vec3(0.86, 0.82, 0.85) : pal < 2.5 ? vec3(0.13, 0.11, 0.19) : vec3(0.3, 0.2, 0.15), RIM = pal < 0.5 ? vec3(0.42, 0.52, 0.7) : pal < 1.5 ? vec3(1.0, 0.86, 0.93) : pal < 2.5 ? vec3(0.62, 0.5, 1.0) : vec3(0.55, 0.95, 0.6), ULT = pal < 0.5 ? vec3(0.95, 0.68, 0.26) : pal < 1.5 ? vec3(1.0, 0.7, 0.86) : pal < 2.5 ? vec3(0.6, 0.45, 1.0) : vec3(0.75, 0.55, 1.0);
      float fx = mid + u.x * hw, d = (u.y * 0.5 + 0.5) * H, eL = mod(fl, 2.0) > 0.5 ? fx - (mid - hw) : 9.0, eR = fl > 1.5 ? (mid + hw) - fx : 9.0, ee = min(eL, eR);
      float kx = (fx - (mid + kdx)) / khw, prof = pow(max(0.0, 1.0 - kx * kx), 0.6), kd = 0.35 + D * prof * (0.92 + 0.16 * (n2(vec2(fx * 0.3, 4.7)) - 0.5)), dd = d - kb;   /* (the keel: one smooth rounded underside under the whole island, deepest at its middle) */
      float a = smoothstep(0.0, 0.03, d) * (1.0 - smoothstep(max(kd * 0.5, 0.12) - 0.12, kd * 1.04, dd)) * smoothstep(-0.02, 0.16, ee - max(dd, 0.0) * 0.45) * (1.0 - smoothstep(H - 0.04, H, d) * step(H + 0.05, kb + kd));   /* (opaque down to the base line, then the keel fading into the deep; a free end rounds in as it goes down; no hard foot anywhere) */
      if (a < 0.004) { gl_FragColor = vec4(0.0); return; }
      float cy = d / 0.42, ci = floor(cy), cf = fract(cy), bx = fx / 0.95 + 0.5 * mod(ci, 2.0), bf = fract(bx);   /* (dressed stone courses under the cornice, giving way to the rock of the keel) */
      float mas = 1.0 - smoothstep(kb + 0.2, kb + 1.4, d), jh = 1.0 - smoothstep(0.0, 0.07, min(cf, 1.0 - cf)), jv = 1.0 - smoothstep(0.0, 0.035, min(bf, 1.0 - bf)), joint = max(jh, jv) * mas * smoothstep(0.24, 0.34, d);
      float blk = h1(vec2(floor(bx), ci)) - 0.5, rock = fbm(vec2(fx * 0.55, d * 0.8)), grain = n2(vec2(fx * 5.0, d * 7.0));
      vec3 C = BASE * (0.84 + 0.1 * blk * mas + (0.3 * rock + 0.08 * grain - 0.17) * (1.0 - 0.6 * mas)); C *= 1.0 - 0.34 * joint;
      float roll = exp(-sq((d - 0.08) / 0.05)), under = exp(-sq((d - 0.19) / 0.05)); C += RIM * 0.32 * roll; C *= 1.0 - 0.28 * under;   /* (a rounded moulding under the cornice: lit, its shadow under it) */
      C *= 0.6 + 0.4 * (1.0 - smoothstep(0.0, kb + kd * 0.9, d)); C *= 0.8 + 0.2 * smoothstep(0.0, 1.2, ee);   /* (darker as it goes down; the free ends turn away from the light) */
      float sh = clamp(dd / max(kd, 0.3), 0.0, 1.0); C += ULT * 0.1 * smoothstep(0.4, 1.0, sh);   /* (the deep's own light catching the keel) */
      if (pal > 2.5) { float ro = fbm(vec2(fx * 0.9, d * 0.6)), rw = fract(fx * 0.55 + 0.35 * sin(d * 1.7 + fx * 0.3)), rt = 1.0 - smoothstep(0.03, 0.1 + 0.02 * d, abs(rw - 0.5)); C = BASE * (0.72 + 0.5 * ro) * (0.55 + 0.45 * (1.0 - smoothstep(0.0, kb + kd, d))); C = mix(C, vec3(0.2, 0.13, 0.08), rt * 0.65 * smoothstep(0.15, 0.5, d)); float mo = exp(-sq((d - 0.15) / 0.09)) * (0.55 + 0.45 * n2(vec2(fx * 2.3, 1.0))); C += RIM * mo * (0.42 + 0.14 * sin(tt * 1.6 + fx * 0.8)); C += RIM * 0.7 * step(0.985, h1(floor(vec2(fx * 6.0, d * 6.0)))) * (1.0 - smoothstep(0.0, 1.5, max(dd, 0.0))); C += ULT * 0.12 * smoothstep(0.4, 1.0, sh); }
      float hz = clamp(sh * (0.4 + 0.1 * (2.0 - lv)) + 0.04 * (2.0 - lv), 0.0, 0.8); C = mix(C, col, hz);
      a *= v_c.a; gl_FragColor = vec4(C * a, a); return; }
    if (v_k < 1112.5) { float qx = floor(v_q.x + 0.5), md = mod(qx, 16.0), mt = mod(floor(qx / 16.0 + 0.001), 8.0), pal = floor(qx / 128.0 + 0.001), sd = v_q.y, a = 0.0;   /* (v490 WV: pal as 1111's: each matter in its land's own) */ vec3 N = vec3(0.0, 0.0, 1.0); vec2 tp = u;
      if (md < 0.5) { float w = mix(clamp(v_q.z, 0.05, 1.0), 1.0, u.y * 0.5 + 0.5), x = u.x / w; a = (1.0 - smoothstep(0.84, 1.0, abs(x))) * (1.0 - smoothstep(0.96, 1.0, abs(u.y))); N = vec3(x, 0.0, sqrt(max(0.0, 1.0 - x * x))); tp = vec2(x * 1.2, u.y * 3.0); }
      else if (md < 1.5) { float qq = floor(v_q.y + 0.5), cap = mod(qq, 4.0), asp = max(floor(qq / 4.0 + 0.001) / 10.0, 1.0), y = u.y, ax = u.x * asp; sd = 0.0;
        if ((u.x < 0.0 && mod(cap, 2.0) > 0.5) || (u.x > 0.0 && cap > 1.5)) { float cx = sign(u.x) * (asp - 1.0); if (abs(ax) > abs(cx)) y = length(vec2(ax - cx, u.y)); }
        a = 1.0 - smoothstep(0.72, 1.0, abs(y)); vec2 pr = vec2(-sin(v_q.z), cos(v_q.z)); float yy = clamp(u.y, -1.0, 1.0); N = vec3(pr.x * yy, -pr.y * yy, sqrt(max(0.0, 1.0 - yy * yy))); tp = vec2(ax * 0.5, yy); }
      else if (md < 2.5) { float fc = floor(sd + 0.5); a = 1.0 - smoothstep(0.93, 1.0, r); float bev = smoothstep(0.8, 0.98, r); N = normalize(vec3(u.x * bev * 0.9, 0.7 - u.y * bev * 0.6, 0.72)); tp = u * 2.0;
        if (fc > 0.5 && fc < 1.5) { float an = atan(u.y, u.x), s = fract(an / 6.2832 + r * 4.2), coil = smoothstep(0.28, 0.42, s) * (1.0 - smoothstep(0.58, 0.72, s)) * step(0.22, r) * step(r, 0.8);
          mt = r > 0.82 ? 2.0 : r < 0.22 ? 2.0 : coil > 0.5 ? 1.0 : 0.0; if (coil > 0.0 && r > 0.22 && r < 0.8) { float cs = (s - 0.5) / 0.22; N = normalize(vec3(u.x / max(r, 0.01) * cs * 0.8, 0.7 - u.y / max(r, 0.01) * cs * 0.5, 0.75)); } else if (r >= 0.22 && r <= 0.82) N = normalize(vec3(0.0, 0.62, 0.78)) * 0.7; }
        else if (fc > 1.5 && fc < 2.5) { float an = atan(u.y, u.x) + v_q.z, sp = pow(abs(cos(an * 3.0)), 18.0), gro = exp(-sq((r - 0.9) / 0.03));
          a *= step(0.76, r) + (1.0 - step(0.76, r)) * max(step(r, 0.3), smoothstep(0.3, 0.8, sp)); mt = 2.0; N = normalize(vec3(u.x * 0.3, -u.y * 0.3, 1.0)); if (r < 0.3) N = normalize(vec3(u.x, -u.y, 0.9)); N *= 1.0 - gro * 0.6; }
        else if (fc > 3.5) { float t = (r - 0.72) / 0.28, an = atan(u.y, u.x); a *= smoothstep(-0.08, 0.06, t); float th = clamp(t, 0.0, 1.0) * 3.1416; N = normalize(vec3(u.x / max(r, 0.01), -u.y / max(r, 0.01), 0.0) * -cos(th) * 0.9 + vec3(0.0, 0.0, 1.0) * sin(th) + vec3(0.0, 0.25, 0.0));   /* (v490 WV, face 4: a gate ring standing on its edge (the quad's axes turn it): its tube, trims and runes) */
          mt = abs(t - 0.12) < 0.07 || abs(t - 0.9) < 0.07 ? 1.0 : 0.0; if (abs(t - 0.5) < 0.12 && pow(abs(cos(an * 6.0)), 30.0) > 0.4) mt = 5.0; tp = vec2(an * 3.0, t * 2.0); }
        else if (fc > 2.5) { vec2 p = u; float dd = 9.0; vec2 A1 = vec2(-0.1, -0.62), B1 = vec2(0.16, -0.06), C1 = vec2(-0.1, 0.02), D1 = vec2(0.12, 0.64);
          vec2 e = B1 - A1, w2 = p - A1; dd = min(dd, length(w2 - e * clamp(dot(w2, e) / dot(e, e), 0.0, 1.0))); e = C1 - B1; w2 = p - B1; dd = min(dd, length(w2 - e * clamp(dot(w2, e) / dot(e, e), 0.0, 1.0))); e = D1 - C1; w2 = p - C1; dd = min(dd, length(w2 - e * clamp(dot(w2, e) / dot(e, e), 0.0, 1.0)));
          if (dd < 0.07 && r < 0.8) mt = 5.0; else if (r > 0.84) mt = 2.0; } }
      else if (md < 3.5) { a = 1.0 - smoothstep(0.9, 1.0, r); N = vec3(u.x, -u.y, sqrt(max(0.0, 1.0 - r * r))); tp = u * 1.5; }
      else if (md < 4.5) { float m = max(abs(u.x), abs(u.y)), fc = floor(v_q.z + 0.5), pt = floor(sd + 0.5); a = 1.0 - smoothstep(0.97, 1.0, m); N = fc < 0.5 ? vec3(0.0, 0.78, 0.62) : fc < 1.5 ? vec3(0.0, -0.18, 0.98) : vec3(0.85, 0.0, 0.52);
        float bv = smoothstep(0.86, 0.98, m); N = normalize(N + vec3(abs(u.x) > abs(u.y) ? sign(u.x) : 0.0, abs(u.y) >= abs(u.x) ? -sign(u.y) : 0.0, 0.0) * bv * 0.8); tp = u * 1.7 + sd;
        if (pt > 0.5 && pt < 1.5 && (abs(u.x) < 0.045 || abs(abs(u.y) - 0.5) < 0.05) && m < 0.86) mt = 5.0;
        if (pt > 1.5 && length(abs(u) - vec2(0.82)) < 0.08) { mt = 2.0; N = normalize(vec3(abs(u) - vec2(0.82), 0.06) * vec3(sign(u.x), -sign(u.y), 1.0)); } }
      else if (md > 6.5) { float qq = v_q.z, kd = floor((qq + 4.0) / 10.0 + 0.001), an = qq - kd * 10.0, asp = max(sd, 0.2); sd = 0.0; vec2 p = vec2(u.x * asp, u.y), ca = vec2(cos(an), sin(an)), cb = vec2(-ca.y, ca.x);   /* (v492 WV, 7: a bridge's pieces, the quad's axes along and across it: v_q.y its aspect (half-length / half-width), v_q.z its angle on screen + 10 x the piece: 0 the deck (bevelled plates, a parapet down each side with a gold coping and posts, a lit inlay), 1 an abutment (a rounded landing slab, a gold trim), 2 the underside (a face under the deck's front edge, arched, fading into the deep)) */
        vec3 N0 = vec3(0.0, 0.78, 0.62); float rc = kd > 1.5 ? 0.0 : min(min(asp, 1.0) * (kd > 0.5 ? 0.6 : 0.34), 0.6); vec2 bq = abs(p) - vec2(asp - rc, 1.0 - rc); float dd = length(max(bq, 0.0)) + min(max(bq.x, bq.y), 0.0) - rc;
        vec2 gd = bq.x > 0.0 && bq.y > 0.0 ? normalize(bq) * sign(p) : bq.x > bq.y ? vec2(sign(p.x), 0.0) : vec2(0.0, sign(p.y)); vec2 gs = gd.x * ca + gd.y * cb;   /* (the edge's outward way, on screen (y down)) */
        if (kd < 0.5) { a = 1.0 - smoothstep(-0.05, 0.02, dd); float ay = abs(u.y), be = smoothstep(-0.16, 0.0, dd); mt = 0.0; tp = p * 1.3; N = N0 + vec3(gs.x, -gs.y, 0.0) * be * 0.9;
          if (ay > 0.7) { float t = (ay - 0.7) / 0.3, th = t * 3.1416, s0 = sign(u.y); vec2 os = cb * s0; N = N0 * sin(th) + vec3(os.x, -os.y, 0.0) * -cos(th) * 0.95; mt = abs(t - 0.5) < 0.13 ? 2.0 : 3.0;
            float fp = (fract(p.x / 1.4) - 0.5) * 1.4, pr = length(vec2(fp, (ay - 0.85) * 1.2)); if (pr < 0.15) { mt = 2.0; vec2 pd = (fp * ca + (ay - 0.85) * s0 * cb) / 0.15; N = vec3(pd.x, -pd.y, sqrt(max(0.0, 1.0 - dot(pd, pd)))); } }
          else { float fp = fract(p.x / 0.9) - 0.5, sx = (0.5 - abs(fp)) * 0.9, gr = 1.0 - smoothstep(0.012, 0.04, sx); N += vec3(ca.x, -ca.y, 0.0) * sign(fp) * gr * 0.7; sd = floor(p.x / 0.9) * 1.7;
            if (abs(fp * 0.9) / 0.15 + ay / 0.1 < 1.0) mt = 5.0; N = mix(normalize(N), vec3(0.0, -0.4, 0.55), smoothstep(0.52, 0.7, ay) * 0.45); } }
        else if (kd < 1.5) { a = 1.0 - smoothstep(-0.05, 0.02, dd); float be = smoothstep(-0.2, 0.0, dd); mt = abs(dd + 0.14) < 0.035 ? 2.0 : 0.0; tp = p * 1.4; N = N0 + vec3(gs.x, -gs.y, 0.0) * be * 0.9; }
        else { float fa = fract(p.x / 2.2) - 0.5, ar = sqrt(max(0.0, 1.0 - sq(fa * 2.0 / 0.78))), lim = 1.0 - 1.35 * ar, y01 = u.y * 0.5 + 0.5; a = (1.0 - smoothstep(lim - 0.16, lim, u.y)) * (1.0 - smoothstep(0.86, 1.0, abs(u.x))) * (1.0 - smoothstep(0.35, 1.0, u.y) * 0.8);
          mt = u.y < -0.8 ? 2.0 : 0.0; tp = vec2(p.x, u.y * 0.6); N = mix(vec3(0.0, -0.18, 0.98), vec3(0.0, -0.9, 0.2), y01 * 0.85) + vec3(0.0, u.y < -0.8 ? 0.6 : 0.0, 0.0); if (u.y > lim - 0.3) N += vec3(0.0, 0.25, 0.0) * smoothstep(lim - 0.3, lim, u.y) * step(0.05, ar); } }
      else if (md > 5.5) { float aa = exp(-u.y * u.y * 2.6) * (1.0 - smoothstep(0.75, 1.0, abs(u.y))) * v_c.a, fe = floor(sd + 0.5); if (fe > 0.5) aa *= (mod(fe, 2.0) > 0.5 ? smoothstep(-1.0, -0.55, u.x) : 1.0) * (fe > 1.5 ? 1.0 - smoothstep(0.55, 1.0, u.x) : 1.0); gl_FragColor = vec4(col * aa, aa); return; }   /* (6: a soft shadow line on the ground: a cable's, far below it; v492 WV: v_q.y 1 / 2 / 3 feathers its start / end / both, no square end) */
      else { float r0 = clamp(v_q.z, 0.0, 0.95), t = (r - r0) / (1.0 - r0); a = smoothstep(-0.06, 0.06, t) * (1.0 - smoothstep(0.92, 1.0, t)); float th = clamp(t, 0.0, 1.0) * 3.1416; vec3 rd = normalize(vec3(u.x, -u.y * 0.6, 0.0) + 1e-4);
        N = normalize(rd * -cos(th) + vec3(0.0, 0.7, 0.7) * sin(th)); tp = vec2(atan(u.y, u.x) * 2.0, t); }
      if (a < 0.004) { gl_FragColor = vec4(0.0); return; }
      vec3 L = normalize(vec3(-0.55, 0.62, 0.56)); N = normalize(N); vec3 R = reflect(-L, N); float dif = max(dot(N, L), 0.0), sp0 = max(R.z, 0.0);
      vec3 AMB = mix(vec3(0.06, 0.07, 0.095), vec3(0.19, 0.21, 0.27), N.y * 0.5 + 0.5), alb = vec3(0.29, 0.33, 0.39); float spc = 0.14, sp = 16.0, met = 0.0;
      if (mt < 0.5) { alb = pal < 0.5 ? alb : pal < 1.5 ? vec3(0.9, 0.86, 0.88) : vec3(0.06, 0.055, 0.09); alb *= 0.8 + 0.4 * fbm(tp * 2.5 + sd); if (pal > 1.5) { spc = 0.7; sp = 44.0; } }
      else if (mt < 1.5) { float pat = smoothstep(0.6, 0.78, fbm(tp * 3.5 + sd * 3.0)) * step(pal, 0.5); alb = pal < 0.5 ? mix(vec3(0.76, 0.41, 0.21), vec3(0.3, 0.58, 0.52), pat * 0.5) : pal < 1.5 ? vec3(0.93, 0.66, 0.58) : vec3(0.62, 0.58, 0.82); spc = 0.8 * (1.0 - pat * 0.6); sp = 26.0; met = 1.0 - pat; }
      else if (mt < 2.5) { alb = (pal < 0.5 ? vec3(0.88, 0.67, 0.31) : pal < 1.5 ? vec3(0.98, 0.85, 0.6) : vec3(0.8, 0.8, 0.9)) * (0.92 + 0.12 * n2(tp * 6.0)); spc = 1.0; sp = 34.0; met = 1.0; }
      else if (mt < 3.5) { alb = pal < 0.5 ? vec3(0.16, 0.17, 0.2) : pal < 1.5 ? vec3(0.9, 0.88, 0.93) : vec3(0.04, 0.03, 0.06); spc = pal > 1.5 ? 0.9 : 0.5; sp = pal > 1.5 ? 60.0 : 24.0; met = pal > 0.5 && pal < 1.5 ? 0.3 : 0.6; }
      else if (mt < 4.5) { alb = (pal < 0.5 ? vec3(0.72, 0.4, 0.21) : pal < 1.5 ? vec3(0.93, 0.66, 0.58) : vec3(0.64, 0.6, 0.86)) * (0.86 + 0.14 * sin(tp.x * 26.0 + tp.y * 3.0)); spc = 0.75; sp = 20.0; met = 0.8; }   /* (v492 WV: the strands fainter: at a phone's size they read as dots down the cable) */
      if (pal > 2.5) { alb = (mt < 0.5 ? vec3(0.55, 0.36, 0.22) : mt < 1.5 ? vec3(0.36, 0.62, 0.3) : mt < 2.5 ? vec3(0.98, 0.78, 0.88) : mt < 3.5 ? vec3(0.26, 0.17, 0.12) : vec3(0.3, 0.58, 0.26)) * (0.85 + 0.3 * fbm(tp * 3.0 + sd)); met = 0.0; spc = min(spc, 0.3); sp = 12.0; }
      vec3 ENV = mix(vec3(0.06, 0.07, 0.1), vec3(0.55, 0.6, 0.72), smoothstep(-0.3, 0.9, R.y)) + vec3(0.9, 0.7, 0.3) * 0.25 * smoothstep(0.2, -0.8, R.y);
      vec3 C = alb * (AMB * (1.6 - met * 0.9) + dif * vec3(1.06, 1.02, 0.97) * (1.0 - met * 0.35)) + alb * ENV * met * 0.55 + spc * pow(sp0, sp) * mix(vec3(1.0), alb, met * 0.5);
      C += (pal < 0.5 ? vec3(1.0, 0.8, 0.35) : pal < 1.5 ? vec3(1.0, 0.72, 0.86) : pal < 2.5 ? vec3(0.7, 0.55, 1.0) : vec3(0.7, 1.0, 0.75)) * pow(1.0 - clamp(N.z, 0.0, 1.0), 3.0) * clamp(-N.y + 0.3, 0.0, 1.0) * 0.22;   /* (the circuits' gold under it, catching its lower rims) */
      if (mt > 4.5) C = (pal < 0.5 ? vec3(1.0, 0.85, 0.36) : pal < 1.5 ? vec3(1.0, 0.8, 0.92) : pal < 2.5 ? vec3(0.76, 0.64, 1.0) : vec3(0.85, 1.0, 0.7)) * (1.05 + 0.15 * sin(tt * 3.0 + sd));
      C *= col; a *= v_c.a; gl_FragColor = vec4(C * a, a); return; }
    if (v_k < 1113.5) { float qx = v_q.x, md = floor(qx / 10.0 + 0.001), ch = clamp(qx - md * 10.0, 0.0, 1.0), bu = v_q.z, an = atan(u.y, u.x), sd = v_q.y * 13.0, fe = 1.0 - smoothstep(0.86, 1.0, r); vec3 G = col, W = vec3(1.0, 0.98, 0.86), Lc = vec3(0.0);
      if (md < 0.5) { float sw = an / 6.2832 + r * 2.4 - tt * (0.3 + 2.4 * ch * ch), arm = pow(0.5 + 0.5 * cos(sw * 6.2832 * 3.0), 6.0) * smoothstep(0.14, 0.36, r) * (1.0 - smoothstep(0.76, 0.9, r));
        float core = exp(-r * r / (0.015 + 0.05 * ch)), rim = exp(-sq((r - 0.86) / 0.05)), crk = 0.0;
        if (ch > 0.55) { float ca = floor(tt * 16.0), aa = h1(vec2(ca, sd)) * 6.2832, dA = abs(mod(an - aa + 3.1416, 6.2832) - 3.1416), jag = (n2(vec2(r * 9.0, ca + sd)) - 0.5) * 0.6 * (1.0 - r); crk = exp(-sq((dA + jag) / 0.05)) * step(0.12, r) * (1.0 - smoothstep(0.75, 0.88, r)) * (ch - 0.55) * 2.2; }
        Lc = G * (arm * (0.14 + 0.95 * ch) + rim * (0.22 + 0.55 * ch) + core * ch * 0.8) + W * (crk * 0.9 + core * ch * ch * 0.6); }
      else if (md < 1.5) { float rg = exp(-sq((r - 0.78) / 0.06)), pu = 0.5 + 0.5 * sin(tt * 2.4 - r * 6.0 + sd), tk = pow(0.5 + 0.5 * cos(an * 8.0 - tt * 1.2), 8.0) * exp(-sq((r - 0.9) / 0.05));
        Lc = G * (rg * (0.3 + 0.35 * pu) * (0.5 + 0.7 * ch) + tk * 0.45 * ch) + W * rg * 0.12 * ch; }
      else { float rg = exp(-sq((fract(r * 2.2 - tt * 0.6) - 0.5) / 0.08)) * (1.0 - smoothstep(0.6, 0.95, r)); Lc = G * rg * (0.18 + 0.5 * ch) + G * exp(-sq((r - 0.85) / 0.05)) * 0.35 * (0.4 + ch); }
      if (bu > 0.001 && bu < 1.0) { float rr = 0.15 + 0.95 * bu, ring = exp(-sq((r - rr) / (0.05 + 0.08 * bu))) * (1.0 - bu), fla = exp(-r * r * 3.0) * (1.0 - bu) * (1.0 - bu); Lc += mix(G, W, 0.5) * ring * 1.2 + W * fla * 1.3; }
      Lc = min(Lc * fe * v_c.a, vec3(1.0)); gl_FragColor = vec4(Lc, max(max(Lc.r, Lc.g), Lc.b)); return; }
    if (v_k < 1114.5) { float s = u.y, ar = u.x, sd = v_q.x * 7.0, al = clamp(v_q.y, 0.0, 1.0), fe = 1.0 - smoothstep(0.5, 1.0, abs(s));   /* (1114: a launch's arc trail, ONE strip (Q.lstrip): uv.x its length (units), uv.y across; v_q.x seed, v_q.y the share of the way to its head. v494 WV (the user: "feather out the edge of the trail, the edge should be a really strong little glow"): a thin white-hot core in a tight intense glow of the land's light, a soft halo feathered to nothing at its sides, two faint filaments; tone-mapped, so it never flattens into a white band) */
      float fs = s - 0.4 * (n2(vec2(ar * 1.6 - tt * 7.0, sd)) - 0.5) * 2.0 * (0.4 + 0.6 * al), fs2 = s + 0.32 * (n2(vec2(ar * 2.3 + tt * 5.0, sd + 9.0)) - 0.5) * 2.0;
      float fl = step(0.3, h1(vec2(floor(tt * 24.0), sd))), thr = exp(-fs * fs / 0.002) * (0.5 + 0.5 * fl), thr2 = exp(-fs2 * fs2 / 0.0015) * (1.0 - fl) * 0.6;
      float core = exp(-s * s / 0.004), rim = exp(-s * s / 0.03), halo = exp(-s * s / 0.22) * fe, bead = pow(0.5 + 0.5 * sin(ar * 2.4 - tt * 11.0 + sd), 14.0) * rim;
      vec3 W = vec3(1.0, 0.98, 0.94), E = col * (rim * (1.25 + 0.6 * al) + halo * 0.4 + (thr + thr2) * 0.22) + W * (core * (0.85 + 0.6 * al) + bead * 0.4 + (thr + thr2) * 0.12);
      vec3 Lc = (1.0 - exp(-E * 1.6)) * v_c.a; gl_FragColor = vec4(Lc, max(max(Lc.r, Lc.g), Lc.b)); return; }
    if (v_k < 1115.5) { float qx = v_q.x, rdy = clamp(qx, 0.0, 1.0), fla = clamp(v_q.z, 0.0, 1.0), sd = v_q.y * 9.0, an = atan(u.y, u.x), s = r / 0.74;   /* (v490 WV 1115: a gate ring's membrane, uv the unit disc in the ring's plane (the quad's axes): v_q.x how ready 0..1, v_q.y seed, v_q.z a flash 0..1) */
      float ins = 1.0 - smoothstep(0.86, 1.0, s), sw = an + s * 3.2 - tt * (0.8 + 2.2 * rdy), arms = pow(0.5 + 0.5 * cos(sw * 3.0), 5.0) * smoothstep(0.1, 0.6, s), fog = fbm(vec2(cos(sw), sin(sw)) * 1.4 * s + sd), core = exp(-s * s * 3.0), lip = exp(-sq((s - 0.95) / 0.06));
      vec3 W = vec3(0.96, 0.92, 1.0), Lc = (col * (fog * 0.22 + arms * (0.18 + 0.4 * rdy) + core * (0.12 + 0.3 * rdy)) + W * core * rdy * 0.25) * ins + col * lip * (0.35 + 0.4 * rdy) + W * fla * (exp(-s * s * 1.5) * 0.9 + lip * 0.6);
      Lc = min(Lc * v_c.a, vec3(1.0)); gl_FragColor = vec4(Lc, max(max(Lc.r, Lc.g), Lc.b)); return; }
    if (v_k < 1116.5) { float s = u.y, ar = u.x, q0 = v_q.x, dir = q0 > 49.5 ? -1.0 : 1.0, sd = mod(q0, 50.0), al = clamp(v_q.y, 0.0, 1.0), fe = 1.0 - smoothstep(0.86, 1.0, abs(s));   /* (v490 WV 1116: the zooming machine's rail, ONE strip (Q.lstrip): a tube of violet energy: two bright walls, a faint core, chevrons of light running along it (v_q.x seed + 50 for the way b -> a)) */
      float wall = exp(-sq((abs(s) - 0.78) / 0.07)), inner = exp(-s * s / 0.35) * 0.25, fl = n2(vec2(ar * 0.9 - tt * 3.0 * dir, sd)), chev = pow(0.5 + 0.5 * sin((ar - abs(s) * 0.9 * dir) * 2.2 - tt * 9.0 * dir + sd), 10.0) * (1.0 - smoothstep(0.55, 0.85, abs(s)));
      vec3 W = vec3(0.95, 0.92, 1.0), Lc = col * (wall * (0.45 + 0.25 * fl) + inner * (0.6 + 0.4 * fl) + chev * 0.5) + W * (wall * 0.18 + chev * 0.35);
      Lc = min(Lc * fe * v_c.a, vec3(1.0)); gl_FragColor = vec4(Lc, max(max(Lc.r, Lc.g), Lc.b)); return; }
    gl_FragColor = vec4(0.0); return; }
  /*</WV-FX>*/
  /*<BB-FX kinds 780..787 (v478 BB: 20zva/20zwa/20zxa, the Basilica's bosses' own marks). A standalone block before the chain (always returns), separate ifs inside. All laid over (solid: they must read on pale calcite and on black basalt), every edge feathered, glow only (no hard outline, no numbers); v_c its colour (hot amber for harm, red-eye light, a calm white for safe).
     780 a disc (uv the unit disc): v_q.x 0..1 the tell (a band at the true edge, a band closing in, a wash), 1..2 the strike fading; v_q.y seed; v_q.z mode (1: a falling pillar's square shadow growing in it).
     781 a fan (uv the unit disc, axis +x): v_q.x 0..1 the tell (a front running out), 1..2 the strike fading; v_q.y seed + 100 x mode (0 harm; 1 an eye's light, rippling out; 3 a beam firing: a hot core); v_q.z its half-spread.
     783 a lane (uv.x -1 its start .. 1 its end, uv.y across): v_q.x 0..1 the tell (a band filling, rails, chevrons running out), 1..2 live / firing fading; v_q.y seed + 100 x mode (0 harm, 2 a closed lane: faint rails fading); v_q.z its length in its widths.
     784 a rectangle (the quad 1.2 x the true rectangle): v_q.x 0..1 the tell (its edge, a band closing in, the slab's shadow growing); v_q.y seed; v_q.z its aspect (w / h).
     785 a sweep round a ring (uv the unit disc, +x where it starts): v_q.x < 1 the warning (chevrons running round its way), 1 + the share swept (a lit sector, its front bright); v_q.y its inner radius share + 10 if it turns the positive way; v_q.z seed.
     786 a scorch or a dent (uv the unit disc): v_q.x its age 0..1, v_q.y seed, v_q.z its heat (red-hot at first).
     787 a ring that drains (a count told without numbers; uv the unit disc): v_q.x the share left, v_q.y seed, v_q.z mode (0 draining, 1 a pulsing mark)>*/
  if (v_k > 779.5 && v_k < 799.5) { float tt = u_t, an = atan(u.y, u.x), A = 0.0; vec3 C = col, WH = vec3(1.0, 0.97, 0.92), SH = vec3(0.05, 0.04, 0.035);
    if (v_k < 780.5) { float pg = v_q.x, tl = clamp(pg, 0.0, 1.0), af = clamp(pg - 1.0, 0.0, 1.0), fade = 1.0 - smoothstep(0.9, 1.0, r);
      if (pg <= 1.0) { float band = exp(-sq((r - 0.88) / 0.045)), close = exp(-sq((r - max(0.05, 1.0 - tl) * 0.88) / 0.04)) * step(0.04, 1.0 - tl), wash = (1.0 - smoothstep(0.82, 0.92, r)) * (0.2 + 0.2 * tl) * (0.85 + 0.3 * fbm(u * 3.0 + v_q.y)), sh = 0.0;   /* (v478 BB round 3: an even fill over the whole true area, as readable as the 2D's) */
        if (v_q.z > 0.5) { vec2 qq = abs(u) / max(0.15, 0.2 + 0.55 * tl * tl); sh = 1.0 - smoothstep(0.5, 0.75, max(qq.x, qq.y)); }
        float Al = clamp(band * (0.5 + 0.4 * tl) + close * (0.45 + 0.4 * tl) + wash, 0.0, 1.0), As = sh * (0.25 + 0.5 * tl); vec3 Cl = mix(col, WH, close * 0.5 + band * 0.25);
        A = Al + As * (1.0 - Al); C = (Cl * Al + SH * As * (1.0 - Al)) / max(A, 0.001); }
      else { float sp = exp(-sq((r - (0.2 + 0.75 * sqrt(af))) / (0.05 + 0.08 * af))); C = mix(col, WH, 0.55); A = (exp(-r * r * (3.0 + 10.0 * af)) * 0.5 + sp * 0.6) * (1.0 - af); }
      A *= fade; }
    if (v_k > 780.5 && v_k < 781.5) { float md = floor(v_q.y / 100.0), sd = v_q.y - md * 100.0, sp = max(0.03, v_q.z), aa = abs(an), pg = v_q.x, k = clamp(pg, 0.0, 1.0);
      float ins = (1.0 - smoothstep(sp - 0.02, sp + 0.02, aa)) * (1.0 - smoothstep(0.94, 1.0, r)) * smoothstep(0.02, 0.08, r), edgeA = exp(-sq((aa - sp) / 0.025)) * (1.0 - smoothstep(0.9, 1.0, r)) * smoothstep(0.03, 0.12, r);
      if (md < 0.5) { if (pg <= 1.0) { float front = exp(-sq((r - k * 0.96) / 0.05)), wash = ins * (0.24 + 0.2 * k) * (0.85 + 0.3 * fbm(u * 3.5 + sd)), far = exp(-sq((r - 0.94) / 0.035)) * step(aa, sp);   /* (round 3: an even fill, the edges stronger) */
          A = wash + (edgeA * 0.75 + far * 0.6) * (0.6 + 0.4 * k) + front * ins * (0.35 + 0.35 * k); C = mix(col, WH, clamp(front * 0.6 + edgeA * 0.2, 0.0, 1.0)); }
        else { float af = clamp(pg - 1.0, 0.0, 1.0); A = ins * 0.6 * (1.0 - af) * (0.7 + 0.3 * fbm(u * 5.0 + sd)); C = mix(col, WH, 0.5 * (1.0 - af)); } }
      if (md > 0.5 && md < 1.5) { float rip = 0.5 + 0.5 * sin(r * 26.0 - tt * 7.0), wash = ins * (0.16 + 0.22 * k) * (0.8 + 0.2 * rip) * (1.0 - r * 0.3); A = wash + edgeA * (0.5 + 0.4 * k); C = mix(col, WH, edgeA * 0.25 + rip * ins * 0.1 * k); }
      if (md > 2.5) { float core = exp(-sq(an / max(0.02, sp * 0.45))) * ins, fl = 0.8 + 0.2 * sin(tt * 30.0 + r * 12.0); A = (ins * 0.58 + core * 0.4) * fl * k + edgeA * 0.6 * k;   /* (round 2: the firing beam as strong on the floor as the 2D's) */ C = mix(col, WH, core * 0.7); } }
    if (v_k > 782.5 && v_k < 783.5) { float md = floor(v_q.y / 100.0), sd = v_q.y - md * 100.0, pg = v_q.x, asp = max(v_q.z, 1.0), xu = u.x * 0.5 + 0.5, x = xu * asp, ay = abs(u.y);
      float side = 1.0 - smoothstep(0.55, 1.0, ay), ends = smoothstep(0.0, 0.04, xu) * (1.0 - smoothstep(0.93, 1.0, xu)), rails = exp(-sq((ay - 0.82) / 0.09));
      if (md < 0.5) { float k = clamp(pg, 0.0, 1.0); if (pg <= 1.0) { float ch = fract(x * 0.5 - ay * 0.4 - tt * 1.3), chev = exp(-sq((ch - 0.5) / 0.08)) * (1.0 - smoothstep(0.5, 0.85, ay)), front = 1.0 - smoothstep(k - 0.06, k, xu);
          A = (side * (0.2 + 0.2 * k) * (0.85 + 0.3 * fbm(vec2(x * 1.3 + sd, u.y * 2.0))) + rails * (0.45 + 0.35 * k) + chev * 0.22 * k) * ends + side * front * 0.12 * k * ends; C = mix(col, WH, chev * 0.4 + rails * 0.15); }
        else { float af = clamp(pg - 1.0, 0.0, 1.0), core = exp(-sq(u.y / 0.32)); A = (side * 0.55 + core * 0.4) * (1.0 - af) * ends; C = mix(col, WH, core * 0.7 * (1.0 - af)); } }
      if (md > 1.5) { float af = clamp(pg, 0.0, 1.0); A = (rails * 0.35 + side * 0.04) * (1.0 - af) * ends; C = col; } }
    if (v_k > 783.5 && v_k < 784.5) { float k = clamp(v_q.x, 0.0, 1.0), asp = max(0.2, v_q.z); vec2 w2 = u * 1.2; float dx = (1.0 - abs(w2.x)) * asp, dy = 1.0 - abs(w2.y), dd = min(dx, dy), inr = smoothstep(-0.02, 0.02, dd);
      float band = exp(-sq(dd / 0.05)), corner = exp(-sq(dd / 0.1)) * smoothstep(0.55, 0.25, max(dx, dy)), wash = inr * (0.26 + 0.22 * k) * (0.85 + 0.3 * fbm(w2 * vec2(asp, 1.0) * 2.0 + v_q.y));
      float closeB = exp(-sq((dd - (1.0 - k) * 0.9) / 0.05)) * step(0.05, 1.0 - k) * inr, kk = smoothstep(0.55, 1.0, k), sh = kk * inr * smoothstep(0.0, 0.25, dd - (1.0 - kk) * 0.9);
      float Al = clamp(band * (0.5 + 0.4 * k) + corner * 0.4 * k + closeB * (0.35 + 0.35 * k) + wash, 0.0, 1.0), As = sh * 0.6;
      A = Al + As * (1.0 - Al); C = (mix(col, WH, closeB * 0.5 + band * 0.2) * Al + SH * As * (1.0 - Al)) / max(A, 0.001); }
    if (v_k > 784.5 && v_k < 785.5) { float dirP = step(10.0, v_q.y), r0 = v_q.y - dirP * 10.0, dr = dirP * 2.0 - 1.0, ann = smoothstep(r0 - 0.02, r0 + 0.03, r) * (1.0 - smoothstep(0.95, 1.0, r)), th = mod(an * dr + 6.2832, 6.2832) / 6.2832;
      if (v_q.x < 1.0) { float k = v_q.x, ch = fract(th * 10.0 - tt * 0.9), chev = exp(-sq((ch - 0.5) / 0.06)) * exp(-sq((r - (r0 + 1.0) * 0.5) / 0.06)); A = (chev * 0.8 + ann * 0.12) * k; C = mix(col, WH, chev * 0.4); }   /* (round 3: the coming turn clearer) */
      else { float uu = clamp(v_q.x - 1.0, 0.0, 1.0), sw = step(th, uu) * ann, front = exp(-sq((th - uu) * 6.2832 * r / 0.035)) * ann; float rims = (exp(-sq((r - r0) / 0.02)) + exp(-sq((r - 0.95) / 0.02))) * step(th, uu); A = clamp(sw * (0.34 + 0.08 * fbm(u * 4.0 + v_q.z)) + rims * 0.55 + front * 0.85, 0.0, 0.9); C = mix(col, WH, front * 0.6 + rims * 0.2); } }   /* (round 3: the swept sector an even clear fill with its two rims) */
    if (v_k > 785.5 && v_k < 786.5) { float ag = clamp(v_q.x, 0.0, 1.0), sd = v_q.y, f = fbm(u * 3.0 + sd), pr = r + 0.18 * (f - 0.5), blot = 1.0 - smoothstep(0.35, 0.95, pr), crk = smoothstep(0.05, 0.0, abs(fbm(u * 5.0 + sd * 1.7) - 0.5)) * (1.0 - smoothstep(0.4, 0.9, r)), hot = clamp(v_q.z, 0.0, 1.0) * (1.0 - smoothstep(0.0, 0.6, ag));
      float As = (blot * 0.5 + crk * 0.35) * (1.0 - ag), Ah = (exp(-r * r * 4.0) * 0.8 + crk * 0.8) * hot; A = As + Ah * (1.0 - As); C = (SH * As + mix(col, WH, 0.4) * Ah) / max(A, 0.001); }
    if (v_k > 786.5 && v_k < 787.5) { float left = clamp(v_q.x, 0.0, 1.0), th = fract(atan(u.x, -u.y) / 6.2832 + 1.0), ring = exp(-sq((r - 0.8) / 0.07)), on = step(th, left), head = exp(-sq((th - left) * 5.0 / 0.04)) * ring * step(0.001, left);
      if (v_q.z > 0.5) { float pu = 0.6 + 0.4 * sin(tt * 6.0); A = ring * 0.7 * pu + exp(-sq((r - 0.8) / 0.2)) * 0.15 * pu; C = mix(col, WH, ring * 0.3); }
      else { A = ring * (0.18 + 0.62 * on) + head * 0.6; C = mix(col, WH, head * 0.7 + on * ring * 0.2); } }
    float a = clamp(A * v_c.a, 0.0, 0.92); gl_FragColor = vec4(C * a, a); return; }
  /*</BB-FX>*/
  /*<CB-FX kinds 880..899 (v481 CB: 20zqa/20zra/20zsa, the Sea of Fallen Colours' bosses' own marks and light). A standalone block before the chain (always returns), separate ifs inside. 880..889 laid over (solid: they must read on pale grey sand and glass as on the dark lake), every edge feathered, glow only (no hard outline, no numbers); 891 added light. v_c its colour, v_c.a its strength.
     880 the Drain's field (uv the unit disc, its reach at r 0.926): the reach's faint ring, the grey spread to v_q.x of it with a bright edge (v_q.z its strength), streaks drawn in toward the middle while v_q.y is 1.
     881 a disc (its edge at r 0.909): v_q.x 0..1 the tell (an even wash, a band at the true edge, a ring closing in), 1..2 the strike fading; v_q.y seed; v_q.z mode: 0 harm, 1 a round shadow swelling in it, 2 its edge running through the six hues, 3 a darkening fill (drained colour falling), 4 a soft reach filling (a mark round the pet).
     882 a lane (uv.x -1 its start .. 1 its end, uv.y across, its true edge at 0.8): v_q.x 0..1 the tell, 1..2 live / firing fading; v_q.y seed + 100 x mode (0 harm: an even fill, rails, chevrons running out; 1 a single colour's line: a soft band, a white thread running out along it); v_q.z its length in its widths.
     883 a ring with three gaps (a rim pulse; uv the unit disc): v_q.x its radius share, v_q.y the first gap's angle (the others a third of a turn on), v_q.z the band's width share x 1000 (whole) + the gaps' half-width in radians (its fraction).
     884 the three safe lanes through a pulse's gaps (uv the unit disc, out to 16 m): v_q.x the tell 0..1, v_q.y the first gap's angle, v_q.z the gaps' half-width; mint rays along each gap from 0.14 out, their edges as faint lines.
     885 a band round the sphere (an orbital cut; uv the unit disc, its outer edge at 0.95): v_q.x the tell 0..1, v_q.y the inner edge's share of the outer, v_q.z the ribbon's angle (its shadow coming round the band).
     886 a soft chevron pointing along +x. 887 a bulge in the sand (a greyling about to burst out: uv a unit disc squashed): v_q.x its growth, v_q.y seed, v_q.z a pulse. 888 a crack down a slammed lane (uv.x along, uv.y across): v_q.x its fade, v_q.y seed, v_q.z its length in widths.
     891 a curved wall of light (a shield at a beacon; uv.x across -1..1, uv.y -1 its top .. 1 its foot): v_q.x its rise.>*/
  if (v_k > 879.5 && v_k < 899.5) { float tt = u_t, an = atan(u.y, u.x), A = 0.0; vec3 C = col, WH = vec3(1.0, 0.98, 1.0), SH = vec3(0.06, 0.06, 0.1);
    if (v_k < 880.5) { float s = r / 0.926, cur = clamp(v_q.x, 0.0, 1.0), reach = exp(-sq((s - 1.0) / 0.035)), edgeC = exp(-sq((s - cur) / 0.03)) * step(0.02, cur), fill = (1.0 - smoothstep(cur - 0.03, cur, s)) * (0.85 + 0.3 * fbm(u * 3.0 + tt * 0.2));
      float st = 0.0; if (v_q.y > 0.5) { float k = fract(s * 1.3 + tt * 0.6), arc = smoothstep(0.55, 0.9, n2(vec2(an * 2.86 + floor(s * 1.3 + tt * 0.6) * 3.1, 1.0))); st = exp(-sq((k - 0.5) / 0.06)) * arc * step(s, 1.0) * smoothstep(0.08, 0.3, s); }
      float As = fill * 0.34, Al = clamp(reach * 0.5 + edgeC * 0.75 * v_q.z + st * 0.45, 0.0, 1.0); A = Al + As * (1.0 - Al); C = (mix(col, WH, edgeC * 0.5) * Al + vec3(0.17, 0.17, 0.26) * As * (1.0 - Al)) / max(A, 0.001); A *= 1.0 - smoothstep(0.97, 1.0, r); }
    if (v_k > 880.5 && v_k < 881.5) { float s = r / 0.909, pg = v_q.x, tl = clamp(pg, 0.0, 1.0), md = v_q.z, fade = 1.0 - smoothstep(1.03, 1.09, s);
      if (pg <= 1.0) { float band = exp(-sq((s - 0.97) / 0.05)), close = exp(-sq((s - max(0.05, 1.0 - tl) * 0.97) / 0.045)) * step(0.04, 1.0 - tl), wash = (1.0 - smoothstep(0.9, 1.0, s)) * (0.2 + 0.18 * tl) * (0.85 + 0.3 * fbm(u * 3.0 + v_q.y)), sh = 0.0;
        vec3 ec = col; if (md > 1.5 && md < 2.5) { float h = mod(floor((an / 6.2832 + 0.5) * 6.0 + tt * 6.0), 6.0); ec = h < 0.5 ? vec3(1.0, 0.36, 0.48) : h < 1.5 ? vec3(1.0, 0.62, 0.26) : h < 2.5 ? vec3(1.0, 0.89, 0.48) : h < 3.5 ? vec3(0.37, 0.88, 0.63) : h < 4.5 ? vec3(0.31, 0.72, 1.0) : vec3(0.69, 0.49, 1.0); }
        if (md > 0.5 && md < 1.5) sh = (1.0 - smoothstep(0.3 + 0.5 * tl - 0.15, 0.3 + 0.5 * tl, s / 0.9)) * (0.2 + 0.45 * tl);
        if (md > 2.5 && md < 3.5) { sh = (1.0 - smoothstep(0.92, 1.0, s)) * (0.16 + 0.4 * tl); band *= 1.0 + 0.6 * step(0.72, tl) * step(0.0, sin(tt * 18.0)); }
        if (md > 3.5) { wash = (1.0 - smoothstep(0.88, 1.0, s)) * (0.05 + 0.22 * tl); close = 0.0; band *= 0.8 + 0.4 * step(0.6, tl) * step(0.0, sin(tt * 16.0)); }
        float Al = clamp(band * (0.55 + 0.4 * tl) + close * (0.45 + 0.4 * tl) + wash, 0.0, 1.0), As = sh; vec3 Cl = mix(mix(col, ec, band), WH, close * 0.5 + band * 0.2);
        A = Al + As * (1.0 - Al); C = (Cl * Al + SH * As * (1.0 - Al)) / max(A, 0.001); }
      else { float af = clamp(pg - 1.0, 0.0, 1.0), sp = exp(-sq((s - (0.2 + 0.75 * sqrt(af))) / (0.05 + 0.08 * af))); C = mix(col, WH, 0.55); A = (exp(-s * s * (3.0 + 10.0 * af)) * 0.45 + sp * 0.6) * (1.0 - af); }
      A *= fade; }
    if (v_k > 881.5 && v_k < 882.5) { float md = floor(v_q.y / 100.0), sd = v_q.y - md * 100.0, pg = v_q.x, asp = max(v_q.z, 1.0), xu = u.x * 0.5 + 0.5, x = xu * asp, ay = abs(u.y) / 0.8;
      float side = 1.0 - smoothstep(0.85, 1.12, ay), ends = smoothstep(0.0, 0.04, xu) * (1.0 - smoothstep(0.95, 1.0, xu)), rails = exp(-sq((ay - 1.0) / 0.1)), k = clamp(pg, 0.0, 1.0);
      if (md < 0.5) { if (pg <= 1.0) { float ch = fract(x * 0.5 - ay * 0.3 - tt * 1.3), chev = exp(-sq((ch - 0.5) / 0.08)) * (1.0 - smoothstep(0.45, 0.8, ay)), front = 1.0 - smoothstep(k - 0.05, k, xu);
          A = (side * (0.2 + 0.2 * k) * (0.85 + 0.3 * fbm(vec2(x * 1.3 + sd, u.y * 2.0))) + rails * (0.5 + 0.35 * k) + chev * 0.25 * k + side * front * 0.12 * k) * ends; C = mix(col, WH, chev * 0.4 + rails * 0.15); }
        else { float af = clamp(pg - 1.0, 0.0, 1.0), core = exp(-sq(u.y / 0.3)); A = (side * 0.55 + core * 0.4) * (1.0 - af) * ends; C = mix(col, WH, core * 0.7 * (1.0 - af)); } }
      if (md > 0.5) { float band = exp(-sq(ay / 0.55)), core = exp(-sq(ay / 0.16)), run = step(xu, k) * core, af = clamp(pg - 1.0, 0.0, 1.0);
        if (pg <= 1.0) { A = (band * (0.35 + 0.3 * k) + run * 0.5 + rails * 0.18) * ends; C = mix(col, WH, run * 0.8); }
        else { A = (band * 0.75 + core * 0.5) * (1.0 - af * 0.8) * ends; C = mix(col, WH, core * 0.75); } } }
    if (v_k > 882.5 && v_k < 883.5) { float wS = floor(v_q.z) / 1000.0, gw = fract(v_q.z), band = exp(-sq((r - v_q.x) / max(0.004, wS * 0.5))), gap = 1.0;
      for (int i = 0; i < 3; i++) { float ga = v_q.y + float(i) * 2.0944, d = abs(mod(an - ga + 9.4248, 6.2832) - 3.1416); gap = min(gap, smoothstep(gw * 0.85, gw * 1.15, d)); }
      A = band * gap * (1.0 - smoothstep(0.97, 1.0, r)); C = col; }
    if (v_k > 883.5 && v_k < 884.5) { float gw = v_q.z, k = clamp(v_q.x, 0.0, 1.0), on = smoothstep(0.13, 0.17, r) * (1.0 - smoothstep(0.92, 1.0, r));
      for (int i = 0; i < 3; i++) { float ga = v_q.y + float(i) * 2.0944, d = mod(an - ga + 9.4248, 6.2832) - 3.1416, dc = abs(sin(d)) * r, de = abs(sin(abs(d) - gw)) * r;
        A += (exp(-sq(dc / 0.03)) * 0.35 + exp(-sq(dc / 0.012)) * 0.35 + exp(-sq(de / 0.008)) * 0.5 * step(abs(d), gw + 0.3) + (1.0 - smoothstep(gw * 0.9, gw, abs(d))) * 0.1) * step(abs(d), 1.5) * on; }
      A *= 0.6 + 0.4 * k; C = mix(col, WH, 0.2); }
    if (v_k > 884.5 && v_k < 885.5) { float s = r / 0.95, r0 = clamp(v_q.y, 0.0, 0.98), k = clamp(v_q.x, 0.0, 1.0), inb = smoothstep(r0 - 0.01, r0 + 0.01, s) * (1.0 - smoothstep(0.99, 1.01, s)), e1 = exp(-sq((s - r0) / 0.018)), e2 = exp(-sq((s - 1.0) / 0.018)), hot = step(0.72, k) * step(0.0, sin(tt * 18.0));
      float da = abs(mod(an - v_q.z + 9.4248, 6.2832) - 3.1416), shd = (1.0 - smoothstep(0.4, 0.55, da)) * exp(-sq((s - (r0 + 1.0) * 0.5) / ((1.0 - r0) * 0.3))) * (0.25 + 0.35 * k);
      float Al = clamp((e1 + e2) * (0.75 + 0.25 * k) + inb * (0.06 + 0.16 * k) + shd, 0.0, 1.0), As = inb * (0.12 + 0.3 * k); A = Al + As * (1.0 - Al); C = (mix(col, WH, (e1 + e2) * 0.3 + hot * (e1 + e2) * 0.6) * Al + SH * As * (1.0 - Al)) / max(A, 0.001); A *= 1.0 - smoothstep(0.97, 1.0, r); }
    if (v_k > 885.5 && v_k < 886.5) { float d = abs(u.y) * 0.9 + u.x * 0.7, ln = exp(-sq((d - 0.2) / 0.1)) * (1.0 - smoothstep(0.7, 0.95, abs(u.y))); A = ln * 0.9 * clamp(v_q.x, 0.0, 1.0); C = mix(col, WH, ln * 0.4); }
    if (v_k > 886.5 && v_k < 887.5) { float g = clamp(v_q.x, 0.0, 1.0), rr = r / (0.4 + 0.5 * g), mound = 1.0 - smoothstep(0.55, 1.0, rr), lit = clamp(0.5 - u.x * 0.4 - u.y * 0.6, 0.0, 1.0), ring = exp(-sq((r - (0.95 - 0.3 * g)) / 0.06)) * (0.5 + 0.4 * v_q.z);
      float crk = smoothstep(0.06, 0.0, abs(fbm(u * 4.0 + v_q.y) - 0.5)) * mound * g, As = mound * 0.75 + (1.0 - smoothstep(0.8, 1.2, rr)) * 0.15; vec3 Cs = mix(col * 0.55, col * 1.1, lit) * (1.0 - crk * 0.5);
      A = ring + As * (1.0 - ring); C = (WH * ring + Cs * As * (1.0 - ring)) / max(A, 0.001); A *= 1.0 - smoothstep(0.9, 1.0, r); }
    if (v_k > 887.5 && v_k < 888.5) { float asp = max(v_q.z, 1.0), x = (u.x * 0.5 + 0.5) * asp, wob = (fbm(vec2(x * 0.8, v_q.y)) - 0.5) * 0.9, d = abs(u.y - wob), ln = exp(-sq(d / 0.12)), hl = exp(-sq((u.y - wob + 0.18) / 0.08)), ends = smoothstep(0.0, 0.08, u.x * 0.5 + 0.5) * (1.0 - smoothstep(0.9, 1.0, u.x * 0.5 + 0.5));
      float al = clamp(v_q.x, 0.0, 1.0), As = ln * 0.6 * ends * al, Al = hl * 0.45 * ends * al; A = Al + As * (1.0 - Al); C = (WH * Al + col * 0.4 * As * (1.0 - Al)) / max(A, 0.001); }
    if (v_k > 890.5 && v_k < 891.5) { float g = clamp(v_q.x, 0.0, 1.0), y = u.y * 0.5 + 0.5, w = 1.0 - pow(1.0 - y, 2.0) * 0.55, x = u.x / max(0.3, w), body = (1.0 - smoothstep(0.85, 1.0, abs(x))) * smoothstep(0.02, 0.14, y) * (1.0 - smoothstep(0.92, 1.0, y)), rim = exp(-sq((abs(x) - 0.92) / 0.06)) + exp(-sq((y - 0.06) / 0.05)) * (1.0 - smoothstep(0.8, 1.0, abs(x)));
      vec3 L2 = (col * body * (0.3 + 0.15 * sin(tt * 3.0 + y * 8.0)) + mix(col, WH, 0.5) * rim * 0.7) * g; L2 = min(L2 * v_c.a, vec3(1.0)); gl_FragColor = vec4(L2, max(max(L2.r, L2.g), L2.b)); return; }
    float a = clamp(A * v_c.a, 0.0, 0.92); gl_FragColor = vec4(C * a, a); return; }
  /*</CB-FX>*/
  /*<XU-FX kinds 1055..1064 (v484 XU: 20zzl2a-ulthess-gl.js and 20zzl2b-cath-feed.js: Ulthess's apertures and tells, the feeding cycle's rings and channel). A standalone block (always returns), separate ifs inside. All laid over (they must read on the polished black disc as on its ivory rim), every edge feathered, glow only (no hard outline, no numbers) in the Cathedral's gold / mint / coral; v_c its colour, v_c.a its strength.
     1055 a star aperture (uv the unit disc, its lip at r 0.8): a plum-black well, dust turning in it, stars at depth, a thin gold lip, a mint halo inside it; v_q.x how far open, v_q.y seed, v_q.z a leg passing through (a mint flare).
     1056 a sector of the floor (uv the unit disc, +u its middle direction, its outer edge at r 0.95): v_q.x its inner radius's share (0: a cone from the middle), v_q.y its half angle (3.14: a whole ring), v_q.z mode x 10 + progress: 0 a forecast (a faint wash, dashed true edges), 1 armed (the wash rising, the true edges bright, a band closing outward), 2 struck (a flash fading with the progress), 3 safe (a quiet mint wash).
     1057 a lane (uv.y -1 one end .. 1 the other, uv.x across, its true edge at 0.9): v_q.x mode x 10 + progress: 0 a thread's forecast (a fine bright line down its middle, a faint lane, soft dashed edges, brightening), 1 struck (a flash fading), 2 a beam's forecast (a wider pale core); v_q.y seed, v_q.z its half length in half widths.
     1058 a disc (its true edge at r 0.92): v_q.x mode x 10 + progress: 0 root circles growing (branching roots reaching its edge as it comes due), 1 struck (fading), 2 a footprint (where a tip will come down: a small closing ring), 3 a soft shadow (the progress its darkness); v_q.y seed.
     1059 a pylon's standing ring (uv the unit disc, the ring at r 0.9): v_q.x the channel 0..1 (an arc clockwise from the top), v_q.y its state (0 idle, 1 armed: slow marks turning, 2 channelling, 3 wrong: an amber pulse, 4 drained: a mint wash, 5 tethered: a closed coral ring), v_q.z how lit.
     1060 a stream of light (uv.y -1 its source .. 1 where it is drunk, uv.x across): filaments and beads running down it; v_q.x its strength, v_q.y seed, v_q.z 1 the last of it draining away.>*/
  if (v_k > 1054.5 && v_k < 1064.5) { float tt = u_t, an = atan(u.y, u.x), A = 0.0; vec3 C = col, WH = vec3(1.0, 0.98, 0.94), MINT = vec3(0.61, 0.94, 0.87), GOLD = vec3(0.9, 0.76, 0.5), PLUM = vec3(0.045, 0.03, 0.075);
    if (v_k < 1055.5) { float op = clamp(v_q.x, 0.0, 1.0), sd = v_q.y, en = clamp(v_q.z, 0.0, 1.5), R0 = 0.8 * (0.2 + 0.8 * op), s = r / R0, ins = 1.0 - smoothstep(0.93, 1.0, s);
      float sw = an + s * 2.6 - tt * 0.22 + sd, dust = fbm(vec2(cos(sw), sin(sw)) * (1.3 + s * 1.8) + sd * 3.1);
      vec2 sp = u / R0 * 6.0 + sd * 13.0 + vec2(tt * 0.02, 0.0), ci = floor(sp), cf = fract(sp) - 0.5; float hh = h1(ci), st = step(0.62, hh) * exp(-dot(cf - (vec2(h1(ci + 3.1), h1(ci + 7.7)) - 0.5) * 0.6, cf - (vec2(h1(ci + 3.1), h1(ci + 7.7)) - 0.5) * 0.6) / 0.012) * (0.45 + 0.55 * sin(tt * (1.0 + hh * 3.0) + hh * 40.0));
      vec2 sp2 = u / R0 * 13.0 + sd * 5.0, ci2 = floor(sp2), cf2 = fract(sp2) - 0.5; float st2 = step(0.8, h1(ci2)) * exp(-dot(cf2, cf2) / 0.02) * 0.5;
      vec3 inC = PLUM * (0.5 + 0.9 * dust) + mix(vec3(0.2, 0.14, 0.42), MINT * 0.8, dust) * dust * dust * 0.5 * (1.0 - s * 0.6) + WH * (st + st2) * (1.0 - 0.5 * s) + MINT * en * exp(-s * s * 4.0) * 0.7;
      float lip = exp(-sq((s - 0.975) / 0.035)), halo = exp(-sq((s - 0.84) / 0.11)) * ins, outg = exp(-sq((s - 1.0) / 0.2)) * step(1.0, s);
      vec3 P = inC * ins * 0.98 + GOLD * 1.15 * lip + MINT * halo * (0.3 + 0.5 * en) + mix(GOLD, MINT, 0.5) * outg * (0.16 + 0.3 * en); float a = clamp(ins * 0.98 + lip * 0.8 + outg * 0.12, 0.0, 1.0);
      float k = v_c.a * smoothstep(0.0, 0.15, op); gl_FragColor = vec4(P * k, a * k); return; }
    if (v_k < 1056.5) { float s = r / 0.95, r0 = clamp(v_q.x, 0.0, 0.98), ha = v_q.y, md = floor(v_q.z / 10.0 + 0.001), pr = clamp(v_q.z - md * 10.0, 0.0, 1.0), whole = step(3.1, ha);
      float arcd = (ha - abs(an)) * max(s, 0.04), inA = max(whole, smoothstep(-0.005, 0.005, arcd)), inR = smoothstep(r0 - 0.005, r0 + 0.005, s) * (1.0 - smoothstep(0.995, 1.005, s)), ins = inA * inR;
      float eR = exp(-sq((s - 0.988) / 0.011)) + (r0 > 0.01 ? exp(-sq((s - r0 - 0.011) / 0.011)) : 0.0), eA = (1.0 - whole) * exp(-sq(arcd / 0.012)) * inR, ed = max(eR * inA, eA), nz = 0.75 + 0.5 * fbm(u * 4.0 + tt * 0.07);
      if (md < 0.5) { float dash = 0.35 + 0.65 * step(0.5, fract(an * 4.0 + s * 9.0 - tt * 0.25)); A = ins * 0.045 * nz + ed * 0.42 * dash; }
      else if (md < 1.5) { float front = mix(r0, 1.0, pr), band = exp(-sq((s - front) / 0.028)) * ins * step(pr, 0.995); A = ins * (0.07 + 0.17 * pr) * nz + ed * (0.55 + 0.4 * pr) + band * 0.5; C = mix(col, WH, clamp(ed * 0.4 + band * 0.5, 0.0, 1.0)); }
      else if (md < 2.5) { A = ins * (1.0 - pr) * 0.8 * nz + ed * (1.0 - pr); C = mix(col, WH, 0.65 * (1.0 - pr)); }
      else { A = ins * 0.11 * nz * pr + ed * 0.3 * pr; C = MINT; }
      /* (a plum veil under the light: the mark reads on the ivory floor as on the black) */ float V = md < 0.5 ? ins * 0.14 : md < 1.5 ? ins * (0.2 + 0.2 * pr) : md < 2.5 ? ins * 0.2 * (1.0 - pr) : 0.0;
      float a = clamp(A * v_c.a, 0.0, 0.92), dk = clamp(V * v_c.a, 0.0, 0.6) * (1.0 - a); gl_FragColor = vec4(C * a + PLUM * dk, a + dk); return; }
    if (v_k < 1057.5) { float ax = abs(u.x) / 0.9, md = floor(v_q.x / 10.0 + 0.001), pr = clamp(v_q.x - md * 10.0, 0.0, 1.0), hl = max(1.0, v_q.z), endF = 1.0 - smoothstep(1.0 - 1.6 / hl, 1.0, abs(u.y)), ins = (1.0 - smoothstep(0.97, 1.03, ax)) * endF;
      float e = exp(-sq((ax - 0.975) / 0.035)) * endF, along = u.y * hl, dash = 0.4 + 0.6 * step(0.5, fract(along * 0.5 - tt * 0.5)), nz = 0.75 + 0.5 * fbm(vec2(u.x * 2.0 + v_q.y, along * 0.6));
      if (md < 0.5) { float th = exp(-sq(u.x / 0.07)) * endF, run = exp(-sq((fract(abs(along) * 0.12 - tt * 0.9) - 0.5) / 0.14)); A = ins * (0.04 + 0.15 * pr) * nz + e * (0.3 + 0.5 * pr) * dash + th * (0.55 + 0.4 * pr) * (0.7 + 0.3 * run); C = mix(col, WH, clamp(th * 0.6, 0.0, 1.0)); }
      else if (md < 1.5) { float core = exp(-sq(u.x / 0.35)) * endF; A = (ins * 0.55 * nz + core * 0.6 + e * 0.6) * (1.0 - pr); C = mix(col, WH, 0.7 * (1.0 - pr)); }
      else { float core = exp(-sq(u.x / 0.3)) * endF, run = 0.5 + 0.5 * sin(along * 1.6 - tt * 9.0); A = ins * (0.06 + 0.18 * pr) * nz + e * (0.4 + 0.5 * pr) * dash + core * (0.14 + 0.36 * pr) * (0.75 + 0.25 * run); C = mix(col, WH, clamp(core * (0.25 + 0.4 * pr), 0.0, 1.0)); }
      float V = md < 0.5 ? ins * (0.14 + 0.16 * pr) : md < 1.5 ? 0.0 : ins * (0.16 + 0.2 * pr);
      float a = clamp(A * v_c.a, 0.0, 0.92), dk = clamp(V * v_c.a, 0.0, 0.6) * (1.0 - a); gl_FragColor = vec4(C * a + PLUM * dk, a + dk); return; }
    if (v_k < 1058.5) { float s = r / 0.92, md = floor(v_q.x / 10.0 + 0.001), pr = clamp(v_q.x - md * 10.0, 0.0, 1.0), ins = 1.0 - smoothstep(0.985, 1.015, s), e = exp(-sq((s - 0.985) / 0.02)), sd = v_q.y;
      if (md < 0.5) { float nb = 11.0, x = an / 6.2832 * nb + sd, ci = floor(x + 0.5), hh = h1(vec2(ci, sd)), wg = fbm(vec2(s * 3.0 + hh * 9.0, ci * 1.37)) - 0.5, d = abs(x - ci - wg * 0.7) * 6.2832 / nb * s, reach = pr * (0.7 + 0.5 * hh), root = exp(-sq(d / (0.035 * (1.2 - s)))) * smoothstep(reach + 0.05, reach - 0.1, s);
        float x2 = an / 6.2832 * nb * 2.0 + sd * 1.7, c2 = floor(x2 + 0.5), d2 = abs(x2 - c2 - (fbm(vec2(s * 4.0, c2 * 2.1 + sd)) - 0.5) * 0.8) * 6.2832 / (nb * 2.0) * s, tw = exp(-sq(d2 / 0.016)) * smoothstep(0.35, 0.5, s) * smoothstep(reach, reach - 0.15, s) * 0.6;
        A = ins * (0.06 + 0.14 * pr) * (0.75 + 0.5 * fbm(u * 3.0 + sd)) + e * (0.5 + 0.4 * pr) + max(root, tw) * (0.5 + 0.3 * pr) * ins; C = mix(col, WH, clamp(root * 0.5 + e * 0.3, 0.0, 1.0)); }
      else if (md < 1.5) { A = (ins * 0.7 * (0.75 + 0.5 * fbm(u * 3.0 + sd)) + e) * (1.0 - pr); C = mix(col, WH, 0.6 * (1.0 - pr)); }
      else if (md < 2.5) { float cr = mix(1.0, 0.45, pr), ring = exp(-sq((s - cr) / 0.05)); A = ins * (0.05 + 0.12 * pr) + e * 0.45 + ring * 0.5; C = mix(col, WH, ring * 0.4); }
      float V = md < 0.5 ? ins * (0.16 + 0.2 * pr) : md < 1.5 ? 0.0 : md < 2.5 ? ins * 0.2 : (1.0 - smoothstep(0.15, 1.0, s)) * pr * 1.6;   /* (mode 3: a soft shadow, the progress its darkness) */
      float a = clamp(A * v_c.a, 0.0, 0.92), dk = clamp(V * v_c.a, 0.0, 0.6) * (1.0 - a); gl_FragColor = vec4(C * a + PLUM * dk, a + dk); return; }
    if (v_k < 1059.5) { float s = r / 0.9, ch = clamp(v_q.x, 0.0, 1.0), stt = v_q.y, lit = clamp(v_q.z, 0.0, 1.0), ins = 1.0 - smoothstep(0.97, 1.03, s), ring = exp(-sq((s - 1.0) / 0.035)), ring2 = exp(-sq((s - 0.9) / 0.015)) * 0.4, turn = fract((an + 1.5708) / 6.2832);
      float marks = 0.6 + 0.4 * step(0.5, fract(an / 6.2832 * 24.0 + tt * (stt > 0.5 ? 0.35 : 0.0))); A = ins * 0.035 * lit + (ring * (0.3 + 0.4 * lit) + ring2 * lit) * marks;
      if (stt > 1.5 && stt < 2.5) { float arc = step(turn, ch) * exp(-sq((s - 1.0) / 0.075)), head = exp(-sq((turn - ch) / 0.02)) * exp(-sq((s - 1.0) / 0.12)); A += arc * 0.85 + head * 0.7 + ins * (0.06 + 0.1 * ch); C = mix(col, WH, clamp(head + arc * 0.25, 0.0, 1.0)); }
      if (stt > 2.5 && stt < 3.5) { float pu = 0.6 + 0.4 * sin(tt * 11.0); A += ins * 0.2 * pu + ring * 0.5 * pu; }
      if (stt > 3.5 && stt < 4.5) { A += ins * 0.14 + ring * 0.4; }
      if (stt > 4.5) { float hatch = step(0.5, fract((u.x + u.y) * 5.0)); A += ins * 0.1 * hatch + ring * 0.5; }
      float V = ring * 0.34 + ins * 0.05;
      float a = clamp(A * v_c.a, 0.0, 0.92), dk = clamp(V * v_c.a, 0.0, 0.6) * (1.0 - a); gl_FragColor = vec4(C * a + PLUM * dk, a + dk); return; }
    { float ax = abs(u.x), k = clamp(v_q.x, 0.0, 1.5), endF = smoothstep(1.0, 0.86, abs(u.y)), fl = fbm(vec2(u.x * 3.0 + v_q.y, u.y * 3.5 - tt * 2.6)), core = exp(-sq(u.x / (0.2 + 0.12 * fl))), halo = exp(-sq(u.x / 0.55)), bead = pow(0.5 + 0.5 * sin(u.y * 9.0 - tt * 8.0 + fl * 4.0), 6.0);
      float dr = v_q.z > 0.5 ? smoothstep(-1.0, 1.0, u.y) : 1.0; A = (core * (0.55 + 0.45 * bead) + halo * 0.22 * (0.6 + 0.8 * fl)) * endF * k * dr; C = mix(col, WH, clamp(core * (0.35 + 0.5 * bead), 0.0, 1.0));
      float a = clamp(A * v_c.a, 0.0, 0.9); gl_FragColor = vec4(C * a * 1.25, a * 0.8); return; } }
  /*</XU-FX>*/
  /*<KB-FX kinds 930..932 (v482 KB: 20zz1a/20zz2a/20zz3a, the Choir's bosses' own marks). A standalone block (always returns), separate ifs inside. All laid over (they must read on Tammor's pale bone floor, Veyra's mauve plates and the Heart's near-black bowl), every edge feathered, glow only (no hard outline, no numbers); v_c its colour, v_c.a its strength.
     930 an annulus on the floor (uv the unit disc, its outer edge at r 0.95): v_q.x its inner radius's share of the outer (0: a disc), v_q.y the mode (0 a quiet SAFE wash: a pale fill, soft dashed lines along both true edges; 1 falling dark: a dark fill, v_q.z its share; 2 a strike's wave: a bright band at v_q.z (0..1, inner to outer edge) running through it, a faint trail behind).
     931 a rectangle on the floor (uv -1..1 both ways, its true edges at |uv| 0.9; uv.y along it): v_q.x mode (0 a SAFE wash: a pale fill, soft dashed lines along its long edges; 1 a shelter: light rising from its uv.y -1 end, pulsing with v_q.z; 2 a scar: a dark splash of dust and scuffs, v_q.z its strength), v_q.y seed.
     932 a soft dark pool (uv the unit disc, a ragged edge): v_q.x its darkness, v_q.y seed.>*/
  if (v_k > 929.5 && v_k < 939.5) { float tt = u_t, an = atan(u.y, u.x), A = 0.0; vec3 C = col, WH = vec3(1.0, 0.98, 0.96), SH = vec3(0.06, 0.02, 0.05);
    if (v_k < 930.5) { float s = r / 0.95, r0 = clamp(v_q.x, 0.0, 0.98), md = v_q.y, inb = smoothstep(r0 - 0.01, r0 + 0.01, s) * (1.0 - smoothstep(0.985, 1.015, s));
      if (r0 < 0.01) inb = 1.0 - smoothstep(0.985, 1.015, s);
      if (md < 0.5) { float dash = 0.55 + 0.45 * step(0.5, fract(an / 6.2832 * 64.0 * (0.5 + 0.5 * s) + tt * 0.15)), e1 = r0 > 0.01 ? exp(-sq((s - r0 - 0.015) / 0.008)) : 0.0, e2 = exp(-sq((s - 0.97) / 0.008));
        A = inb * 0.13 * (0.8 + 0.4 * fbm(u * 3.0)) + (e1 + e2) * 0.55 * dash; C = mix(col, WH, clamp((e1 + e2) * 0.35, 0.0, 1.0)); }
      if (md > 0.5 && md < 1.5) { A = inb * 0.45 * clamp(v_q.z, 0.0, 1.0) * (0.85 + 0.3 * fbm(u * 2.5)); C = SH; }
      if (md > 1.5) { float w = mix(r0, 1.0, clamp(v_q.z, 0.0, 1.0)), band = exp(-sq((s - w) / 0.025)) * inb, trail = inb * smoothstep(w - 0.2, w, s) * step(s, w); A = band * 0.75 + trail * 0.18; C = mix(col, WH, band * 0.55); } }
    if (v_k > 930.5 && v_k < 931.5) { float ax = abs(u.x) / 0.9, ay = abs(u.y) / 0.9, md = v_q.x, ins = (1.0 - smoothstep(0.96, 1.04, ax)) * (1.0 - smoothstep(0.96, 1.04, ay));
      if (md < 0.5) { float dash = 0.55 + 0.45 * step(0.5, fract(u.y * 6.0 - tt * 0.3)), e = exp(-sq((ax - 0.97) / 0.025)) * (1.0 - smoothstep(0.96, 1.04, ay)); A = ins * 0.12 * (0.8 + 0.4 * fbm(u * 2.0 + v_q.y)) + e * 0.5 * dash; C = mix(col, WH, e * 0.3); }
      if (md > 0.5 && md < 1.5) { float g = 1.0 - clamp((u.y / 0.9 + 1.0) * 0.5, 0.0, 1.0), pu = 0.8 + 0.2 * clamp(v_q.z, 0.0, 1.0), dash = 0.5 + 0.5 * step(0.5, fract((u.x + u.y) * 5.0 - tt * 0.5)), e = (exp(-sq((ax - 0.97) / 0.03)) * (1.0 - smoothstep(0.96, 1.04, ay)) + exp(-sq((ay - 0.97) / 0.03)) * (1.0 - smoothstep(0.96, 1.04, ax))) * dash;
        A = ins * (0.06 + 0.32 * g * g) * pu + e * 0.45; C = mix(col, WH, g * 0.25); }
      if (md > 1.5) { float rr = length(u), rag = (fbm(u * 2.2 + v_q.y) - 0.5) * 0.5, sp = 1.0 - smoothstep(0.45 + rag, 0.95 + rag, rr), sc = exp(-sq((fract(an / 6.2832 * 9.0 + fbm(vec2(an * 2.0, v_q.y)) * 0.6) - 0.5) / 0.06)) * smoothstep(0.3, 0.7, rr) * (1.0 - smoothstep(0.75, 1.0, rr));
        float As = sp * 0.42 * clamp(v_q.z, 0.0, 1.0), Al = sc * 0.18 * clamp(v_q.z, 0.0, 1.0); A = Al + As * (1.0 - Al); C = (vec3(0.5, 0.44, 0.42) * Al + SH * As * (1.0 - Al)) / max(A, 0.001); } }
    if (v_k > 931.5 && v_k < 932.5) { float rag = (fbm(u * 2.0 + v_q.y) - 0.5) * 0.35; A = (1.0 - smoothstep(0.25, 1.0, r + rag)) * clamp(v_q.x, 0.0, 1.0) * 0.75; C = SH; }
    float a = clamp(A * v_c.a, 0.0, 0.92); gl_FragColor = vec4(C * a, a); return; }
  /*</KB-FX>*/
  /*<XO-FX kinds 1065..1079 (v484 XO: 20zzl3-rift-fiend-cath-3.js, Orryg's own marks). A standalone block (always returns), separate ifs inside. Glow only in the rift's palette, every edge feathered, true areas; v_c its colour, v_c.a its strength. A calm flag stills every pulse (Fewer effects, reduced motion).
     1065 a falling rib's shadow: on a lane (uv -1..1, its true edges at |uv.x| 0.9, uv.y along it over |uv.y| 0.96; v_q.y its length / width) or, mode 2, a disc (its true edge at r 0.9). v_q.x the tell 0..1 (the shadow gathers and darkens, a crescent's ribbed shade drifting in, the edge brightening) then 1..2 the strike fading (a pale flash). v_q.z = mode (0 the impact, 1 its echo: paler, a dashed edge, 2 the disc) + 10 x calm + 100 x seed.
     1066 a rising column over a sector (an upright quad: uv.y -1 its foot .. 1 its top): v_q.x 0..1 translucent and rising, 1..2 erupting bright and fading; v_q.y seed, v_q.z calm.
     1067 an annular sector on the floor (uv the unit disc, the outer true edge at r 0.96): v_q.x = the tell 0..1 / the strike 1..2 (+ 10: a column's foot, + 100: calm), v_q.y its axis, v_q.z = its half spread (over 3.1: the whole ring) + 10 x round(99 x inner radius / outer).
     1068 the wound's mark on the floor (uv the unit disc): a gold ring broken by a fracture; v_q.x its light 0..1, v_q.y the window's share left (a draining rim), v_q.z calm.>*/
  if (v_k > 1064.5 && v_k < 1079.5) { float tt = u_t, A = 0.0; vec3 C = col, WH = vec3(1.0, 0.98, 0.94), SH = vec3(0.045, 0.03, 0.075);
    if (v_k < 1065.5) { float md = mod(v_q.z, 10.0), calm = step(5.0, mod(v_q.z, 100.0)), sd = floor(v_q.z / 100.0), k = clamp(v_q.x, 0.0, 1.0), st = clamp(v_q.x - 1.0, 0.0, 1.0), fired = step(1.0, v_q.x), pu = mix(0.5 + 0.5 * sin(tt * (4.0 + 8.0 * k)), 0.7, calm);
      float ins, e, dash = 1.0; vec2 q;
      if (md > 1.5) { float s = r / 0.9; ins = 1.0 - smoothstep(0.97, 1.03, s); e = exp(-sq((s - 0.985) / 0.03)); q = u * 2.2 + sd; dash = 1.0; }
      else { float ax = abs(u.x) / 0.9, ay = abs(u.y) / 0.96; ins = (1.0 - smoothstep(0.97, 1.03, ax)) * (1.0 - smoothstep(0.985, 1.015, ay)); e = exp(-sq((ax - 0.985) / 0.035)) * (1.0 - smoothstep(0.985, 1.015, ay)); q = vec2(u.x * 1.6, u.y * v_q.y * 1.6) + sd; if (md > 0.5) dash = 0.35 + 0.65 * step(0.5, fract(u.y * v_q.y * 1.3)); }
      float rib = 0.5 + 0.5 * sin((md > 1.5 ? atan(u.y, u.x) * 5.0 + r * 4.0 : u.y * v_q.y * 2.4 + sin(u.x * 2.0) * 1.2) + sd), cloud = fbm(q * 0.9 + vec2(0.0, tt * 0.05 * (1.0 - calm))), dark = ins * (0.16 + 0.5 * k * k) * (0.62 + 0.38 * cloud) * (0.8 + 0.2 * rib) * (md > 0.5 && md < 1.5 ? 0.55 : 1.0);
      float As = dark * (1.0 - fired), Al = e * (0.35 + 0.5 * k) * dash * (0.75 + 0.25 * pu) * (1.0 - st) + ins * fired * (1.0 - st) * (1.0 - st) * 0.6;
      A = Al + As * (1.0 - Al); C = (mix(col, WH, clamp(fired * 0.7 + e * 0.25, 0.0, 1.0)) * Al + SH * As * (1.0 - Al)) / max(A, 0.001); }
    if (v_k > 1065.5 && v_k < 1066.5) { float k = clamp(v_q.x, 0.0, 1.0), st = clamp(v_q.x - 1.0, 0.0, 1.0), fired = step(1.0, v_q.x), h = u.y * 0.5 + 0.5, ax = abs(u.x), top = mix(0.25 + 0.55 * k, 1.0, fired), body = (1.0 - smoothstep(0.2, 1.0, ax)) * (1.0 - smoothstep(top - 0.4, top, h)) * smoothstep(0.0, 0.06, h);
      float fl = fbm(vec2(u.x * 2.5 + v_q.y, h * 4.0 - tt * (1.2 - 1.0 * v_q.z) * (0.4 + 1.6 * fired))), core = exp(-sq(ax / 0.32)), foot = exp(-sq(h / 0.16));
      A = body * (mix(0.16 + 0.14 * k, 0.85, fired) * (0.55 + 0.45 * fl) + core * 0.25 * fired + foot * 0.2) * (1.0 - st * 0.4); C = mix(col, WH, clamp(core * (0.25 + 0.6 * fired) + foot * 0.2, 0.0, 1.0)); }
    if (v_k > 1066.5 && v_k < 1067.5) { float calm = step(100.0, v_q.x), x = mod(v_q.x, 100.0), colm = step(10.0, x), uu = mod(x, 10.0), k = clamp(uu, 0.0, 1.0), st = clamp(uu - 1.0, 0.0, 1.0), fired = step(1.0, uu), spd = mod(v_q.z, 10.0), r0 = floor(v_q.z / 10.0) / 99.0 * 0.96, s = r, an = atan(u.y, u.x), da = abs(atan(sin(an - v_q.y), cos(an - v_q.y)));
      float aw = spd > 3.1 ? 1.0 : 1.0 - smoothstep(spd - 0.012 / max(s, 0.05), spd + 0.012 / max(s, 0.05), da), inb = smoothstep(r0 - 0.008, r0 + 0.008, s) * (1.0 - smoothstep(0.952, 0.968, s)) * aw;
      float eR = (exp(-sq((s - r0 - 0.012) / 0.012)) + exp(-sq((s - 0.948) / 0.012))) * aw, eA = spd > 3.1 ? 0.0 : exp(-sq((da - spd) * s / 0.014)) * step(r0, s) * step(s, 0.96), e = clamp(eR + eA, 0.0, 1.0), pu = mix(0.5 + 0.5 * sin(tt * (4.0 + 8.0 * k)), 0.7, calm);
      float band = exp(-sq((s - mix(r0, 0.96, k)) / 0.03)) * inb * (1.0 - fired), fill = inb * (0.05 + 0.13 * k) * (0.8 + 0.4 * fbm(u * 5.0 + v_q.y)) * (1.0 + colm * 0.4);
      A = (fill + e * (0.4 + 0.45 * k) * (0.75 + 0.25 * pu) + band * 0.35) * (1.0 - fired) + inb * fired * (1.0 - st) * (1.0 - st) * 0.7 + e * fired * (1.0 - st) * 0.5; C = mix(col, WH, clamp(e * 0.3 + fired * 0.65, 0.0, 1.0)); }
    if (v_k > 1067.5 && v_k < 1068.5) { float an = atan(u.y, u.x), lt = clamp(v_q.x, 0.0, 1.0), left = clamp(v_q.y, 0.0, 1.0), pu = mix(0.6 + 0.4 * sin(tt * 6.0), 0.75, v_q.z), ring = exp(-sq((r - 0.74) / 0.035)), gap = smoothstep(0.1, 0.16, abs(atan(sin(an - 1.5708), cos(an - 1.5708)))) * smoothstep(0.1, 0.16, abs(atan(sin(an + 1.5708), cos(an + 1.5708))));
      float jag = u.x + 0.07 * sin(u.y * 17.0) + 0.04 * sin(u.y * 41.0 + 1.0), crack = exp(-sq(jag / 0.03)) * (1.0 - smoothstep(0.86, 0.98, abs(u.y))), share = step(fract(an / 6.2832 + 0.25), left), rim = exp(-sq((r - 0.93) / 0.02)) * share * lt;
      A = (ring * gap * (0.45 + 0.5 * lt * pu) + crack * (0.5 + 0.5 * lt * pu) + rim * 0.8 + (1.0 - smoothstep(0.0, 0.74, r)) * 0.1 * lt); C = mix(col, WH, clamp(crack * 0.5 * lt + ring * 0.2, 0.0, 1.0)); }
    float a = clamp(A * v_c.a, 0.0, 0.94); gl_FragColor = vec4(C * a, a); return; }
  /*</XO-FX>*/
  /*<BE-FX kinds 750..755 (v478 BE: 20zt3-basilica-props.js, 20zt3b-basilica-pieces.js, 20zt4-basilica-sky.js: the Basilica of the Veiled Eye's light). A standalone block before the chain (always returns), separate ifs inside. 750, 754, 755 added light; 751..753 laid over (solid: they must read on pale calcite); every edge feathered, glow only (no outline, no numbers); v_c its colour, v_c.a its strength. (751/752: v_q.x's edge flags also take 4: the quad is the whole disc; else it is the sector's box, uv.x 0..1 out from the eye.)
     750 the ceiling slits' red light across the floor (uv.x along the band, uv.y across): soft, still, uneven, dust turning in it; v_q.x seed, v_q.y dust (0/1), v_q.z the band's half length in tiles.
     751 a gaze cone (uv the unit disc, axis +x, its reach at r 1): a veil of eye-light, brightest at the eye, scanning ripples running out, its true edges lit; v_q.x half-spread + 4 x edges (1 the lower edge is the cone's own, 2 the upper); v_q.y a screen's shadow cut into it (-1 none; else the screen's ends' angles packed a * 1024 + b, each (ang + 2) / 4 * 1023), v_q.z their reaches packed (each r / 1.25 * 1023): no light beyond the screen, a pale line round the shadow.
     752 a gaze's preview (as 751, no shadow): its two edges as faint pulsing light, a whisper of fill.
     753 a gaze line (a laser's tell; uv.x -1 .. 1 along, uv.y across): kindling from its ends as the strike nears (v_q.y 0..1), a bead of light scanning along; v_q.x seed, v_q.z its length in its widths.
     754 a shaft of the slits' light falling through the far dark (uv.y -1 its top .. 1 its foot, uv.x across): soft, tapering, dust in it; v_q.x seed.
     755 the veil over the courtyard's sky (uv -1..1): folds of pale light hanging and swaying, brighter at their hems; v_q.x seed. */
  if (v_k > 749.5 && v_k < 755.5) { vec3 L = vec3(0.0); float tt = u_t, an = atan(u.y, u.x);
    if (v_k < 750.5) { float x = u.x * max(1.0, v_q.z), y = u.y, band = exp(-sq(y / 0.5)), ends = 1.0 - smoothstep(1.0 - 1.0 / max(1.2, v_q.z), 1.0, abs(u.x)), side = 1.0 - smoothstep(0.75, 1.0, abs(y));
      float br = 0.8 + 0.2 * sin(tt * 0.45 + v_q.x * 3.0 + x * 0.11), un = 0.65 + 0.35 * n2(vec2(x * 0.35 + v_q.x * 5.0, y * 1.5)), core = exp(-sq(y / 0.22)) * 0.5;
      float dust = v_q.y * pow(n2(vec2(x * 2.6 - tt * 0.12, y * 5.0 + tt * 0.06 + v_q.x)), 14.0) * 2.2 * band;
      L = col * ((band * 0.2 + core * 0.04) * un * br + dust * 0.12) * ends * side; }
    if (v_k > 750.5 && v_k < 753.5) { vec3 C = col; float A = 0.0;   // (751..753 laid over: they must read on pale calcite as on black basalt)
      if (v_k < 752.5) { float fk = floor(v_q.x / 32.0 + 0.001), q0r = v_q.x - fk * 32.0, fl = floor(q0r / 4.0 + 0.001), hw = q0r - fl * 4.0, fL = mod(fl, 2.0), /* (v_q.x also carries 32 x the fill's level 0..15: alpha 0..0.6, set per cone so overlapping cones never sum past one cone's) */ fR = mod(floor(fl / 2.0 + 0.001), 2.0), full = floor(fl / 4.0 + 0.001), sh0 = min(1.0, sin(min(hw, 1.5)) + 0.12);
        vec2 p = full > 0.5 ? u : vec2(u.x * 0.5 + 0.5, u.y * sh0); float rp = length(p), ap = atan(p.y, p.x);   // (a tight quad round the sector: p the place in reaches from the eye)
        float eL = fL > 0.5 ? smoothstep(-hw, -hw + 0.07, ap) : step(-hw, ap), eR = fR > 0.5 ? 1.0 - smoothstep(hw - 0.07, hw, ap) : 1.0 - step(hw, ap), inA = eL * eR;
        float far = 1.0 - smoothstep(0.8, 1.0, rp), near = smoothstep(0.0, 0.07, rp), qe = (1.0 - smoothstep(0.9, 1.0, abs(u.x))) * (1.0 - smoothstep(0.9, 1.0, abs(u.y)));
        float ed = (fL > 0.5 ? exp(-sq((ap + hw) * rp / 0.03)) : 0.0) + (fR > 0.5 ? exp(-sq((ap - hw) * rp / 0.03)) : 0.0);
        if (v_k < 751.5) { float pu = fract(rp * 2.4 - tt * 0.85), wave = exp(-sq((pu - 0.5) / 0.07)) * (1.0 - rp * 0.5), fill = fk / 15.0 * 0.6 * (0.9 + 0.1 * (1.0 - rp));   // (an even, feathered fill)
          A = inA * fill * (1.0 + wave * 0.15) * far * near + ed * 0.95 * far * near; C = mix(col, vec3(1.0, 0.86, 0.8), clamp(ed * 0.4 + wave * 0.1, 0.0, 0.6));
          if (v_q.y >= 0.0) { float a0 = floor(v_q.y / 1024.0 + 0.001), a1 = v_q.y - a0 * 1024.0, d0 = floor(v_q.z / 1024.0 + 0.001), d1 = v_q.z - d0 * 1024.0;
            float t0 = a0 / 1023.0 * 4.0 - 2.0, t1 = a1 / 1023.0 * 4.0 - 2.0; vec2 P0 = d0 / 1023.0 * 1.25 * vec2(cos(t0), sin(t0)), P1 = d1 / 1023.0 * 1.25 * vec2(cos(t1), sin(t1)), e = P1 - P0;
            float le = max(length(e), 1e-4), sO = e.x * (-P0.y) - e.y * (-P0.x), dl = (e.x * (p.y - P0.y) - e.y * (p.x - P0.x)) / le * (sO > 0.0 ? -1.0 : 1.0);
            float sg = (P0.x * P1.y - P0.y * P1.x) > 0.0 ? 1.0 : -1.0, n0 = length(P0) > 1e-4 ? (P0.x * p.y - P0.y * p.x) / length(P0) * sg : 1.0, n1 = length(P1) > 1e-4 ? (p.x * P1.y - p.y * P1.x) / length(P1) * sg : 1.0;
            float sh = smoothstep(-0.006, 0.012, dl) * smoothstep(-0.006, 0.012, n0) * smoothstep(-0.006, 0.012, n1) * step(0.0, p.x * P0.x + p.y * P0.y + 0.001);
            float rim = sh * (exp(-sq(dl / 0.024)) + exp(-sq(n0 / 0.024)) * step(0.0, dl) + exp(-sq(n1 / 0.024)) * step(0.0, dl)) * far * inA;
            float As = inA * far * near * 0.55 + ed * 0.4 * far * near; vec3 Cs = mix(vec3(0.08, 0.06, 0.09), col, clamp(ed * 0.9, 0.0, 0.9));   // (in the shadow: a cool dark wash, the cone's own edges still lit, a pale line round the safe ground)
            A = mix(A, As, sh) + rim * 0.7; C = mix(mix(C, Cs, sh), vec3(0.96, 0.93, 0.86), clamp(rim, 0.0, 1.0)); } }
        else { float pu = 0.6 + 0.4 * sin(tt * 6.0 - rp * 3.0); A = inA * far * near * (0.05 + ed * 0.5 * pu); C = mix(col, vec3(1.0), ed * 0.3); }
        A *= qe; }
      else { float k = clamp(v_q.y, 0.0, 1.0), x = u.x, d = abs(u.y), core = exp(-sq(d / 0.16)), halo = exp(-d * 3.0) * 0.35, th = 1.0 - k * 1.15, kin = smoothstep(th - 0.12, th, abs(x)) * 0.75 + 0.25, ends = 1.0 - smoothstep(0.9, 1.0, abs(x));
        float bp = fract(tt * 0.7 + v_q.x * 0.13) * 2.0 - 1.0, bead = exp(-sq((x - bp) * max(1.0, v_q.z) / 1.2)) * core;
        A = (halo * (0.4 + 0.5 * k) + core * (0.45 + 0.5 * k) + bead * 0.5) * kin * ends * (1.0 - smoothstep(0.7, 1.0, d)); C = mix(col, vec3(1.0, 0.9, 0.86), clamp(core * k * 0.6 + bead * 0.6, 0.0, 0.8)); }
      float a = clamp(A * v_c.a, 0.0, 0.92); gl_FragColor = vec4(C * a, a); return; }
    if (v_k > 753.5 && v_k < 754.5) { float y = u.y * 0.5 + 0.5, w = mix(0.35, 0.95, y), x = u.x / w, prof = exp(-sq(x / 0.55)) * smoothstep(0.0, 0.2, y) * (1.0 - smoothstep(0.75, 1.0, y));
      float st = 0.7 + 0.3 * n2(vec2(x * 3.0 + v_q.x * 7.0, y * 2.0 - tt * 0.05)), dust = pow(n2(vec2(x * 6.0 + v_q.x, y * 14.0 + tt * 0.3)), 12.0) * 2.0;
      L = col * prof * (0.3 * st + dust * 0.5) * (1.0 - smoothstep(0.9, 1.0, abs(u.x))); }
    if (v_k > 754.5) { float x = u.x * 3.0 + v_q.x * 5.0, y = u.y * 0.5 + 0.5, sw = sin(tt * 0.25 + x * 0.6) * 0.15, f1 = n2(vec2(x * 1.6 + sw, tt * 0.04 + v_q.x)), f2 = n2(vec2(x * 4.0 - sw * 2.0, 3.0 + tt * 0.03));
      float fold = pow(0.5 + 0.5 * sin(x * 5.0 + f1 * 6.0 + sw * 4.0), 3.0), hemY = 0.72 + 0.12 * (f2 - 0.5), hem = exp(-sq((y - hemY) / 0.05)), body = smoothstep(0.0, 0.3, y) * (1.0 - smoothstep(hemY - 0.02, hemY + 0.08, y));
      L = (col * (body * (0.08 + 0.22 * fold) + hem * 0.35 * (0.5 + 0.5 * fold)) + vec3(1.0) * hem * fold * 0.12) * (1.0 - smoothstep(0.75, 1.0, abs(u.x))); }
    L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); return; }
  /*</BE-FX>*/
  /*<BM-FX kinds 770..775 (v478 BM: 20zt5-basilica-brood-gl.js, Rift 09's brood and its mini bosses: the petrification droplets, the sentinels' lock lines, the charge / slab lanes, bursts, a charge's dust plume, the Veil's chips). A standalone block before the chain (always returns), separate ifs inside. All laid over (solid: the cloister's and courtyard's floors are pale calcite, the sanctuary's black stone), every edge feathered, glow only (no hard outline, no numbers); v_c its colour (each land's own: deep red and burnt amber on the pale lands, bright on the dark)
     770 a droplet (uv.x along its flight): v_q.x 0 the bead (a milky calcite bead lit from above, a red heart with a slit seen through it, a glint, a mist wake), 1 its soft shadow on the floor; v_q.y seed
     771 a lock line (uv.x -1 the orb .. 1 you, uv.y across): v_q.x the lock 0..1 (beads of eye-light running along a faint thread; past 0.6 they join into one taut bright thread), v_q.y seed, v_q.z its half length in half widths
     772 a lane (uv.x -1 its source .. 1 its far end): v_q.x 0..1 a tell (a band of light filling out from the source behind a hot front, cracks of light along it, two soft rails), 1 + k its strike (a shock racing down it, dust, the band fading); v_q.y seed, v_q.z its length in its widths
     773 a burst at age v_q.x (uv a unit disc): v_q.z 0 a splash of white stone (drops flung out, a ring), 1 a crumble (a billow of calcite dust, chips falling, a soft flash), 2 a shock (a ring of dust and grit), 3 a puff (a small ring, a flash); v_q.y seed
     774 a charge's dust plume (uv.x -1 its tail .. 1 its head): a ridge of dust heaving along it, tapering back; v_q.x strength, v_q.y seed
     775 a flung chip (uv.x along its flight): a calcite shard with a red core, a wake; v_q.y seed
     776 the stone of Calcification on the pet's feet (v_q.x its height 0..1, v_q.y rooted, v_q.z seed). Since v478 BM's second pass these are queued into the environment's own ground / over passes (20zt3 BAS_PROPS), not a pass of their own>*/
  if (v_k > 769.5 && v_k < 776.5) {float tt = u_t, an = atan(u.y, u.x), A = 0.0; vec3 C = col; vec3 WH = vec3(1.0, 0.98, 0.94), RD = vec3(0.86, 0.16, 0.13);
    if (v_k < 770.5) {
      if (v_q.x > 0.5) { A = 0.32 * exp(-r * r * 2.6) * (1.0 - smoothstep(0.7, 1.0, r)); }
      if (v_q.x < 0.5) { vec2 bc = u - vec2(0.14, 0.0); float d = length(bc) / 0.42, body = 1.0 - smoothstep(0.86, 1.0, d), nz = sqrt(max(0.0, 1.0 - d * d)); vec3 nn = vec3(bc / 0.42, nz);
        float dif = clamp(dot(nn, normalize(vec3(-0.4, -0.55, 0.75))), 0.0, 1.0), heart = 1.0 - smoothstep(0.3, 0.46, d), slit = 1.0 - smoothstep(0.05, 0.09, abs(bc.y / 0.42 + 0.06 * sin(tt * 3.0 + v_q.y)));
        float gl0 = exp(-(sq(bc.x / 0.42 + 0.32) + sq(bc.y / 0.42 + 0.36)) / 0.012), rim = exp(-sq((d - 0.9) / 0.08));
        float wk = smoothstep(-1.0, -0.3, u.x) * (1.0 - smoothstep(-0.15, 0.2, u.x)), mist = exp(-sq(u.y / (0.14 + 0.2 * (0.2 - u.x)))) * wk * (0.5 + 0.7 * fbm(vec2(u.x * 4.0 + tt * 3.0 + v_q.y, u.y * 5.0)));
        vec3 bead = col * (0.55 + 0.5 * dif); bead = mix(bead, RD * (0.7 + 0.4 * dif), heart * 0.55); bead = mix(bead, vec3(0.08, 0.02, 0.02), heart * slit * 0.8 * step(0.0, bc.x + 0.12)); bead = mix(bead, WH, gl0 * 0.9 + rim * 0.25);
        C = mix(col, bead, body); A = body * 0.95 + mist * 0.32 * (1.0 - body); } }
    if (v_k > 770.5 && v_k < 771.5) { float xu = u.x * 0.5 + 0.5, ay = abs(u.y), k = clamp(v_q.x, 0.0, 1.0), s = smoothstep(0.55, 0.8, k), x = xu * max(v_q.z, 1.0);
      float wd = mix(0.2, 0.09, k), core = exp(-sq(u.y / wd)), bead = exp(-sq((fract(x * 0.32 - tt * 2.4 + v_q.y) - 0.5) / 0.16)), halo = exp(-sq(u.y / 0.65)), ends = smoothstep(0.0, 0.05, xu) * (1.0 - smoothstep(0.95, 1.0, xu));
      float tgt = exp(-sq((xu - 0.975) / 0.025)) * exp(-sq(u.y / 0.5)) * (0.25 + 0.5 * k);
      A = (core * (0.18 + 0.6 * s) + bead * core * 0.75 * (1.0 - 0.6 * s) + halo * (0.06 + 0.12 * k) + tgt) * ends; C = mix(col, WH, core * (0.2 + 0.4 * s) + tgt * 0.4); }
    if (v_k > 771.5 && v_k < 772.5) { float xu = u.x * 0.5 + 0.5, ay = abs(u.y), x = xu * max(v_q.z, 1.0), side = 1.0 - smoothstep(0.62, 1.0, ay), ends = smoothstep(0.0, 0.06, xu) * (1.0 - smoothstep(0.9, 1.0, xu));
      float rail = exp(-sq((ay - 0.8) / 0.09)), crk = smoothstep(0.035, 0.0, abs(fbm(vec2(x * 0.9 + v_q.y, u.y * 1.8)) - 0.5)) * side, dust = smoothstep(0.5, 0.85, fbm(vec2(x * 1.4 - tt * 0.9 + v_q.y, u.y * 1.7)));
      if (v_q.x < 1.0) { float k = clamp(v_q.x, 0.0, 1.0), front = 1.0 - smoothstep(k - 0.04, k + 0.02, xu), hot = exp(-sq((xu - k + sq(u.y) * 0.04) / 0.03)) * side;
        A = (side * (0.16 + 0.2 * k) * front * (0.9 + 0.2 * dust) + crk * front * (0.08 + 0.12 * k) + rail * (0.3 + 0.35 * k) + hot * (0.4 + 0.35 * k)) * ends; C = mix(col, WH, hot * 0.3 + crk * front * 0.1); }
      if (v_q.x >= 1.0) { float k = clamp(v_q.x - 1.0, 0.0, 1.0), sh = exp(-sq((xu - k * 1.1) / 0.07)) * side; A = (side * 0.34 * (1.0 - k) * (0.8 + 0.3 * dust) + crk * 0.12 * (1.0 - k) + sh * 0.65) * (1.0 - k * 0.7) * ends; C = mix(col, WH, sh * 0.3); } }
    if (v_k > 772.5 && v_k < 773.5) { float k = clamp(v_q.x, 0.0, 1.0), fe = 1.0 - smoothstep(0.86, 1.0, r), sty = v_q.z, sp = 0.0, ring = 0.0, fl = 0.0;
      if (sty < 0.5) { ring = exp(-sq((r - (0.12 + 0.75 * k)) / 0.07)) * (1.0 - k); fl = (1.0 - smoothstep(0.0, 0.5, r)) * sq(1.0 - k);
        for (int i = 0; i < 7; i++) { float fi = float(i), ra = fi * 0.897 + h1(vec2(fi, v_q.y)) * 0.6, rd = (0.25 + 0.6 * h1(vec2(fi, v_q.y + 4.0))) * smoothstep(0.0, 0.5, k); sp = max(sp, 1.0 - smoothstep(0.04, 0.08, length(u - vec2(cos(ra), sin(ra)) * rd))); }
        A = (ring * 0.6 + fl * 0.45 + sp * 0.75 * (1.0 - smoothstep(0.6, 1.0, k))) * fe; C = mix(col, WH, fl * 0.5 + sp * 0.3); }
      if (sty > 0.5 && sty < 1.5) { vec2 w = u * (1.0 / (0.35 + 0.65 * smoothstep(0.0, 0.7, k))); float rr = length(w), bil = smoothstep(0.35, 0.75, fbm(w * 2.2 + vec2(v_q.y, -tt * 0.6))) * (1.0 - smoothstep(0.55, 1.0, rr)); fl = (1.0 - smoothstep(0.0, 0.45, r)) * sq(1.0 - k) * step(k, 0.5);
        for (int i = 0; i < 6; i++) { float fi = float(i), ra = fi * 1.047 + h1(vec2(fi, v_q.y)) * 0.8, rd = (0.3 + 0.5 * h1(vec2(fi, v_q.y + 2.0))) * smoothstep(0.0, 0.4, k); vec2 cp = vec2(cos(ra), sin(ra)) * rd + vec2(0.0, 0.25 * k * k); sp = max(sp, 1.0 - smoothstep(0.03, 0.06, length(u - cp))); }
        A = (bil * (0.55 * (1.0 - k * 0.8)) + fl * 0.3 + sp * 0.6 * (1.0 - smoothstep(0.7, 1.0, k))) * fe; C = mix(col, WH, fl * 0.4 + bil * 0.12); }
      if (sty > 1.5 && sty < 2.5) { ring = exp(-sq((r - (0.15 + 0.8 * k)) / (0.08 + 0.06 * k))) * (1.0 - k) * (0.7 + 0.5 * fbm(vec2(an * 3.0, r * 4.0 + v_q.y))); fl = (1.0 - smoothstep(0.0, 0.5, r)) * sq(1.0 - k);
        for (int i = 0; i < 8; i++) { float fi = float(i), ra = fi * 0.785 + h1(vec2(fi, v_q.y)) * 0.6, rd = (0.25 + 0.65 * h1(vec2(fi, v_q.y + 4.0))) * smoothstep(0.0, 0.45, k); sp = max(sp, 1.0 - smoothstep(0.03, 0.06, length(u - vec2(cos(ra), sin(ra)) * rd))); }
        A = (ring * 0.7 + fl * 0.35 + sp * 0.6 * (1.0 - smoothstep(0.6, 1.0, k))) * fe; C = mix(col, WH, fl * 0.25); }
      if (sty > 2.5) { ring = exp(-sq((r - (0.1 + 0.6 * k)) / 0.08)) * (1.0 - k); fl = (1.0 - smoothstep(0.0, 0.4, r)) * sq(1.0 - k); A = (ring * 0.55 + fl * 0.55) * fe; C = mix(col, WH, fl * 0.5); } }
    if (v_k > 773.5 && v_k < 774.5) { float xu = u.x * 0.5 + 0.5, s = clamp(v_q.x, 0.0, 1.0), lump = fbm(vec2(u.x * 3.0 - tt * 2.6 + v_q.y, u.y * 2.0)), ridge = exp(-sq(u.y / ((0.25 + 0.3 * xu) * (0.7 + 0.4 * lump)))), crest = exp(-sq((u.y + 0.12) / 0.1)) * smoothstep(0.5, 0.78, lump);
      A = (ridge * (0.3 + 0.35 * lump) + crest * 0.25) * s * smoothstep(0.0, 0.35, xu) * (1.0 - smoothstep(0.88, 1.0, xu)); C = mix(col, WH, crest * 0.35); }
    if (v_k > 774.5 && v_k < 775.5) { vec2 q = u -vec2(0.15, 0.0); float sh = abs(q.x) / 0.5 + abs(q.y) / 0.24, body = 1.0 - smoothstep(0.85, 1.0, sh), facet = step(0.0, q.y) * 0.25, core = exp(-sq(length(q) / 0.16));
      float wk = exp(-sq(u.y / (0.1 + 0.15 * (0.3 - u.x)))) * smoothstep(-1.0, -0.35, u.x) * (1.0 - smoothstep(-0.3, 0.0, u.x));
      C = mix(mix(col * (0.85 - facet), RD, core * 0.7), WH, (1.0 - smoothstep(0.0, 0.3, abs(q.y + 0.08))) * body * 0.2); A = body * 0.95 + core * 0.3 + wk * 0.3 * (1.0 - body); }
    if (v_k > 775.5) { // 776 the stone of Calcification over the pet's feet (uv.x across, uv.y -1 top .. 1 the floor): a crust of calcite rising with v_q.x (0..1), cracked, its top lit; v_q.y 1 rooted (a cocoon, a soft pulse of v_c's light round it); v_q.z seed
      float h = (1.0 - u.y) * 0.5 - 0.1, ax = abs(u.x), prof = (0.62 + 0.38 * n2(vec2(u.x * 3.2 + v_q.z, v_q.z))) * sqrt(max(0.0, 1.0 - sq(u.x / 0.86))) * 0.86, top = prof - h;
      float body = smoothstep(0.0, 0.04, top) * smoothstep(-0.02, 0.03, h + 0.06) * (1.0 - smoothstep(0.8, 0.9, ax)), rim = exp(-sq(top / 0.035)) * step(0.0, h), crk = smoothstep(0.03, 0.0, abs(fbm(vec2(u.x * 2.6 + v_q.z, h * 4.0)) - 0.5)) * body;
      vec3 st = mix(vec3(0.66, 0.62, 0.54), vec3(0.95, 0.92, 0.85), smoothstep(-0.05, 0.6, h)) * (0.88 + 0.2 * n2(u * 14.0 + v_q.z));
      st = mix(st, vec3(0.3, 0.27, 0.24), crk * 0.7); st = mix(st, vec3(1.0, 0.99, 0.95), rim * 0.6);
      float pul = v_q.y > 0.5 ? (0.5 + 0.5 * sin(tt * 10.0)) : 0.0, halo = exp(-sq(max(0.0, -top) / 0.12)) * (1.0 - body) * pul * (1.0 - smoothstep(0.85, 1.0, ax));
      C = mix(col, st, body); A = body * 0.95 + halo * 0.35 + rim * 0.1 * (1.0 - body); }
    float a = clamp(A * v_c.a, 0.0, 0.92); gl_FragColor = vec4(C * a, a); return; }
  /*</BM-FX>*/
  /*<XM-FX kinds 1035..1041 (v484 XM: 20zzk5-cath-brood-gl.js, the Cathedral's brood). A standalone block (always returns), separate ifs inside. All laid over (they must read on the polished black floors as on the ivory ring), every edge feathered, glow only (no hard outline, no numbers); v_c its colour (gold, mint or coral, each land's own); v_q.y + 1000: calm (Fewer effects or reduced motion: nothing drifts or flickers; a tell still fills to its time).
     1035 a lane (uv.x -1 its start .. 1 its far end, uv.y across, the true edge at |uv.y| 0.8): v_q.x 0..1 the tell (rails, a front filling it, chevrons running along it), 1..2 the strike fading; v_q.y seed + 100 x its style (0 a paradox mite's pounce; 1 the same lane held for its late shadow: a dark heart, mint rails; 2 a choirless mouth's output: teeth along the rails; 3 a coffin runner's charge: its end, where it strikes, marked); v_q.z its length in its widths.
     1036 a ring pulse (uv the unit disc): v_q.z -1 its tell (the pilgrim's rim kindling, ripples toward the edge the ring will reach, v_q.x 0..1 its time), v_q.z -2 a disc's tell (a coffin runner's strike at its lane's end, the true edge at r 0.88: a wash, the edge as a soft band, a ring closing in; v_q.x 1..2 the strike's shock ring), else a narrow ring at radius v_q.x of half width v_q.z; v_q.y seed.
     1037 a tether (uv.x -1 what it holds .. 1 the creature): v_q.y seed + 100 x its style (0 a world leech's: two mint strands wound round each other, a dark thread between, motes drawn out of the socket into the leech, a knot of light on the socket; 1 a pilgrim's shield thread: thin, gold-mint); v_q.x strength, v_q.z its half length in half widths.
     1038 a pilgrim's shield round a creature (uv the unit disc, the shell at r 0.8): three petal arcs closing in round it and turning slowly, a faint filled shell; v_q.x strength, v_q.y seed.
     1039 a burst at age v_q.x (uv the unit disc): ivory shards and gold flakes flung, a mint ring; v_q.z 1: black lacquer chips too; 2: a wide mint flash (a pilgrim); v_q.y seed.
     1040 a paradox mite's late shadow on the floor (uv the unit disc): a plum-dark pool, its rim kindling mint as its strike comes (v_q.z 0..1); v_q.x strength, v_q.y seed.
     1041 a gold halo round a tooth symbol (uv the unit disc: over a choirless mouth and over its paired opening; the symbol itself is drawn by the rules' own painter): a ring of three slow arcs, brighter with v_q.x (the spit charging); v_q.z 1: a swirl drawn in (gaping, swallowing)>*/
  if (v_k > 1034.5 && v_k < 1041.5) { float ev = floor(v_q.y / 2000.0 + 0.0001), qv = v_q.y - ev * 2000.0, cm = step(999.5, qv), qy = qv - cm * 1000.0, tt = u_t * (1.0 - cm), an = atan(u.y, u.x), A = 0.0; vec3 C = col, WH = vec3(1.0, 0.98, 0.94), MI = vec3(0.61, 0.94, 0.87), GO = vec3(0.9, 0.74, 0.42), PL = vec3(0.09, 0.07, 0.13), BO = vec3(0.93, 0.89, 0.78);
    /* (v485 YM) v_q.y + 2000 x the colourway (1 Light, 2 Dark, 3 Thunder; 0 the originals, as above): its own light, metal, shards and dark */
    if (ev > 0.5) { float f1 = step(ev, 1.5), f2 = step(1.5, ev) * step(ev, 2.5), f3 = step(2.5, ev);
      MI = vec3(0.86, 0.38, 0.62) * f1 + vec3(0.62, 0.55, 1.0) * f2 + vec3(1.0, 0.95, 0.66) * f3; GO = vec3(0.9, 0.52, 0.46) * f1 + vec3(0.74, 0.6, 1.0) * f2 + vec3(1.0, 0.84, 0.28) * f3;
      PL = vec3(0.2, 0.07, 0.12) * f1 + vec3(0.05, 0.03, 0.08) * f2 + vec3(0.06, 0.065, 0.08) * f3; BO = vec3(0.99, 0.96, 0.97) * f1 + vec3(0.24, 0.16, 0.34) * f2 + vec3(0.56, 0.59, 0.65) * f3; }
    if (v_k < 1035.5) { float sty = floor(qy / 100.0 + 0.01), sd = qy - sty * 100.0, pg = v_q.x, asp = max(v_q.z, 1.0), xu = u.x * 0.5 + 0.5, x = xu * asp, ay = abs(u.y);
      float side = 1.0 - smoothstep(0.62, 1.0, ay), ends = smoothstep(0.0, 0.05, xu) * (1.0 - smoothstep(0.94, 1.0, xu)), rails = exp(-sq((ay - 0.8) / 0.08)), endm = exp(-sq((xu - 0.9) / 0.06)) * side;
      if (pg <= 1.0) { float k = clamp(pg, 0.0, 1.0), front = 1.0 - smoothstep(k - 0.05, k + 0.01, xu), hot = exp(-sq((xu - k) / 0.03)) * side, chev = exp(-sq((fract(x * 0.8 - ay * 0.5 - tt * 0.7) - 0.5) / 0.1)) * side;
        A = side * (0.12 + 0.14 * k) * (0.85 + 0.3 * fbm(vec2(x * 1.3 + sd, u.y * 2.0))) + rails * (0.38 + 0.3 * k) + side * front * 0.12 * k + hot * (0.2 + 0.35 * k) + chev * (0.1 + 0.15 * k);
        C = mix(mix(col, GO, rails * 0.3), WH, clamp(hot * 0.45, 0.0, 1.0));
        if (sty > 0.5 && sty < 1.5) { float core = exp(-sq(u.y / 0.42)); C = mix(mix(col, MI, rails * 0.5), PL, core * 0.7 * (1.0 - hot)); A = A * 0.8 + core * side * (0.22 + 0.2 * k); }
        if (sty > 1.5 && sty < 2.5) { float te = 0.6 + 0.2 * abs(fract(x * 1.2) - 0.5) * 2.0, tooth = smoothstep(te - 0.03, te + 0.03, ay) * (1.0 - smoothstep(0.78, 0.86, ay)); A += tooth * (0.22 + 0.28 * k); C = mix(C, WH, tooth * 0.3); }
        if (sty > 2.5) { A += endm * (0.3 + 0.45 * k); C = mix(C, WH, endm * 0.4); }
        A *= ends; }
      else { float af = clamp(pg - 1.0, 0.0, 1.0), core = exp(-sq(u.y / 0.3)), fl = 0.85 + 0.15 * sin(tt * 30.0 + x * 3.0); A = (side * 0.35 + core * 0.4) * (1.0 - af) * ends * fl; C = mix(col, WH, core * 0.6 * (1.0 - af));
        if (sty > 0.5 && sty < 1.5) C = mix(C, PL, 0.45 * side * (1.0 - core * 0.5));
        if (sty > 2.5) { float bl = exp(-sq((xu - 0.9) / (0.06 + 0.1 * af))) * side; A += bl * 0.6 * (1.0 - af) * ends; } } }
    if (v_k > 1035.5 && v_k < 1036.5) { float rho = clamp(v_q.x, 0.0, 1.5), w = abs(v_q.z), fe = 1.0 - smoothstep(0.92, 1.0, r);
      if (v_q.z < -1.5) { float pg = v_q.x, k = clamp(pg, 0.0, 1.0), af = clamp(pg - 1.0, 0.0, 1.0), inr = 1.0 - smoothstep(0.82, 0.92, r);
        if (pg <= 1.0) { float band = exp(-sq((r - 0.88) / 0.05)), close = exp(-sq((r - max(0.04, 1.0 - k) * 0.88) / 0.045)) * step(0.04, 1.0 - k), wash = inr * (0.12 + 0.2 * k) * (0.85 + 0.3 * fbm(u * 3.0 + qy));
          A = clamp(band * (0.4 + 0.3 * k) + close * (0.36 + 0.4 * k) + wash, 0.0, 1.0) * fe; C = mix(mix(col, GO, band * 0.4), WH, close * 0.45); }
        else { float rr = 0.2 + 0.7 * sqrt(af), sh = exp(-sq((r - rr) / (0.04 + 0.07 * af))); A = (sh * 0.75 + exp(-r * r * (4.0 + 12.0 * af)) * 0.4) * (1.0 - af) * fe; C = mix(col, WH, sh * 0.5 + 0.2); } }
      else if (v_q.z < 0.0) { float k = clamp(rho, 0.0, 1.0), band = exp(-sq((r - 0.88) / 0.05)), st = exp(-sq((r - (0.16 + 0.1 * k)) / 0.05)), rq = fract(r * 3.0 - tt * 1.2 - cm * k), rip = exp(-sq((rq - 0.5) / 0.12)) * smoothstep(0.1, 0.3, r) * (1.0 - smoothstep(0.8, 0.9, r));
        A = (band * (0.3 + 0.25 * k) + st * (0.3 + 0.5 * k) + rip * (0.08 + 0.14 * k)) * fe; C = mix(col, WH, st * 0.5); }
      else { float ring = exp(-sq((r - rho) / max(0.02, w))), trail = exp(-sq((r - rho + w * 2.0) / (w * 3.0 + 0.01))) * step(r, rho) * 0.35, sp = 0.75 + 0.25 * sin(an * 24.0 + qy + tt * 3.0);
        A = (ring * 0.85 * sp + trail) * fe; C = mix(col, WH, ring * 0.55); } }
    if (v_k > 1036.5 && v_k < 1037.5) { float sty = floor(qy / 100.0 + 0.01), sd = qy - sty * 100.0, xu = u.x * 0.5 + 0.5, s = clamp(v_q.x, 0.0, 1.0), x = xu * max(v_q.z, 1.0), ends = smoothstep(0.0, 0.05, xu) * (1.0 - smoothstep(0.94, 1.0, xu));
      float wv = sin(x * 1.6 - tt * 2.0 + sd) * 0.28 * sin(xu * 3.14159), s1 = exp(-sq((u.y - wv) / 0.1)), s2 = exp(-sq((u.y + wv) / 0.08)), halo = exp(-sq(u.y / 0.5));
      float mote = exp(-sq((fract(x * 0.45 - tt * 1.3 + sd) - 0.5) / 0.1)) * exp(-sq((u.y - wv) / 0.2)), knot = exp(-sq((xu - 0.07) / 0.05)) * exp(-sq(u.y / 0.6));
      if (sty < 0.5) { A = (s1 * 0.5 + s2 * 0.34 + halo * 0.1 + mote * 0.6 + knot * 0.5) * s * ends; C = mix(mix(col, PL, exp(-sq(u.y / 0.07)) * 0.6 * (1.0 - s1) * (1.0 - s2)), WH, clamp(s1 * 0.3 + mote * 0.5 + knot * 0.4, 0.0, 1.0)); }
      else { A = (s1 * 0.4 + halo * 0.08 + mote * 0.35) * s * ends; C = mix(mix(col, GO, 0.4), WH, s1 * 0.3); } }
    if (v_k > 1037.5 && v_k < 1038.5) { float s = clamp(v_q.x, 0.0, 1.0), rr = mix(1.0, 0.8, s), rim = exp(-sq((r - rr) / 0.05)), pa = mod(an + tt * 0.5 + qy, 2.0944) - 1.0472, arc = 1.0 - smoothstep(0.8, 1.0, abs(pa)), tip = exp(-sq((abs(pa) - 0.92) / 0.06)) * exp(-sq((r - rr + 0.06) / 0.07));
      float shell = pow(clamp(r / rr, 0.0, 1.0), 3.0) * (1.0 - smoothstep(rr - 0.02, rr + 0.03, r));
      A = (rim * arc * 0.75 + tip * 0.4 + shell * 0.16) * s * (1.0 - smoothstep(0.95, 1.0, r)); C = mix(mix(col, GO, 0.3 * rim), WH, clamp(rim * arc * 0.4 + tip * 0.3, 0.0, 1.0)); }
    if (v_k > 1038.5 && v_k < 1039.5) { float k = clamp(v_q.x, 0.0, 1.0), fe = 1.0 - smoothstep(0.86, 1.0, r), sty = v_q.z, sp = 0.0, gli = 0.0, dk = 0.0, ring = exp(-sq((r - (0.12 + 0.75 * k)) / 0.07)) * (1.0 - k), fl = (1.0 - smoothstep(0.0, 0.5 + 0.3 * step(1.5, sty), r)) * sq(1.0 - k);
      for (int i = 0; i < 10; i++) { float fi = float(i), ra = fi * 0.628 + h1(vec2(fi, qy)) * 0.5, rd = (0.2 + 0.7 * h1(vec2(fi, qy + 2.0))) * smoothstep(0.0, 0.5, k); vec2 qq = u - vec2(cos(ra), sin(ra) * 0.85 + 0.25 * k * k) * rd; float c2 = cos(ra + fi), s2 = sin(ra + fi); vec2 q2 = vec2(c2 * qq.x + s2 * qq.y, -s2 * qq.x + c2 * qq.y);
        float ch = 1.0 - smoothstep(0.7, 1.0, abs(q2.x) / 0.085 + abs(q2.y) / 0.05); if (i > 7) dk = max(dk, ch); else if (i > 4) gli = max(gli, ch * (0.6 + 0.4 * step(0.5, fract(tt * 7.0 + fi * 0.37)))); else sp = max(sp, ch); }
      dk *= step(0.5, sty) * step(sty, 1.5); float lv = 1.0 - smoothstep(0.6, 1.0, k);
      A = (ring * 0.5 + fl * (0.4 + 0.3 * step(1.5, sty)) + (sp * 0.9 + gli * 0.9 + dk * 0.85) * lv) * fe; C = mix(mix(mix(MI, BO, sp), GO, gli), PL, dk); C = mix(C, WH, fl * 0.35); }
    if (v_k > 1039.5 && v_k < 1040.5) { float s = clamp(v_q.x, 0.0, 1.0), hot = clamp(v_q.z, 0.0, 1.0), body = 1.0 - smoothstep(0.3, 0.9, r * (1.0 + 0.14 * fbm(u * 3.0 + vec2(qy, tt * 0.6)))), rim = exp(-sq((r - 0.7) / 0.09));
      A = (body * 0.6 + rim * (0.08 + 0.5 * hot) * (0.85 + 0.15 * sin(tt * 10.0))) * s; C = mix(PL * 0.5, mix(MI, col, 0.4), clamp(rim * (0.3 + 0.7 * hot) * (1.0 - body * 0.5), 0.0, 1.0)); }
    if (v_k > 1040.5) { float s = clamp(v_q.x, 0.0, 1.0), ring = exp(-sq((r - 0.84) / 0.06)), inn = exp(-r * r * 3.0) * 0.22, arcs = 0.7 + 0.3 * sin(an * 3.0 - tt * 1.5 + qy);
      float sw = exp(-sq((fract(an / 6.28318 * 3.0 + r * 1.5 + tt * 1.2) - 0.5) / 0.12)) * smoothstep(0.25, 0.45, r) * (1.0 - smoothstep(0.72, 0.86, r)) * step(0.5, v_q.z);
      A = (ring * (0.16 + 0.55 * s) * arcs + inn * (0.4 + 0.6 * s) + sw * 0.45) * (1.0 - smoothstep(0.94, 1.0, r)); C = mix(col, WH, clamp(ring * 0.3 * s + sw * 0.3, 0.0, 1.0)); }
    float a = clamp(A * v_c.a, 0.0, 0.92); gl_FragColor = vec4(C * a, a); return; }
  /*</XM-FX>*/
  /*<CM-FX kinds 870..877 (v481 CM: 20zo5-colours-brood-gl.js, the Sea of Fallen Colours' brood and its mini bosses). A standalone block before the chain (always returns), separate ifs inside. All laid over (solid: they must read on the shore's pale glass sand and the reefs' bright shallows as on the deep's indigo), every edge feathered, glow only (no hard outline, no numbers); v_c its colour (each land's own: deep on the pale lands, bright on the dark).
     870 a circle's tell (uv the unit disc, the true edge at r 0.88): v_q.x 0..1 the tell (an even wash, a band at the true edge, a ring closing in), 1..2 the strike fading; v_q.y seed; v_q.z mode (0 a splash of paint to come: blots gathering, the strike flinging drops; 1 a drain: grey rings running inward; 2 the unseen colour's burst: a swirl of its two hues; 3 a bloom of it: petals).
     871 a lane (uv.x -1 its source .. 1 its far end, uv.y across, the true edge at |uv.y| 0.8): v_q.x 0..1 the tell (a band filling behind a hot front, its rails), 1..2 firing (a bright core) fading; v_q.y seed + 100 x mode (0 a prism ray's beam: its rails split into a spectrum; 1 a coloured beam; 2 a beam a lens will catch: a cap of light at its end; 3 a lunge: chevrons running out; 4 a glass turtle's charge: chevrons and glints); v_q.z its length in its widths.
     872 an arc (uv the unit disc, axis +x, its reach at r 0.95): v_q.x 0..1 the tell (an even fill, its true edges lit, a front running out), 1..2 the slash: a crescent of the unseen colour sweeping across it, fading; v_q.y seed; v_q.z its half-spread.
     873 a stain that slows (uv the unit disc, its true edge at r 0.92): v_q.x its strength 0..1, v_q.y seed, v_q.z mode (0 a glossy blot of paint with splatter and a slow swirl; 1 Bleach's drained grey: a chalky ring).
     874 a burst at age v_q.x (uv the unit disc): v_q.z 0 a splash of paint (drops flung, a ring), 1 glass shattering (glinting shards flung, a ring), 2 the unseen colour fading upward (wisps rising), 3 grey dust (a billow), 4 a pop of light; v_q.y seed.
     875 a drain (uv.x -1 you .. 1 the greyling): beads of every colour running along a faint thread into it; v_q.x strength, v_q.y seed, v_q.z its half length in half widths.
     876 a flung shard of glass (uv.x along its flight): a sliver of glass in v_c, a spectrum along its edge, a glint, a short wake; v_q.y seed.
     877 a charge's plume (uv.x -1 its tail .. 1 its head): a ridge of glittering glass sand kicked up, tapering back; v_q.x strength, v_q.y seed>*/
  if (v_k > 869.5 && v_k < 879.5) { float tt = u_t, an = atan(u.y, u.x), A = 0.0; vec3 C = col, WH = vec3(1.0, 0.99, 0.97), U1 = vec3(0.88, 0.3, 1.0), U2 = vec3(0.3, 1.0, 0.85);
    if (v_k < 870.5) { float pg = v_q.x, k = clamp(pg, 0.0, 1.0), af = clamp(pg - 1.0, 0.0, 1.0), md = v_q.z, fade = 1.0 - smoothstep(0.9, 1.0, r), inr = 1.0 - smoothstep(0.82, 0.92, r);
      if (pg <= 1.0) { float band = exp(-sq((r - 0.88) / 0.05)), close = exp(-sq((r - max(0.04, 1.0 - k) * 0.88) / 0.045)) * step(0.04, 1.0 - k), wash = inr * (0.18 + 0.22 * k) * (0.82 + 0.36 * fbm(u * 3.2 + v_q.y)), tex = 0.0; vec3 TC = col;
        if (md < 0.5) { tex = smoothstep(0.55, 0.78, fbm(u * 2.4 + v_q.y + vec2(0.0, tt * 0.2))) * inr * 0.28 * k; }
        if (md > 0.5 && md < 1.5) { float rq = fract(r * 3.0 + tt * 1.2); tex = exp(-sq((rq - 0.5) / 0.12)) * 0.2 * inr; }
        if (md > 1.5 && md < 2.5) { float sw = 0.5 + 0.5 * sin(an * 5.0 + r * 9.0 - tt * 4.0); tex = sw * 0.16 * inr * k; TC = mix(U1, U2, sw); }
        if (md > 2.5) { float pet = 0.5 + 0.5 * cos(an * 6.0 + tt * 0.8); tex = smoothstep(0.55, 0.95, pet) * smoothstep(0.15, 0.6, r) * inr * 0.22 * k; TC = mix(col, U1, 0.3); }
        A = clamp(band * (0.55 + 0.35 * k) + close * (0.45 + 0.4 * k) + wash + tex, 0.0, 1.0); C = mix(mix(col, TC, clamp(tex * 3.0, 0.0, 0.6)), WH, close * 0.5 + band * 0.2); }
      else { float sp = exp(-sq((r - (0.2 + 0.75 * sqrt(af))) / (0.05 + 0.08 * af))), drops = 0.0;
        for (int i = 0; i < 8; i++) { float fi = float(i), ra = fi * 0.785 + h1(vec2(fi, v_q.y)) * 0.7, rd = (0.3 + 0.62 * h1(vec2(fi, v_q.y + 3.0))) * smoothstep(0.0, 0.6, af); drops = max(drops, 1.0 - smoothstep(0.05, 0.1, length(u - vec2(cos(ra), sin(ra)) * rd))); }
        C = mix(md > 1.5 && md < 2.5 ? mix(U1, U2, 0.5 + 0.5 * sin(an * 2.0)) : col, WH, 0.3); A = (exp(-r * r * (3.0 + 10.0 * af)) * 0.45 + sp * 0.6 + drops * 0.7 * step(md, 0.5) * (1.0 - smoothstep(0.6, 1.0, af))) * (1.0 - af); }
      A *= fade; }
    if (v_k > 870.5 && v_k < 871.5) { float md = floor(v_q.y / 100.0), sd = v_q.y - md * 100.0, pg = v_q.x, asp = max(v_q.z, 1.0), xu = u.x * 0.5 + 0.5, x = xu * asp, ay = abs(u.y);
      float side = 1.0 - smoothstep(0.6, 1.0, ay), ends = smoothstep(0.0, 0.04, xu) * (1.0 - smoothstep(0.94, 1.0, xu)), rails = exp(-sq((ay - 0.8) / 0.09)), prism = (md < 0.5 || (md > 1.5 && md < 2.5)) ? 1.0 : 0.0;
      vec3 spc = clamp(abs(mod((u.y * 0.42 + 0.42) * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
      if (pg <= 1.0) { float k = clamp(pg, 0.0, 1.0), front = 1.0 - smoothstep(k - 0.05, k + 0.01, xu), hot = exp(-sq((xu - k) / 0.03)) * side, ch = fract(x * 0.5 - ay * 0.4 - tt * 1.3), chev = exp(-sq((ch - 0.5) / 0.08)) * (1.0 - smoothstep(0.5, 0.85, ay)) * step(2.5, md);
        float gli = md > 3.5 ? step(0.93, h1(floor(vec2(x * 6.0, u.y * 4.0)) + floor(tt * 6.0))) * side : 0.0;
        A = (side * (0.18 + 0.2 * k) * (0.85 + 0.3 * fbm(vec2(x * 1.3 + sd, u.y * 2.0))) + rails * (0.42 + 0.35 * k) + side * front * 0.14 * k + hot * (0.3 + 0.4 * k) + chev * 0.25 * k + gli * 0.4) * ends;
        C = mix(col, WH, clamp(hot * 0.5 + chev * 0.35 + rails * 0.1 + gli, 0.0, 1.0)); C = mix(C, spc, prism * rails * 0.75);
        if (md > 1.5 && md < 2.5) { float cap = exp(-sq((xu - 0.96) / 0.035)) * side; A += cap * 0.6 * k; C = mix(C, WH, cap * 0.6); } }
      else { float af = clamp(pg - 1.0, 0.0, 1.0), core = exp(-sq(u.y / 0.28)), fl = 0.85 + 0.15 * sin(tt * 40.0 + x * 3.0); A = (side * 0.5 + core * 0.45) * (1.0 - af) * ends * fl; C = mix(mix(col, spc, prism * (1.0 - core) * 0.8), WH, core * 0.75 * (1.0 - af)); } }
    if (v_k > 871.5 && v_k < 872.5) { float sp = max(0.05, v_q.z), aa = abs(an), pg = v_q.x, k = clamp(pg, 0.0, 1.0);
      float ins = (1.0 - smoothstep(sp - 0.03, sp + 0.02, aa)) * (1.0 - smoothstep(0.92, 1.0, r)) * smoothstep(0.03, 0.1, r), edgeA = exp(-sq((aa - sp) * max(r, 0.15) / 0.03)) * (1.0 - smoothstep(0.9, 1.0, r)) * smoothstep(0.04, 0.14, r), far = exp(-sq((r - 0.93) / 0.04)) * step(aa, sp);
      vec3 UC = mix(U1, U2, 0.5 + 0.5 * sin(an * 3.0 + r * 4.0 - tt * 2.5));
      if (pg <= 1.0) { float front = exp(-sq((r - k * 0.95) / 0.05)), wash = ins * (0.2 + 0.22 * k) * (0.85 + 0.3 * fbm(u * 3.5 + v_q.y));
        A = wash + (edgeA * 0.7 + far * 0.6) * (0.6 + 0.4 * k) + front * ins * (0.35 + 0.35 * k); C = mix(mix(col, UC, 0.3), WH, clamp(front * 0.55 + edgeA * 0.2, 0.0, 1.0)); }
      else { float af = clamp(pg - 1.0, 0.0, 1.0), sw = clamp(af * 1.7, 0.0, 1.0), th = -sp + 2.0 * sp * sw, crest = exp(-sq((an - th) * max(r, 0.2) / 0.08)) * ins, trail = step(an, th) * ins * exp(-(th - an) * 3.0);
        A = (crest * 0.95 + trail * 0.5) * (1.0 - smoothstep(0.55, 1.0, af)) + ins * 0.25 * (1.0 - af); C = mix(mix(col, UC, 0.6), WH, crest * 0.7); } }
    if (v_k > 872.5 && v_k < 873.5) { float lf = clamp(v_q.x, 0.0, 1.0), sd = v_q.y, f = fbm(u * 2.6 + sd), pr = r + 0.16 * (f - 0.5), blot = 1.0 - smoothstep(0.8, 0.92, pr), spl = 0.0;
      for (int i = 0; i < 6; i++) { float fi = float(i), ra = fi * 1.047 + h1(vec2(fi, sd)) * 0.8, rd = 0.8 + 0.1 * h1(vec2(fi, sd + 5.0)); spl = max(spl, 1.0 - smoothstep(0.04, 0.07, length(u - vec2(cos(ra), sin(ra)) * rd))); }
      float sheen = exp(-sq((length(u - vec2(-0.25, -0.3)) - 0.22) / 0.1)) * blot, ring = exp(-sq((pr - 0.86) / 0.05)), swirl = 0.5 + 0.5 * sin(an * 3.0 - r * 6.0 + tt * 1.5);
      if (v_q.z < 0.5) { A = (blot * (0.4 + 0.08 * swirl) + spl * 0.5 + ring * 0.25) * lf; C = mix(col * (0.85 + 0.2 * f), WH, clamp(sheen * 0.45 + ring * 0.15, 0.0, 1.0)); }
      else { A = (blot * 0.26 + ring * 0.45 + spl * 0.22) * lf; C = mix(col, WH, ring * 0.35); }
      A *= 1.0 - smoothstep(0.92, 1.0, r); }
    if (v_k > 873.5 && v_k < 874.5) { float k = clamp(v_q.x, 0.0, 1.0), fe = 1.0 - smoothstep(0.86, 1.0, r), sty = v_q.z, sp = 0.0, ring = 0.0, fl = 0.0;
      if (sty < 0.5) { ring = exp(-sq((r - (0.12 + 0.75 * k)) / 0.07)) * (1.0 - k); fl = (1.0 - smoothstep(0.0, 0.5, r)) * sq(1.0 - k);
        for (int i = 0; i < 8; i++) { float fi = float(i), ra = fi * 0.785 + h1(vec2(fi, v_q.y)) * 0.6, rd = (0.25 + 0.65 * h1(vec2(fi, v_q.y + 4.0))) * smoothstep(0.0, 0.5, k), sz = 0.05 + 0.04 * h1(vec2(fi, v_q.y + 9.0)); sp = max(sp, 1.0 - smoothstep(sz, sz + 0.04, length(u - vec2(cos(ra), sin(ra)) * rd))); }
        A = (ring * 0.6 + fl * 0.45 + sp * 0.8 * (1.0 - smoothstep(0.6, 1.0, k))) * fe; C = mix(col, WH, fl * 0.4 + sp * 0.15); }
      if (sty > 0.5 && sty < 1.5) { ring = exp(-sq((r - (0.15 + 0.8 * k)) / 0.06)) * (1.0 - k); fl = (1.0 - smoothstep(0.0, 0.45, r)) * sq(1.0 - k);
        for (int i = 0; i < 9; i++) { float fi = float(i), ra = fi * 0.698 + h1(vec2(fi, v_q.y)) * 0.5, rd = (0.2 + 0.7 * h1(vec2(fi, v_q.y + 2.0))) * smoothstep(0.0, 0.45, k); vec2 q = u - vec2(cos(ra), sin(ra)) * rd; float c2 = cos(ra + fi), s2 = sin(ra + fi); vec2 qq = vec2(c2 * q.x + s2 * q.y, -s2 * q.x + c2 * q.y);
          sp = max(sp, (1.0 - smoothstep(0.7, 1.0, abs(qq.x) / 0.09 + abs(qq.y) / 0.035)) * (0.6 + 0.4 * step(0.5, fract(tt * 7.0 + fi * 0.37)))); }
        A = (ring * 0.55 + fl * 0.4 + sp * 0.85 * (1.0 - smoothstep(0.65, 1.0, k))) * fe; C = mix(col, WH, fl * 0.5 + sp * 0.55); }
      if (sty > 1.5 && sty < 2.5) { for (int i = 0; i < 6; i++) { float fi = float(i), x0 = (h1(vec2(fi, v_q.y)) - 0.5) * 1.1, y0 = 0.6 - k * 1.3 - h1(vec2(fi, v_q.y + 1.0)) * 0.4; vec2 q = (u - vec2(x0 + sin(k * 6.0 + fi) * 0.08, y0)) / vec2(0.14, 0.3); sp = max(sp, exp(-dot(q, q) * 1.6)); }
        fl = (1.0 - smoothstep(0.0, 0.6, r)) * sq(1.0 - k); A = (sp * 0.7 * (1.0 - k) + fl * 0.4) * fe; C = mix(mix(U1, U2, 0.5 + 0.5 * sin(u.y * 4.0 + tt * 2.0)), WH, fl * 0.3); }
      if (sty > 2.5 && sty < 3.5) { vec2 w = u * (1.0 / (0.35 + 0.65 * smoothstep(0.0, 0.7, k))); float rr = length(w), bil = smoothstep(0.35, 0.75, fbm(w * 2.2 + vec2(v_q.y, -tt * 0.6))) * (1.0 - smoothstep(0.55, 1.0, rr)); fl = (1.0 - smoothstep(0.0, 0.45, r)) * sq(1.0 - k) * step(k, 0.5);
        A = (bil * 0.55 * (1.0 - k * 0.8) + fl * 0.3) * fe; C = mix(col, WH, fl * 0.4 + bil * 0.12); }
      if (sty > 3.5) { ring = exp(-sq((r - (0.1 + 0.7 * k)) / 0.08)) * (1.0 - k); fl = (1.0 - smoothstep(0.0, 0.4, r)) * sq(1.0 - k); A = (ring * 0.6 + fl * 0.6) * fe; C = mix(col, WH, fl * 0.55); } }
    if (v_k > 874.5 && v_k < 875.5) { float xu = u.x * 0.5 + 0.5, s = clamp(v_q.x, 0.0, 1.0), x = xu * max(v_q.z, 1.0), core = exp(-sq(u.y / 0.12)), halo = exp(-sq(u.y / 0.5)), ends = smoothstep(0.0, 0.08, xu) * (1.0 - smoothstep(0.88, 1.0, xu));
      float bq = x * 0.45 - tt * 2.2 + v_q.y, bead = exp(-sq((fract(bq) - 0.5) / 0.13)) * exp(-sq(u.y / 0.3)); vec3 spc = clamp(abs(mod(floor(bq) * 0.17 * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
      A = (core * 0.3 + halo * 0.12 + bead * 0.85) * s * ends; C = mix(mix(vec3(0.72, 0.72, 0.78), spc, bead), WH, core * 0.25); }
    if (v_k > 875.5 && v_k < 876.5) { vec2 q = u - vec2(0.15, 0.0); float sh = abs(q.x) / 0.55 + abs(q.y) / 0.26, body = 1.0 - smoothstep(0.85, 1.0, sh), facet = step(0.0, q.y) * 0.22, edgeS = exp(-sq((sh - 0.9) / 0.08)) * step(0.0, -q.y), gl0 = exp(-sq(length(q - vec2(0.12, -0.06)) / 0.1));
      vec3 spc = clamp(abs(mod((q.x * 1.2 + 0.3 + v_q.y * 0.1) * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
      float wk = exp(-sq(u.y / (0.1 + 0.15 * (0.3 - u.x)))) * smoothstep(-1.0, -0.35, u.x) * (1.0 - smoothstep(-0.3, 0.0, u.x));
      C = mix(mix(col * (0.9 - facet), spc, edgeS * 0.8), WH, gl0 * 0.8 * body); A = body * 0.95 + wk * 0.35 * (1.0 - body); }
    if (v_k > 876.5 && v_k < 877.5) { float xu = u.x * 0.5 + 0.5, s = clamp(v_q.x, 0.0, 1.0), lump = fbm(vec2(u.x * 3.0 - tt * 2.6 + v_q.y, u.y * 2.0)), ridge = exp(-sq(u.y / ((0.25 + 0.3 * xu) * (0.7 + 0.4 * lump))));
      float gli = step(0.9, h1(floor(vec2(u.x * 14.0, u.y * 6.0)) + floor(tt * 8.0))) * ridge;
      A = (ridge * (0.26 + 0.3 * lump) + gli * 0.6) * s * smoothstep(0.0, 0.35, xu) * (1.0 - smoothstep(0.88, 1.0, xu)); C = mix(col, WH, clamp(gli * 0.8 + lump * 0.1, 0.0, 1.0)); }
    float a = clamp(A * v_c.a, 0.0, 0.92); gl_FragColor = vec4(C * a, a); return; }
  /*</CM-FX>*/
  /*<KM-FX kinds 920..925 (v482 KM: 20zy5-choir-brood-gl.js, the Choir's brood and its mini bosses). A standalone block (always returns), separate ifs inside. All laid over (they must read on the Silent Score's pale bone as on the Depths' near-black), every edge feathered, glow only (no hard outline, no numbers); v_c its colour (each land's own: deep on the pale bone, bright on the dark); v_q.y + 1000: calm (Fewer effects or reduced motion: nothing drifts or flickers; a tell still fills to its time).
     920 a bell mite's pulse (uv the unit disc, the true edge at r 0.88): v_q.x 0..1 the tell (a faint wash, the true edge as a soft band, the shell's hum as ripples running outward and quickening, a ring closing in), 1..2 the pulse (a bright shock ring running out to the edge, fading); v_q.y seed.
     921 a pipe eel's line (uv.x -1 its mouth .. 1 the far end, uv.y across, the true edge at |uv.y| 0.8): v_q.x 0..1 the tell (rails, a front filling it), 1..2 the volley fading; v_q.y seed + 100 x the lights lit (0..3: three beat marks across the line light one by one with its mouth lights); v_q.z its length in its widths.
     922 a note in flight (uv.x along its flight): v_q.z mode (0 an eel's coral note: a bright head, a bone-white core, two sound arcs ahead, a short wake; 1 a hush moth's note: a dusky head with a dark heart and a coral rim, slow; 2 a mini boss's note: gold and coral, a ring round it); v_q.y seed.
     923 a burst at age v_q.x (uv the unit disc): v_q.z 0 a bell mite's shell bursting (maroon chips and gold glints flung, a coral ring), 1 a pipe eel breaking (ivory splinters, a puff of coral breath), 2 a hush moth falling to dust (black scales drifting out and down, coral motes); v_q.y seed.
     924 a hush moth's tether (uv.x -1 the pad .. 1 the moth): a soft coral thread, scales of dust drifting along it into the moth; v_q.x strength, v_q.y seed, v_q.z its half length in half widths.
     925 the shade of a hushing moth's wings on its pad (uv the unit disc, the pad's rim at r 0.8): a dark feathered crescent under the spread wings (above the pad's centre in uv -y), coral dust motes circling the rim; v_q.x strength, v_q.y seed>*/
  if (v_k > 919.5 && v_k < 925.5) { float cm = step(999.5, v_q.y), qy = v_q.y - cm * 1000.0, tt = u_t * (1.0 - cm), an = atan(u.y, u.x), A = 0.0; vec3 C = col, WH = vec3(1.0, 0.97, 0.92), CO = vec3(0.98, 0.6, 0.53), GO = vec3(0.95, 0.8, 0.48), BO = vec3(0.95, 0.9, 0.78);
    if (v_k < 920.5) { float pg = v_q.x, k = clamp(pg, 0.0, 1.0), af = clamp(pg - 1.0, 0.0, 1.0), fade = 1.0 - smoothstep(0.9, 1.0, r), inr = 1.0 - smoothstep(0.82, 0.92, r);
      if (pg <= 1.0) { float band = exp(-sq((r - 0.88) / 0.05)), close = exp(-sq((r - max(0.04, 1.0 - k) * 0.88) / 0.045)) * step(0.04, 1.0 - k), wash = inr * (0.12 + 0.2 * k) * (0.85 + 0.3 * fbm(u * 3.0 + qy)),
          rq = fract(r * (2.2 + 2.8 * k) - tt * (0.8 + 2.2 * k) - cm * k * 1.5), rip = exp(-sq((rq - 0.5) / 0.1)) * inr * smoothstep(0.05, 0.25, r) * (0.1 + 0.22 * k);
        A = clamp(band * (0.4 + 0.3 * k) + close * (0.38 + 0.4 * k) + wash + rip, 0.0, 1.0); C = mix(mix(col, GO, band * 0.45), WH, close * 0.45 + rip * 0.3); }
      else { float rr = 0.2 + 0.7 * sqrt(af), sh = exp(-sq((r - rr) / (0.04 + 0.07 * af))), st = 0.0;
        for (int i = 0; i < 6; i++) { float fi = float(i), aa = fi * 1.047 + h1(vec2(fi, qy)) * 0.6, da = abs(mod(an - aa + 3.14159, 6.28318) - 3.14159); st = max(st, exp(-sq(da * max(r, 0.2) / 0.03)) * smoothstep(0.2, 0.5, r) * (1.0 - smoothstep(rr, rr + 0.12, r))); }
        A = (sh * 0.75 + st * 0.3 + exp(-r * r * (4.0 + 12.0 * af)) * 0.35) * (1.0 - af); C = mix(col, WH, sh * 0.5); }
      A *= fade; }
    if (v_k > 920.5 && v_k < 921.5) { float lit = floor(qy / 100.0), sd = qy - lit * 100.0, pg = v_q.x, asp = max(v_q.z, 1.0), xu = u.x * 0.5 + 0.5, x = xu * asp, ay = abs(u.y);
      float side = 1.0 - smoothstep(0.6, 1.0, ay), ends = smoothstep(0.0, 0.05, xu) * (1.0 - smoothstep(0.93, 1.0, xu)), rails = exp(-sq((ay - 0.8) / 0.09)), mk = 0.0, mkl = 0.0;
      for (int i = 0; i < 3; i++) { float fi = float(i), cx = (fi + 1.0) / 4.0, dd = (xu - cx) * asp, arc = exp(-sq((abs(dd + 0.25 * ay * ay) - 0.12) / 0.07)) * side, on = step(fi + 0.5, lit); mk = max(mk, arc); mkl = max(mkl, arc * on); }
      if (pg <= 1.0) { float k = clamp(pg, 0.0, 1.0), front = 1.0 - smoothstep(k - 0.05, k + 0.01, xu), hot = exp(-sq((xu - k) / 0.03)) * side, pul = 0.75 + 0.25 * sin(tt * 12.0) + cm * 0.15;
        A = (side * (0.14 + 0.16 * k) * (0.85 + 0.3 * fbm(vec2(x * 1.3 + sd, u.y * 2.0))) + rails * (0.4 + 0.3 * k) + side * front * 0.12 * k + hot * (0.25 + 0.35 * k) + mk * 0.18 + mkl * 0.6 * pul) * ends;
        C = mix(mix(col, GO, rails * 0.25), WH, clamp(hot * 0.45 + mkl * 0.6, 0.0, 1.0)); }
      else { float af = clamp(pg - 1.0, 0.0, 1.0), core = exp(-sq(u.y / 0.3)), fl = 0.85 + 0.15 * sin(tt * 30.0 + x * 3.0); A = (side * 0.35 + core * 0.4) * (1.0 - af) * ends * fl; C = mix(col, WH, core * 0.6 * (1.0 - af)); } }
    if (v_k > 921.5 && v_k < 922.5) { float md = v_q.z; vec2 q = u - vec2(0.3, 0.0); float hd = length(q * vec2(1.0, 1.25)), head = 1.0 - smoothstep(0.26, 0.36, hd), core = 1.0 - smoothstep(0.06, 0.16, hd), halo = exp(-sq(hd / 0.4));
      float wk = exp(-sq(u.y / (0.08 + 0.2 * (0.3 - u.x) * 0.6))) * smoothstep(-1.0, -0.3, u.x) * (1.0 - smoothstep(0.0, 0.3, u.x));
      float ar = 0.0; for (int i = 0; i < 2; i++) { float fi = float(i), ra = 0.48 + fi * 0.2 + fract(tt * 2.0) * 0.12; ar = max(ar, exp(-sq((length(q) - ra) / 0.025)) * (1.0 - smoothstep(0.35, 0.75, abs(atan(q.y, q.x)))) * step(0.0, q.x) * (0.8 - fi * 0.35)); }
      if (md < 0.5) { C = mix(mix(CO, col, 0.5), WH, core * 0.85 + ar * 0.3); A = head * 0.9 + halo * 0.25 + wk * 0.4 + ar * 0.5; }
      else if (md < 1.5) { float rim = exp(-sq((hd - 0.27) / 0.05)); C = mix(vec3(0.16, 0.07, 0.11), CO, rim * 0.85 + halo * 0.25); A = head * 0.85 + rim * 0.4 + halo * 0.2 + wk * 0.25; }
      else { float rg2 = exp(-sq((hd - 0.42) / 0.035)); C = mix(mix(GO, CO, 0.4), WH, core * 0.8 + rg2 * 0.3); A = head * 0.9 + halo * 0.3 + rg2 * 0.55 + wk * 0.35 + ar * 0.35; }
      A *= 1.0 - smoothstep(0.92, 1.0, r); }
    if (v_k > 922.5 && v_k < 923.5) { float k = clamp(v_q.x, 0.0, 1.0), fe = 1.0 - smoothstep(0.86, 1.0, r), sty = v_q.z, sp = 0.0, gli = 0.0, ring = exp(-sq((r - (0.12 + 0.75 * k)) / 0.07)) * (1.0 - k), fl = (1.0 - smoothstep(0.0, 0.5, r)) * sq(1.0 - k);
      if (sty < 0.5) { for (int i = 0; i < 9; i++) { float fi = float(i), ra = fi * 0.698 + h1(vec2(fi, qy)) * 0.5, rd = (0.2 + 0.7 * h1(vec2(fi, qy + 2.0))) * smoothstep(0.0, 0.5, k); vec2 qq = u - vec2(cos(ra), sin(ra)) * rd; float c2 = cos(ra + fi), s2 = sin(ra + fi); vec2 q2 = vec2(c2 * qq.x + s2 * qq.y, -s2 * qq.x + c2 * qq.y);
          float ch = 1.0 - smoothstep(0.7, 1.0, abs(q2.x) / 0.08 + abs(q2.y) / 0.05); if (i > 5) gli = max(gli, ch * (0.6 + 0.4 * step(0.5, fract(tt * 7.0 + fi * 0.37)))); else sp = max(sp, ch); }
        A = (ring * 0.55 + fl * 0.4 + (sp * 0.85 + gli * 0.9) * (1.0 - smoothstep(0.6, 1.0, k))) * fe; C = mix(mix(CO, vec3(0.36, 0.12, 0.24), sp * 0.85), GO, gli); C = mix(C, WH, fl * 0.35); }
      if (sty > 0.5 && sty < 1.5) { for (int i = 0; i < 7; i++) { float fi = float(i), ra = fi * 0.9 + h1(vec2(fi, qy)) * 0.6, rd = (0.2 + 0.7 * h1(vec2(fi, qy + 3.0))) * smoothstep(0.0, 0.45, k); vec2 qq = u - vec2(cos(ra), sin(ra)) * rd; float c2 = cos(ra), s2 = sin(ra); vec2 q2 = vec2(c2 * qq.x + s2 * qq.y, -s2 * qq.x + c2 * qq.y);
          sp = max(sp, 1.0 - smoothstep(0.7, 1.0, abs(q2.x) / 0.13 + abs(q2.y) / 0.025)); }
        float pf = smoothstep(0.3, 0.75, fbm(u * (2.0 / (0.4 + 0.6 * k)) + vec2(qy, -tt * 0.5))) * (1.0 - smoothstep(0.4 + 0.5 * k, 1.0, r));
        A = (ring * 0.45 + fl * 0.35 + sp * 0.85 * (1.0 - smoothstep(0.6, 1.0, k)) + pf * 0.4 * (1.0 - k)) * fe; C = mix(mix(CO, BO, sp), WH, fl * 0.35); }
      if (sty > 1.5) { for (int i = 0; i < 10; i++) { float fi = float(i), x0 = (h1(vec2(fi, qy)) - 0.5) * 1.3 * (0.4 + 0.6 * k), y0 = (h1(vec2(fi, qy + 1.0)) - 0.6) * 0.9 + k * 0.5, sz = 0.04 + 0.03 * h1(vec2(fi, qy + 5.0)); vec2 qq = (u - vec2(x0 + sin(k * 5.0 + fi) * 0.1, y0)) / vec2(sz * 1.6, sz);
          float s0 = exp(-dot(qq, qq) * 1.5); if (i > 6) gli = max(gli, s0); else sp = max(sp, s0); }
        A = (sp * 0.8 * (1.0 - k * 0.7) + gli * 0.8 * (1.0 - k) + fl * 0.3) * fe; C = mix(mix(vec3(0.1, 0.06, 0.09), CO, gli), WH, fl * 0.2); } }
    if (v_k > 923.5 && v_k < 924.5) { float xu = u.x * 0.5 + 0.5, s = clamp(v_q.x, 0.0, 1.0), x = xu * max(v_q.z, 1.0), core = exp(-sq(u.y / 0.1)), halo = exp(-sq(u.y / 0.45)), ends = smoothstep(0.0, 0.08, xu) * (1.0 - smoothstep(0.9, 1.0, xu));
      float bq = x * 0.5 - tt * 1.4 + qy, wob = sin(bq * 6.2832 * 0.5 + tt) * 0.25, sc = exp(-sq((fract(bq) - 0.5) / 0.1)) * exp(-sq((u.y - wob * 0.6) / 0.25)), sv = 0.65 + 0.35 * sin(floor(bq) * 2.3 + tt * 3.0);
      A = (core * 0.32 + halo * 0.12 + sc * 0.7 * sv) * s * ends; C = mix(mix(col, vec3(0.14, 0.07, 0.1), sc * 0.55), WH, core * 0.25); }
    if (v_k > 924.5) { float s = clamp(v_q.x, 0.0, 1.0), cr = exp(-sq((r - 0.82) / 0.12)) * smoothstep(-0.2, 0.6, -u.y / max(r, 0.01)), inn = (1.0 - smoothstep(0.55, 0.9, r)) * smoothstep(0.0, 0.7, -u.y) * 0.4, mo = 0.0;
      for (int i = 0; i < 6; i++) { float fi = float(i), aa = fi * 1.047 + tt * (0.6 + 0.1 * fi) + h1(vec2(fi, qy)) * 2.0; mo = max(mo, exp(-sq(length(u - vec2(cos(aa), sin(aa)) * 0.86) / 0.045))); }
      A = (cr * 0.55 + inn * 0.35) * s * (1.0 - smoothstep(0.95, 1.0, r)) + mo * 0.55 * s; C = mix(vec3(0.07, 0.03, 0.06), CO, clamp(mo * 1.2, 0.0, 1.0)); }
    float a = clamp(A * v_c.a, 0.0, 0.92); gl_FragColor = vec4(C * a, a); return; }
  /*</KM-FX>*/
  /*<XI-FX kinds 1045..1054 (v484 XI: 20zzl0-cath-passage.js (CATH_PASSAGE) and 20zzl1-rift-fiend-cath-1.js: the Passage rule's marks and Irix's). A standalone block (always returns), separate ifs inside. All laid over, every edge feathered, glow only in the rift's palette (gold a route, mint a correct return, coral a harm; no hard outline, no numbers); v_c its colour, v_c.a its strength. A mode + 10 (1047: + 100; 1048 / 1049: v_q.z 1): calm (Fewer effects or reduced motion: nothing runs or flickers; a tell still fills to its time).
     1045 a line (uv.x across, uv.y along -1..1): v_q.y its length in half widths, v_q.z mode: 0 a route (a soft core, dashes running to its end, brighter with v_q.x 0..1), 1 an inlaid link (a thin steady seam, a slow light travelling it: v_q.x its phase), 2 the beam itself (a white core in a wide halo, shivering).
     1046 a lane (uv.y along: the gate at -1; the true edges at |uv| 0.9): v_q.x 0..1 the tell (a wash, bright true edges, chevrons running out of the gate, a front closing along it), 1..2 the strike fading; v_q.y its length in widths; v_q.z mode: 0 harm, 1 its echo (dashed edges until it nears), 2 safe.
     1047 a sector of a disc (uv the unit disc, the true rim at r 0.95): v_q.x 0..1 the tell, 1..2 the strike fading, + 10 x mode (0 harm, 1 its dashed echo, 2 safe); v_q.y its axis (radians), v_q.z its half spread (1.5708: half the court).
     1048 a reticle (uv the unit disc): v_q.x mode (0 a miss: open brackets turning; 1 locked: closed rings, a pulse; 2 a target: a ring closing with v_q.y), v_q.y 0..1.
     1049 a gate's sill (uv.y -1 at the gate .. 1 out into the court): a fan of light; v_q.x 0 idle, 1 something comes OUT here (bars running out), 2 something goes IN here (bars running in).
     1050 light and shade on the floor: v_q.x 0 the corridor's light out of a mouth (uv.y -1 at the mouth: a widening wedge, window stripes across it; v_q.y a phase), 2 a soft shadow (uv the unit disc).
     1051 a footfall (uv the unit disc): v_q.x its age 0..1 (a flash, a six-sided print, cracks, a ring running out), v_q.y seed.
     1052 a pedestal's ring (uv the unit disc): v_q.x the channel 0..1 (an arc filling), v_q.y which way it turns the links (+1 / -1: comets chasing round), v_q.z 0 idle, 1 armed, 2 locked (a closed dashed ring).>*/
  if (v_k > 1044.5 && v_k < 1054.5) { float tt = u_t, A = 0.0; vec3 C = col, WH = vec3(1.0, 0.97, 0.9);
    if (v_k < 1045.5) { float md = mod(v_q.z, 10.0), cm = step(9.5, v_q.z), ax = abs(u.x), ln = (u.y * 0.5 + 0.5) * v_q.y, ends = smoothstep(0.0, 0.7, ln) * smoothstep(0.0, 0.7, v_q.y - ln);
      if (md < 0.5) { float fl = fract(ln * 0.2 - tt * 1.1 * (1.0 - cm)), dash = smoothstep(0.0, 0.12, fl) * (1.0 - smoothstep(0.5, 0.62, fl)), core = exp(-sq(ax / 0.2)), halo = exp(-sq(ax / 0.6));
        A = (core * (0.3 + 0.7 * dash) + halo * 0.16) * ends * (0.55 + 0.45 * clamp(v_q.x, 0.0, 1.0)); C = mix(col, WH, core * dash * 0.5); }
      if (md > 0.5 && md < 1.5) { float core = exp(-sq(ax / 0.22)), halo = exp(-sq(ax / 0.7)), run = exp(-sq((fract(ln * 0.03 - v_q.x) - 0.5) / 0.1)) * (1.0 - cm);
        A = (core * (0.55 + 0.45 * run) + halo * (0.1 + 0.2 * run)) * ends; C = mix(col, WH, core * run * 0.6); }
      if (md > 1.5) { float core = exp(-sq(ax / 0.14)), halo = exp(-sq(ax / 0.55)), sh = 0.8 + 0.2 * sin(ln * 2.0 - tt * 40.0 * (1.0 - cm));
        A = clamp(core * 1.2 * sh + halo * 0.5, 0.0, 1.0) * smoothstep(0.0, 0.3, ln) * smoothstep(0.0, 1.2, v_q.y - ln); C = mix(col, WH, core); } }
    if (v_k > 1045.5 && v_k < 1046.5) { float md = mod(v_q.z, 10.0), cm = step(9.5, v_q.z), ax = abs(u.x) / 0.9, ay = abs(u.y) / 0.9, pg = clamp(v_q.x, 0.0, 1.0), st = clamp(v_q.x - 1.0, 0.0, 1.0), ln = clamp(u.y / 0.9 * 0.5 + 0.5, 0.0, 1.0), lw = ln * v_q.y;
      float ins = (1.0 - smoothstep(0.97, 1.03, ax)) * (1.0 - smoothstep(0.985, 1.015, ay)), e = exp(-sq((ax - 0.97) / 0.03)) * (1.0 - smoothstep(0.985, 1.015, ay)) + exp(-sq((ay - 0.985) / 0.02)) * (1.0 - smoothstep(0.97, 1.03, ax)) * 0.6;
      float cv = fract(lw * 1.6 - abs(u.x) * 0.9 - tt * 0.9 * (1.0 - cm)), chev = smoothstep(0.0, 0.08, cv) * (1.0 - smoothstep(0.2, 0.3, cv)) * (1.0 - ax * 0.4);
      float front = exp(-sq((ln - pg) / 0.035)) * step(pg, 0.998) * step(0.002, pg), fill = 0.07 + 0.13 * pg + 0.06 * fbm(vec2(u.x * 2.0, lw * 1.5));
      if (md > 0.5 && md < 1.5) { float dash = step(0.5, fract(lw * 1.2 + abs(u.x))); A = ins * (fill * 0.55 + chev * 0.1) + e * (0.3 + 0.5 * pg) * mix(dash, 1.0, pg * pg) + front * ins * 0.5; }
      if (md < 0.5 || md > 1.5) A = ins * (fill + chev * 0.22 * (0.5 + 0.5 * pg)) + e * (0.45 + 0.5 * pg) + front * ins * 0.6;
      C = mix(col, WH, clamp(e * 0.35 + front * 0.5, 0.0, 1.0));
      if (st > 0.0) { A = ins * (1.0 - st) * 0.75 * (0.7 + 0.5 * fbm(vec2(u.x * 3.0, lw * 2.0 - tt))) + e * (1.0 - st); C = mix(col, WH, 0.6 * (1.0 - st)); } }
    if (v_k > 1046.5 && v_k < 1047.5) { float q0 = v_q.x, cm = step(99.5, q0); q0 = mod(q0, 100.0); float md = floor(q0 / 10.0 + 0.001), pq = q0 - md * 10.0, pg = clamp(pq, 0.0, 1.0), st = clamp(pq - 1.0, 0.0, 1.0), s = r / 0.95, an = atan(u.y, u.x), da = abs(mod(an - v_q.y + 3.14159, 6.28318) - 3.14159), dedge = (v_q.z - da) * r;
      float rim = 1.0 - smoothstep(0.99, 1.01, s), ins = smoothstep(-0.006, 0.006, dedge) * rim, e = exp(-sq(dedge / 0.014)) * rim + exp(-sq((s - 0.985) / 0.012)) * smoothstep(-0.006, 0.006, dedge);
      float rip = 0.5 + 0.5 * sin(s * 26.0 - tt * 2.4 * (1.0 - cm)), fill = 0.06 + 0.12 * pg + 0.05 * fbm(u * 5.0) + 0.04 * rip * pg, close = exp(-sq((s - (1.0 - pg)) / 0.03)) * step(pg, 0.998) * step(0.002, pg);
      if (md > 0.5 && md < 1.5) { float dash = step(0.5, fract(an * 14.0 + s * 3.0)); A = ins * fill * 0.6 + e * (0.3 + 0.55 * pg) * mix(dash, 1.0, pg * pg) + close * ins * 0.55; }
      if (md < 0.5 || md > 1.5) A = ins * fill + e * (0.5 + 0.45 * pg) + close * ins * 0.6;
      C = mix(col, WH, clamp(e * 0.3 + close * 0.5, 0.0, 1.0));
      if (st > 0.0) { A = ins * (1.0 - st) * 0.7 * (0.7 + 0.5 * fbm(u * 6.0 + tt)) + e * (1.0 - st) * 0.9; C = mix(col, WH, 0.55 * (1.0 - st)); } }
    if (v_k > 1047.5 && v_k < 1048.5) { float md = v_q.x, k = clamp(v_q.y, 0.0, 1.0), an = atan(u.y, u.x), rot = md > 0.5 && md < 1.5 ? 0.0 : tt * 0.9 * (1.0 - v_q.z);
      float r1 = exp(-sq((r - 0.72) / 0.045)), r2 = exp(-sq((r - 0.4) / 0.035)), sg = smoothstep(0.25, 0.35, abs(fract((an + rot) / 1.5708) - 0.5)), tick = exp(-sq((fract((an - rot * 0.5) / 1.5708 + 0.5) - 0.5) / 0.035)) * smoothstep(0.5, 0.62, r) * (1.0 - smoothstep(0.92, 1.0, r)), dot0 = exp(-sq(r / 0.1));
      if (md < 0.5) A = r1 * sg * 0.9 + r2 * (1.0 - sg) * 0.6 + tick * 0.8 + dot0 * 0.7;
      if (md > 0.5 && md < 1.5) A = r1 + r2 * 0.8 + tick + dot0 + exp(-sq(r / 0.5)) * 0.25 * (0.7 + 0.3 * sin(tt * 6.0 * (1.0 - v_q.z)));
      if (md > 1.5) A = exp(-sq((r - mix(0.95, 0.5, k)) / 0.04)) * 0.9 + tick * 0.5 + r2 * 0.3 * sg;
      C = mix(col, WH, clamp(dot0 * 0.6 + tick * 0.3, 0.0, 1.0)); }
    if (v_k > 1048.5 && v_k < 1049.5) { float ln = u.y * 0.5 + 0.5, wd = mix(0.62, 1.0, ln), ax = abs(u.x) / wd, fan = (1.0 - smoothstep(0.75, 1.0, ax)) * (1.0 - smoothstep(0.1, 1.0, ln)) * smoothstep(0.0, 0.06, ln), dir = v_q.x > 1.5 ? -1.0 : 1.0;
      float bars = v_q.x > 0.5 ? smoothstep(0.0, 0.3, abs(fract(ln * 3.0 - dir * tt * 0.8 * (1.0 - v_q.z) + ax * 0.3) - 0.5) * 2.0 - 0.3) : 0.0, thr = exp(-sq((ln - 0.07) / 0.03)) * (1.0 - smoothstep(0.85, 1.0, ax));
      A = fan * (0.22 + 0.3 * bars) + thr * 0.8; C = mix(col, WH, thr * 0.5); }
    if (v_k > 1049.5 && v_k < 1050.5) { if (v_q.x > 1.5) { A = 1.0 - smoothstep(0.2, 1.0, r); A *= A; }
      if (v_q.x < 1.5) { float ln = u.y * 0.5 + 0.5, wd = mix(0.42, 1.0, ln), ax = abs(u.x) / wd, cone = (1.0 - smoothstep(0.55, 1.0, ax)) * smoothstep(0.0, 0.08, ln) * (1.0 - smoothstep(0.25, 1.0, ln));
        float stripes = 0.65 + 0.35 * smoothstep(0.35, 0.5, abs(fract(u.x / wd * 2.5 + 0.5) - 0.5) * 2.0), shim = 0.85 + 0.15 * sin(ln * 22.0 - v_q.y * 6.0);
        A = cone * stripes * shim * 0.75; C = mix(col, WH, cone * (1.0 - ln) * 0.5); } }
    if (v_k > 1050.5 && v_k < 1051.5) { float ag = clamp(v_q.x, 0.0, 1.0), an = atan(u.y, u.x), rr = mix(0.2, 0.92, sqrt(ag)), ring = exp(-sq((r - rr) / 0.05)) * (1.0 - ag), fl = exp(-sq(r / 0.3)) * (1.0 - smoothstep(0.0, 0.3, ag));
      float cr = exp(-sq((fract(an / 6.28318 * 9.0 + fbm(vec2(an * 2.0, v_q.y)) * 0.7) - 0.5) / 0.07)) * smoothstep(0.08, 0.2, r) * (1.0 - smoothstep(rr * 0.6, rr, r)) * (1.0 - ag);
      float hx = max(abs(u.x), abs(u.x) * 0.5 + abs(u.y) * 0.866), pad = exp(-sq((hx - 0.34) / 0.03)) * (1.0 - ag * ag);
      A = ring * 0.8 + fl * 0.7 + cr * 0.55 + pad * 0.6; C = mix(col, WH, clamp(fl + ring * 0.3, 0.0, 1.0)); }
    if (v_k > 1051.5) { float md = mod(v_q.z, 10.0), cm = step(9.5, v_q.z), an = atan(u.y, u.x), th = fract(atan(u.x, -u.y) / 6.28318 + 1.0), ringB = exp(-sq((r - 0.6) / 0.03)), ch = clamp(v_q.x, 0.0, 1.0), on = step(0.5, md) * (1.0 - step(1.5, md));
      float aa = fract(an * v_q.y / 2.0944 - tt * 0.35 * on * (1.0 - cm)), wv = 0.012 + 0.07 * aa, comet = exp(-sq((r - 0.86) / wv)) * smoothstep(0.05, 0.25, aa) * (1.0 - smoothstep(0.93, 0.97, aa));
      float prog = exp(-sq((r - 0.6) / 0.06)) * step(th, ch) * step(0.001, ch);
      if (md > 1.5) A = ringB * 0.4 + exp(-sq((r - 0.86) / 0.035)) * 0.2 * step(0.5, fract(an * 3.0));
      if (md < 1.5) A = ringB * (0.25 + 0.35 * on) + comet * (0.3 + 0.6 * on) + prog;
      C = mix(col, mix(WH, vec3(0.61, 0.94, 0.87), step(0.2, prog)), clamp(prog + comet * 0.3, 0.0, 1.0)); }
    float a = clamp(A * v_c.a, 0.0, 0.95); gl_FragColor = vec4(C * a, a); return; }
  /*</XI-FX>*/
  if (v_k > 70.5 && v_k < 72.5) { // (v391 U4, Dead Scream) its 2D pictures drawn exactly, soft, on the GPU: 71 laid over (solid), 72 light. v_q.x
    // the picture: 1..6 and 11 the sprites' own gradients (u4g), 7 a soft stroke in v_c (uv.x along, its ends fading; uv.y across,
    // gaussian), 12 the game's round glow sprite in v_c (glowSprite), 13 its beam sprite in v_c (beamSprite: uv.x -1 the root .. 1 the tip)
    float p = v_q.x; vec4 g;
    if (p > 12.5) { float uu = u.x * 0.5 + 0.5, e = clamp((uu - 0.7) / 0.3, 0.0, 1.0), s = 1.0 - e * e * (3.0 - 2.0 * e), v = u.y / (1.0 - 0.3 * e), st = min(1.0, uu / 0.07); g = vec4(col, max(0.0, (exp(-v * v * 4.2) - 0.015) / 0.985) * st * st * (3.0 - 2.0 * st) * s * sqrt(s) * step(0.0, uu)); }
    else if (p > 11.5) { g = vec4(col, 1.0); g = u4s(g, r, 0.0, 0.22, vec4(col, 0.62)); g = u4s(g, r, 0.22, 0.55, vec4(col, 0.18)); g = u4s(g, r, 0.55, 1.0, vec4(col, 0.0)); }
    else if (p > 6.5 && p < 7.5) g = vec4(col, exp(-u.y * u.y * 5.0) * (1.0 - smoothstep(0.6, 1.0, abs(u.x))));
    else g = u4g(p, r);
    float a = g.a * v_c.a;
    if (v_k < 71.5) gl_FragColor = vec4(g.rgb * a, a);
    else { vec3 L = min(g.rgb * a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); } }
  else if (v_k > 79.5 && v_k < 80.5) { // (v415 EB) a rock (solid): a rough convex rock cast per pixel (ebCast), turned by v_q.x about its seed's axis; v_q.y its seed (whole)
    // + 0.9 x its entry heat (its leading side glowing as it falls); v_q.z its mode + 0.9 x heat. Mode 0 Cataclysm's boulder: dark vesicular basalt in bevelled
    // facets, ember veins recessed in grooves, hotter with the heat; mode 1 Rock Steady's stone: a chipped slab of warm grey stone, fresh pale chips along its
    // edges, moss on its upper side, gold flecks, a gold seam right round it brightening with the heat
    float md = floor(v_q.z), ht = fract(v_q.z) / 0.9, sd = floor(v_q.y), en = fract(v_q.y) / 0.9; vec3 P, N; vec4 Hc = ebCast(u * 1.12, md, v_q.x, sd, P, N); float a = 0.0; vec3 c = vec3(0.0);
    if (Hc.x > 0.5) {
      vec3 Ld = normalize(vec3(-0.5, -0.62, 0.6)), Hv = normalize(Ld + vec3(0.0, 0.0, 1.0)); float bev = 1.0 - smoothstep(0.0, 0.05, Hc.z);
      vec3 bp = P * (md < 0.5 ? 5.5 : 7.0) + sd; N = normalize(N + (vec3(n3(bp), n3(bp + 17.1), n3(bp + 31.7)) - 0.5) * (md < 0.5 ? 0.55 : 0.4) * (1.0 - 0.6 * bev));
      float g1 = fbm3(P * 2.6 + sd), g2 = n3(P * 13.0 + 2.0), g3 = n3(P * 29.0 + sd), dif = max(dot(N, Ld), 0.0), wr = clamp(dot(N, Ld) * 0.5 + 0.5, 0.0, 1.0), sp = pow(max(dot(N, Hv), 0.0), 36.0), fr = pow(1.0 - max(N.z, 0.0), 2.5), dn = max(N.y, 0.0);
      if (md < 0.5) {
        vec3 V = ebVein(P, sd, Hc.z, Hc.w), alb = mix(vec3(0.085, 0.075, 0.075), vec3(0.32, 0.28, 0.25), g1) * (0.8 + 0.4 * g2) * (1.0 - 0.55 * smoothstep(0.74, 0.86, g3));
        float cel = 0.3 * smoothstep(0.04, 0.18, dif) + 0.35 * smoothstep(0.34, 0.48, dif) + 0.35 * smoothstep(0.66, 0.78, dif);   /* (soft cel bands, as the game's art) */
        c = alb * (0.16 + 0.75 * cel + 0.6 * dif + 0.15 * wr) + vec3(0.95, 0.88, 0.8) * sp * (0.3 + 0.4 * g2) + vec3(0.42, 0.5, 0.7) * fr * max(-N.y, 0.0) * 0.3 + vec3(0.85, 0.35, 0.06) * dn * fr * (0.4 + 0.6 * ht);
        c = mix(c, vec3(0.97, 0.86, 0.68), bev * (0.15 + dif) * 0.3) * (1.0 - 0.7 * V.z * (1.0 - V.x));   /* (lit bevels; grooves round the veins) */
        float pu = 0.8 + 0.2 * sin(u_t * 3.0 + n3(P * 3.0) * 9.0); c += vec3(0.8, 0.22, 0.03) * V.y * (0.08 + 0.25 * ht); c = mix(c, ramp(0.5 + 0.38 * pu + 0.3 * ht), V.x);
        c += ramp(0.45 + 0.3 * en) * en * smoothstep(0.2, 0.95, N.y + 0.2) * fr * 0.8; }   /* (its entry: the leading side hot) */
      else {
        vec3 alb = mix(vec3(0.16, 0.14, 0.12), vec3(0.4, 0.36, 0.3), g1) * (0.78 + 0.42 * g2); alb = mix(alb, vec3(0.6, 0.55, 0.47), bev * 0.35);   /* (fresh pale chips at the edges) */
        float ms = smoothstep(0.1, 0.3, (fbm3(P * 3.3 + 7.0) - 0.5) * 1.4 - N.y * 0.6 - 0.35) * (1.0 - bev);   /* (moss in patches on its upper side) */
        alb = mix(alb, mix(vec3(0.1, 0.17, 0.04), vec3(0.32, 0.44, 0.1), n3(P * 22.0) * 0.7 + g2 * 0.3), ms);
        float fk = 1.0 - abs(fbm3(P * 3.4 + sd) * 2.0 - 1.0); alb *= 1.0 - 0.6 * smoothstep(0.93, 0.985, fk) * (1.0 - ms);   /* (fractures) */
        vec3 gq = floor(P * 9.0), gh = ebH(gq + sd), gf = P * 9.0 - gq - 0.5 - (gh - 0.5) * 0.5; float fl = step(0.86, gh.x) * (1.0 - smoothstep(0.08, 0.18, length(gf))) * (1.0 - ms);
        float sg = dot(P, normalize(vec3(1.0, 0.35 * sin(sd), 0.3))) - 0.12 * sin(sd * 2.1), seam = 1.0 - smoothstep(0.022, 0.05, abs(sg + (n3(P * 6.0) - 0.5) * 0.06));
        c = alb * (0.25 + 1.2 * dif + 0.2 * wr) + vec3(0.9, 0.86, 0.78) * sp * 0.18 * (1.0 - ms) + vec3(0.85, 0.55, 0.2) * dn * fr * 0.3 + vec3(0.5, 0.55, 0.65) * fr * max(-N.y, 0.0) * 0.18;
        c = mix(c, vec3(0.95, 0.68, 0.2) * (0.45 + 0.8 * dif) + vec3(1.0, 0.95, 0.78) * pow(max(dot(N, Hv), 0.0), 12.0) * 0.8, fl); c = mix(c, mix(vec3(0.75, 0.48, 0.1), vec3(1.0, 0.86, 0.5), 0.3 + 0.7 * ht), seam); }
      c *= 0.35 + 0.65 * smoothstep(0.0, 0.1, Hc.y); a = smoothstep(0.0, 0.03, Hc.y) * v_c.a * pk; }
    gl_FragColor = vec4(min(c, vec3(1.0)) * a, a); }
  else if (v_k > 81.5 && v_k < 82.5) { // (v415 EB) a crater punched in the floor (solid; uv a unit disc squashed by its quad): a scorched bowl (ebCh) under a broken raised
    // rim, rubble and dark ejecta rays round it, lit from the upper left, molten in its heart with the heat v_q.x; v_q.y seed
    float sd = v_q.y, an = atan(u.y, u.x), e = 0.012, h0 = ebCh(u, sd), hx = ebCh(u + vec2(e, 0.0), sd), hy = ebCh(u + vec2(0.0, e), sd);
    vec3 n = normalize(vec3((h0 - hx) / e * 0.55, (h0 - hy) / e * 0.55, 1.0)), Ld = normalize(vec3(-0.45, -0.55, 0.7)); float dif = max(dot(n, Ld), 0.0), g = fbm(u * 9.0 + sd);
    vec3 c = mix(vec3(0.07, 0.055, 0.045), vec3(0.32, 0.25, 0.19), g) * (0.25 + 1.15 * dif) * (0.5 + 0.5 * smoothstep(-0.32, 0.0, h0));
    float ray = smoothstep(0.55, 0.85, n2(vec2(an * 4.5, sd))) * smoothstep(0.42, 0.55, r) * (1.0 - smoothstep(0.6, 1.0, r)); c *= 1.0 - 0.45 * ray;
    float mol = v_q.x * (1.0 - smoothstep(0.0, 0.3, r)) * (0.6 + 0.6 * fbm(u * 5.0 - u_t * 0.3 + sd)); c = mix(c, ramp(0.35 + 0.55 * mol), smoothstep(0.1, 0.5, mol));
    float a = (1.0 - smoothstep(0.62, 0.98, r + 0.14 * (g - 0.5))) * v_c.a; gl_FragColor = vec4(min(c, vec3(1.0)) * a, a); }
  else if (v_k > 83.5 && v_k < 84.5) { // (v415 EB) dust and sand (solid; v_c its colour, v_q.y seed, v_q.z mode + 0.9 x the ember light under it): 0 a billowing plume (v_q.x
    // its age 0..1: it thins and opens), 1 a ring of dust rolling out (uv a unit disc squashed by its quad, its crest at radius v_q.x), 2 a lip of sand piled round a
    // foot (the front half of a ring, grains lit on top), 3 a ring of grains sliding inward (radius v_q.x)
    float md = floor(v_q.z), wm = fract(v_q.z) / 0.9, sd = v_q.y, an = atan(u.y, u.x), a = 0.0; vec3 c = col;
    if (md < 0.5) { vec2 w = u + 0.3 * vec2(fbm(u * 1.5 + vec2(sd, u_t * 0.25)) - 0.5, fbm(u * 1.5 + vec2(sd + 4.1, -u_t * 0.3)) - 0.5); float rr = length(w), f = fbm(w * 2.4 + vec2(sd * 3.1, sd - u_t * 0.3)), g = fbm(w * 5.5 + vec2(-u_t * 0.4, sd * 2.0));
      float d = clamp((1.0 - rr * rr) * (0.3 + 1.4 * f * f) - 0.1 - 0.25 * v_q.x, 0.0, 1.0) * (0.8 + 0.4 * g), lit = smoothstep(-0.7, 0.7, -w.y * 0.9 - w.x * 0.4 + (f - 0.5) * 1.3);
      c = col * (0.5 + 0.75 * lit) * (0.8 + 0.35 * g) + vec3(0.9, 0.42, 0.08) * wm * smoothstep(-0.2, 0.9, w.y) * (0.5 + 0.5 * f); a = smoothstep(0.0, 0.45, d) * 0.92 * (1.0 - smoothstep(0.85, 1.0, r)); }
    else if (md < 1.5) { float R0 = v_q.x * (1.0 + 0.06 * (fbm(vec2(an * 2.5, sd)) - 0.5)), f = fbm(vec2(an * 5.0 + sd, r * 5.0 - u_t * 0.8)), g = fbm(vec2(an * 11.0 - sd, r * 9.0 + u_t)), x = (r - R0) / (0.12 + 0.1 * f);
      float d = exp(-x * x * (x > 0.0 ? 2.2 : 0.9)) * (0.45 + 0.9 * f) * (0.75 + 0.4 * g) - 0.18, lit = smoothstep(-0.6, 0.8, -u.y * 0.6 + x * 0.35 + (g - 0.5));
      c = col * (0.55 + 0.7 * lit) + vec3(0.9, 0.42, 0.08) * wm * (1.0 - smoothstep(-0.5, 0.5, x)) * 0.6; a = smoothstep(0.0, 0.4, d) * 0.9 * (1.0 - smoothstep(0.88, 1.0, r)); }
    else if (md < 2.5) { float x = (r - 0.76) / 0.2, d = (1.0 - x * x) * smoothstep(-0.05, 0.25, u.y) * (0.7 + 0.5 * n2(u * 30.0 + sd)), gr = n2(u * vec2(60.0, 90.0) + sd);
      c = mix(vec3(0.16, 0.11, 0.06), vec3(0.6, 0.44, 0.2), clamp(0.3 - 0.4 * x, 0.0, 1.0) * 0.6 + gr * 0.4) + vec3(1.0, 0.85, 0.5) * step(0.93, gr) * 0.6; a = smoothstep(0.0, 0.3, d); }
    else { float x = (r - v_q.x) / 0.09, gr = n2(vec2(an * 70.0, r * 40.0) + sd), d = exp(-x * x) * (0.4 + 0.8 * gr) - 0.15;
      c = mix(vec3(0.12, 0.08, 0.04), vec3(0.55, 0.4, 0.18), clamp(0.4 - 0.4 * x, 0.0, 1.0) * 0.5 + gr * 0.5) + vec3(1.0, 0.85, 0.5) * step(0.94, gr) * 0.5; a = smoothstep(0.0, 0.35, d) * (1.0 - smoothstep(0.9, 1.0, r)); }
    a *= v_c.a * pk; gl_FragColor = vec4(min(c, vec3(1.0)) * a, a); }
  else if (v_k > 84.5 && v_k < 85.5) { // (v415 EB) a shard, chip or crystal (solid): v_q.x the light's turn (the quad's own rotation, so the light stays at the upper left),
    // v_q.y seed, v_q.z material + 0.9 x its glow: 0 a basalt chip (an irregular faceted lump, ember-lit edges by the glow), 1 a shard of obsidian (a kite of black
    // volcanic glass, mirror facets, a sharp specular), 2 a gold crystal shard, 3 a chip of mossy stone, 4 an amber crystal standing on the floor (a hexagonal
    // prism with a point, lit from inside by the glow; v_q.x how far it has risen out of the floor: its foot at uv.y 0.85), 5 a plate of hardened sand
    float md = floor(v_q.z + 0.001), gw = fract(v_q.z) / 0.9, sd = v_q.y, la = md > 3.5 && md < 4.5 ? 0.0 : v_q.x, ca = cos(la), sa = sin(la), a = 0.0;
    vec3 Ld = normalize(vec3(-0.5 * ca - 0.62 * sa, 0.5 * sa - 0.62 * ca, 0.6)), Hv = normalize(Ld + vec3(0.0, 0.0, 1.0)), c = vec3(0.0), n = vec3(0.0, 0.0, 1.0);
    if (md < 0.5 || (md > 2.5 && md < 3.5) || md > 4.5) { // an irregular faceted lump (7 sides, raised in the middle); a plate: flat on top, its dark side below
      vec2 w = md > 4.5 ? (u + vec2(0.0, 0.14)) / 0.9 : u; float i0 = floor(atan(w.y, w.x) / 6.2831853 * 7.0), e = ebPoly(w, sd);   /* (straight edges between seven corners) */
      float mid = (i0 + 0.5) / 7.0 * 6.2831853, tp = smoothstep(0.38, 0.5, e); n = normalize(mix(vec3(cos(mid) * 0.95, sin(mid) * 0.95, 0.66 + 0.25 * h1(vec2(i0, sd + 4.0))), vec3((h1(vec2(sd, 1.0)) - 0.5) * 0.5, (h1(vec2(sd, 2.0)) - 0.5) * 0.5, 1.0), md > 4.5 ? 0.85 : tp));
      float dif = max(dot(n, Ld), 0.0), sp = pow(max(dot(n, Hv), 0.0), 30.0), g = n2(u * 7.0 + sd), g2 = n2(u * 19.0 + sd);
      if (md < 0.5) { c = mix(vec3(0.05, 0.045, 0.05), vec3(0.22, 0.2, 0.19), g) * (0.25 + 1.25 * dif) + vec3(0.9, 0.85, 0.8) * sp * 0.3; c += ramp(0.45 + 0.4 * gw) * gw * (1.0 - smoothstep(0.02, 0.16, e)) * 0.8; }
      else if (md < 3.5) { c = mix(vec3(0.2, 0.17, 0.14), vec3(0.46, 0.41, 0.34), g) * (0.25 + 1.2 * dif) + vec3(0.9, 0.86, 0.78) * sp * 0.15; float ms = smoothstep(0.0, 0.3, -w.y + (g2 - 0.5) * 0.8 - 0.1); c = mix(c, mix(vec3(0.1, 0.17, 0.04), vec3(0.3, 0.42, 0.1), g2) * (0.4 + 0.9 * dif), ms); }
      else { float side = 1.0 - smoothstep(0.0, 0.05, e); float e2 = ebPoly(u / 0.9, sd);
        float gm = n2(u * 40.0 + sd); c = mix(vec3(0.14, 0.1, 0.055), vec3(0.5, 0.37, 0.17), g * 0.6 + gm * 0.4) * (0.45 + 0.8 * dif) + vec3(1.0, 0.88, 0.55) * step(0.94, gm) * 0.5; c = mix(c, vec3(0.75, 0.6, 0.38), (1.0 - smoothstep(0.0, 0.06, e)) * 0.4);
        if (e < 0.0) { c = mix(vec3(0.07, 0.05, 0.035), vec3(0.16, 0.11, 0.07), g) + vec3(1.0, 0.6, 0.15) * gw * 0.5 * smoothstep(-0.1, 0.0, e2); e = e2; } }
      a = smoothstep(0.0, 0.07, e); c *= 0.55 + 0.45 * smoothstep(0.0, 0.12, e); }
    else if (md < 2.5) { // a kite: obsidian or gold crystal
      float sk = 0.3 + 0.2 * h1(vec2(sd, 1.3)), m = -0.2 + 0.15 * h1(vec2(sd, 7.1)), x = u.x, y = u.y, pr = y < m ? (y + 0.98) / (m + 0.98) : (0.72 - y) / (0.72 - m), e = 1.0 - abs(x) / max(sk * pr, 0.001);
      a = smoothstep(0.0, 0.1, e) * step(-0.98, y) * step(y, 0.72); float sx = x < 0.0 ? -1.0 : 1.0; n = normalize(vec3(sx * 0.62, y < m ? -0.45 : 0.42, 0.66));
      float dif = max(dot(n, Ld), 0.0), sp = pow(max(dot(n, Hv), 0.0), 80.0), rid = exp(-sq(x / 0.03)) * 0.6 + exp(-sq((y - m) / 0.035)) * 0.4, fres = pow(1.0 - n.z, 2.0); vec3 R = reflect(vec3(0.0, 0.0, -1.0), n);
      if (md < 1.5) c = vec3(0.02, 0.018, 0.026) + vec3(0.07, 0.065, 0.09) * dif + mix(vec3(0.5, 0.26, 0.07), vec3(0.32, 0.33, 0.42), smoothstep(-0.2, 0.2, -R.y)) * (0.12 + 0.6 * fres) + vec3(1.0, 0.97, 0.94) * sp * 1.6 + vec3(0.75, 0.7, 0.9) * rid * 0.12 + vec3(1.0, 0.7, 0.25) * gw * (1.0 - smoothstep(0.0, 0.3, e)) * 0.6;
      else c = mix(vec3(0.5, 0.28, 0.05), vec3(1.0, 0.8, 0.38), 0.25 + 0.75 * dif) + vec3(1.0, 0.97, 0.88) * (sp * 1.4 + rid * 0.35) + vec3(1.0, 0.75, 0.3) * gw * 0.35; }
    else { // an amber crystal standing on the floor: a hexagonal prism (three faces seen) with a point; brighter inside with the glow
      float y = u.y + (1.0 - clamp(v_q.x, 0.0, 1.0)) * 1.85, x = u.x, tip = -0.3, hw = y < tip ? 0.62 * clamp((y + 0.95) / (tip + 0.95), 0.0, 1.0) : 0.62 * (1.0 + 0.1 * (y - tip)), f = (x - 0.12 * (y < tip ? (tip - y) : 0.0) * sign(h1(vec2(sd, 9.0)) - 0.5)) / max(hw, 0.001), e = 1.0 - abs(f);
      a = smoothstep(0.0, 0.12, e) * step(-0.95, y) * (1.0 - smoothstep(0.8, 0.86, u.y)); float fc = f < -0.34 ? -1.0 : f > 0.34 ? 1.0 : 0.0; n = normalize(vec3(fc * 0.75, y < tip ? -0.55 : -0.05, 0.62));
      float dif = max(dot(n, Ld), 0.0), th = 1.0 - abs(f) * 0.8, eg = exp(-sq((abs(f) - 0.34) / 0.045)) + (y < tip ? exp(-sq((y - tip) / 0.03)) * 0.0 : exp(-sq((y - tip) / 0.03))) * 0.7;
      float stk = smoothstep(0.55, 0.85, n2(vec2(x * 9.0 + sd, y * 1.6))) * (1.0 - abs(fc) * 0.5);   /* (streaks inside, along its axis) */
      c = mix(vec3(0.3, 0.12, 0.02), vec3(1.0, 0.72, 0.28), 0.08 + 0.8 * dif) * (0.7 + 0.3 * th) + vec3(0.35, 0.18, 0.03) * stk + ramp(0.55 + 0.4 * gw) * th * gw * 0.45 + vec3(1.0, 0.92, 0.7) * eg * (0.25 + 0.5 * dif) + vec3(1.0, 0.95, 0.85) * pow(max(dot(n, Hv), 0.0), 50.0); }
    a *= v_c.a * pk; gl_FragColor = vec4(min(c, vec3(1.0)) * a, a); }
  else if (v_k > 85.5 && v_k < 86.5) { // (v415 EB, Obsidian Drill) a drill (solid; uv.x across: 1.15 of its flights' radius; uv.y -1 at 3.8 above its foot's screen point .. 1 at 0.75
    // below it, in its own units, through the game's view: screen y = y 0.55 - z 0.835): ebDr ray-marched through the view, glossy black volcanic glass in sharp
    // conchoidal facets reflecting a warm floor and a pale sky, gold crystal along its flights' rims and in their joints, brighter with the glow; v_q.x its turn,
    // v_q.y how deep it is still sunk (its own units), v_q.z its px per unit (whole) + 0.9 x its glow. The floor hides what is below it. Lit from the upper left:
    // a lit grey-violet flank with a soft sheen band and a rainbow sheen in its glints, dark core shadow, a rim light on the shadow edge, occlusion in the grooves
    float X = u.x * 1.15, Y = mix(-3.8, 0.75, u.y * 0.5 + 0.5), rot = v_q.x, dz = v_q.y, gw = fract(v_q.z) / 0.9, SE = 0.55, CE = 0.835, q = 1.0404 - X * X, a = 0.0; vec3 c = vec3(0.0);
    vec3 p0 = vec3(X, Y * SE, -Y * CE), Vv = vec3(0.0, CE, SE);
    if (q > 0.0) { q = sqrt(q); float lhi = min((q - Y * SE) / CE, (4.45 - dz + Y * CE) / SE), llo = max((-q - Y * SE) / CE, Y * CE / SE);
      if (lhi > llo) { float aa = clamp(1.4 / max(floor(v_q.z), 1.0), 0.006, 0.06), lam = lhi, hf = 0.0, dm = 9.0;   /* (sphere-traced: ebDr is close to a distance; v_q.z's whole part its px per unit, for a smooth edge) */
        for (int i = 0; i < 28; i++) { vec3 pm = p0 + Vv * lam; pm.z += dz; float d = ebDr(pm, rot); dm = min(dm, d); if (d < aa * 0.2) { hf = 1.0; lam -= max(d, 0.0); break; } lam -= max(d * 0.85, 0.006); if (lam < llo) break; }
        if (hf > 0.5) { vec3 pm = p0 + Vv * lam; pm.z += dz; float ee = 0.012;
          vec3 n = normalize(vec3(ebDr(pm + vec3(ee, 0.0, 0.0), rot) - ebDr(pm - vec3(ee, 0.0, 0.0), rot), ebDr(pm + vec3(0.0, ee, 0.0), rot) - ebDr(pm - vec3(0.0, ee, 0.0), rot), ebDr(pm + vec3(0.0, 0.0, ee), rot) - ebDr(pm - vec3(0.0, 0.0, ee), rot)));
          vec4 pa = ebDrP(pm, rot); float sc = fract(pa.w), jt = step(1.5, pa.w), isC = step(pa.x, max(pa.y, pa.z)), cr = cos(rot), sr = sin(rot), zw = pm.z - dz; vec3 pr = vec3(pm.x * cr + pm.y * sr, -pm.x * sr + pm.y * cr, pm.z);
          float ang = atan(pr.y, pr.x); vec4 ce = ebCell(vec2(ang * 3.0, pm.z * 4.2) + 3.0); vec3 fh = ebH(vec3(ce.zw, 7.0)); n = normalize(n + (fh - 0.5) * 0.42 * (1.0 - jt));   /* (conchoidal facets, turning with it) */
          vec3 Lm = normalize(vec3(-0.62, 0.38, 0.68)), R = reflect(-Vv, n); float nl = dot(n, Lm), dif = max(nl, 0.0), wr = clamp(nl * 0.5 + 0.5, 0.0, 1.0), nv = max(dot(n, Vv), 0.0), F = pow(1.0 - nv, 4.0), rl = max(dot(R, Lm), 0.0);
          float ao = isC > 0.5 ? 0.35 + 0.65 * smoothstep(0.0, 0.16, max(pa.y, pa.z)) : 0.45 + 0.55 * smoothstep(0.0, 0.16, pa.x);   /* (the groove where flight meets core) */
          vec3 bd = mix(vec3(0.016, 0.014, 0.022), vec3(0.075, 0.066, 0.1), smoothstep(0.25, 0.6, wr)); bd = mix(bd, vec3(0.27, 0.235, 0.34), smoothstep(0.62, 0.97, wr));   /* (shadow side, mid faces, the lit flank in glassy grey-violet) */
          bd *= 0.88 + 0.22 * (0.5 + 0.5 * sin(pm.z * 7.0 + ang * 0.6 + 3.0 * (n2(vec2(ang * 2.0, pm.z * 1.5)) - 0.5)));   /* (faint flow banding) */
          vec3 ir = 0.5 + 0.5 * cos(6.2832 * (nv * 1.6 + fh.x * 0.5 + vec3(0.0, 0.33, 0.67)));   /* (the obsidian's rainbow sheen) */
          c = bd * ao + vec3(0.55, 0.52, 0.68) * pow(rl, 7.0) * 0.24 * ao + ir * pow(rl, 22.0) * 0.5 * ao + vec3(1.0, 0.98, 0.95) * (pow(rl, 140.0) * 2.5 + pow(rl, 50.0) * 0.6 * step(0.6, fh.z));   /* (crisp glints, some facets flashing as it turns) */
          c += mix(vec3(0.72, 0.6, 1.0), vec3(1.0, 0.6, 0.26), smoothstep(-0.2, 0.3, -n.z)) * F * (1.0 - dif) * 0.6;   /* (a rim light on the shadow edge: cool above, warm from the floor below) */
          c += vec3(0.8, 0.75, 0.95) * (1.0 - smoothstep(0.0, 0.04, ce.x)) * (0.05 + 0.6 * dif) * 0.2 * (1.0 - jt);   /* (facet ridges catching the light) */
          c += vec3(1.0, 0.92, 0.8) * (1.0 - isC) * exp(-sq(pa.y / 0.035)) * exp(-sq(pa.z / 0.04)) * (0.25 + 0.9 * dif) * (0.5 + 0.8 * step(0.55, n2(vec2(ang * 30.0, pm.z * 20.0))));   /* (micro-chips on the flights' edges) */
          c += vec3(0.75, 0.38, 0.08) * (1.0 - smoothstep(0.0, 1.3, zw)) * max(0.35 - n.z, 0.0) * (0.35 + 0.5 * gw);   /* (the floor's warm bounce) */
          float seam = (1.0 - isC) * smoothstep(0.8, 0.9, sc) * (1.0 - smoothstep(-0.03, -0.008, pa.z)), lip = (1.0 - isC) * smoothstep(0.91, 0.97, sc) * (1.0 - smoothstep(0.0, 0.015, abs(pa.z))), gk = max(jt * (1.0 - isC), max(seam, lip * 0.7));
          vec3 gc = (mix(vec3(0.42, 0.22, 0.03), vec3(1.0, 0.78, 0.3), 0.15 + 0.85 * dif) + vec3(1.0, 0.97, 0.85) * pow(rl, 30.0) * 1.4 + vec3(1.0, 0.62, 0.15) * (0.35 + 0.55 * gw)) * (0.85 + 0.3 * fh.y); c = mix(c, gc, gk);
          c *= 0.4 + 0.6 * smoothstep(0.0, 0.3, zw); a = 1.0; }
        else { a = (1.0 - smoothstep(0.0, aa, dm)) * 0.9; c = vec3(0.05, 0.04, 0.06); } } }
    a *= v_c.a * pk; gl_FragColor = vec4(min(c, vec3(1.0)) * a, a); }
  else if (v_k > 86.5 && v_k < 87.5) { // (v415 EB, Gilded Quicksand) the field (solid; uv a unit disc squashed by its quad): mineral sand of dark umber and gold grains swirling
    // slowly into a shallow funnel, rippled dunes lit from the upper left (Adept: a second set crossing them; Celestial: broad terraces drifting inward), dark patches,
    // paler streaks following the swirl, glittering grains catching the light, a grainy feathered rim; v_q.x the flow's clock (it stops at the halt), v_q.y seed,
    // v_q.z its tier (0, 1, 2) + 0.9 x the hardening (the sand turns to plates of stone, dark gaps between them)
    float tr = floor(v_q.z), hd = fract(v_q.z) / 0.9, sd = v_q.y, ft = v_q.x, an = atan(u.y, u.x);
    float rim = 0.93 + 0.025 * sin(an * 7.0 + sd) + 0.018 * sin(an * 13.0 + sd * 2.3) + 0.04 * (fbm(vec2(an * 2.0, sd)) - 0.5), e = r / rim;
    float sw = ft * 0.2 * (1.25 - min(e, 1.0)) + 0.5 * sq(1.0 - min(e, 1.0)), cs = cos(sw), ss = sin(sw); vec2 p = vec2(u.x * cs - u.y * ss, u.x * ss + u.y * cs) * 4.0;
    float rr = e + ft * 0.045, wv = fbm(p * 0.6 + sd + vec2(0.0, ft * 0.05)) * 3.0, ph = dot(p, vec2(1.5, 6.0)) + wv * 2.0; vec2 G = vec2(0.24, 0.97);
    if (tr > 1.5) { ph = rr * 34.0 + wv * 0.6; G = u / max(r, 1e-3); }
    float h = sin(ph) + 0.35 * sin(2.0 * ph - 0.6); vec2 gr = G * (cos(ph) + 0.7 * cos(2.0 * ph - 0.6)) * 0.3;
    if (tr > 0.5) { float ph2 = dot(p, vec2(5.0, -2.2)) + wv * 1.6 + ft * 0.4; h += 0.5 * (sin(ph2) + 0.35 * sin(2.0 * ph2 - 0.6)); gr += vec2(0.91, -0.41) * (cos(ph2) + 0.7 * cos(2.0 * ph2 - 0.6)) * 0.15; }
    float arm = 0.5 + 0.5 * sin(an * 3.0 + log(max(e, 0.03)) * 5.0 + ft * 0.9 + (wv - 1.5) * 1.2);   /* (spiral arms of paler sand flowing in) */
    vec3 n = normalize(vec3(-gr * (0.6 + 0.4 * arm) - u * 0.75, 1.0)), Ld = normalize(vec3(-0.45, -0.55, 0.7)); float dif = max(dot(n, Ld), 0.0);
    float gn = n2(p * 14.0 + vec2(ft * 0.6, 0.0)), gm = n2(p * 33.0 - vec2(0.0, ft * 0.9)), bl = smoothstep(0.5, 0.78, fbm(p * 0.8 + vec2(sd, ft * 0.04)));
    vec3 c = mix(vec3(0.13, 0.09, 0.05), vec3(0.52, 0.38, 0.18), clamp(0.4 + 0.2 * h + 0.18 * arm + (gn - 0.5) * 0.3 + (gm - 0.5) * 0.15, 0.0, 1.0)) * (1.0 - 0.4 * bl);
    c = c * (0.3 + 1.15 * dif) + vec3(0.95, 0.72, 0.32) * smoothstep(0.7, 1.0, sin(ph + 0.4)) * dif * 0.3;
    float st = smoothstep(0.55, 0.9, fbm(vec2((an + sw) * 5.0, rr * 16.0) + sd)) * arm; c = mix(c, vec3(0.66, 0.5, 0.27) * (0.5 + 0.7 * dif), st * 0.35);   /* (paler streaks swirling in) */
    c *= 0.42 + 0.58 * smoothstep(0.0, 0.8, e); c += vec3(0.45, 0.22, 0.04) * (1.0 - smoothstep(0.0, 0.3, e)) * 0.2; c += vec3(0.5, 0.38, 0.2) * exp(-sq((e - 0.86) / 0.05)) * dif * 0.3;   /* (the funnel's depth, a mineral glow in it; a lip at its rim) */
    for (int k = 0; k < 2; k++) { float S = k == 0 ? 7.0 : 16.0; vec2 gq = p * S, gi = floor(gq), gf = fract(gq) - 0.5; float hh = h1(gi + sd + float(k) * 7.0); vec2 of = (vec2(h1(gi + 1.3), h1(gi + 2.7)) - 0.5) * 0.5;
      float spot = exp(-dot(gf - of, gf - of) * (k == 0 ? 34.0 : 26.0)), tw = pow(0.5 + 0.5 * sin(u_t * (2.0 + hh * 9.0) + hh * 80.0), 10.0);
      c += vec3(1.0, 0.9, 0.62) * spot * step(0.88, hh) * (tw * 1.5 + 0.2) * (k == 0 ? 1.0 : 0.6) * (0.5 + dif) + vec3(0.9, 0.62, 0.2) * spot * step(0.7, hh) * step(hh, 0.88) * 0.3 * dif; }   /* (glitter) */
    if (hd > 0.0) { vec4 ce = ebCell(u * 4.6 + sd); vec2 dc = u * 4.6 + sd - ce.zw; float gp = 1.0 - smoothstep(0.0, 0.012 + 0.03 * hd, ce.x - 0.004), bv = (1.0 - smoothstep(0.0, 0.07, ce.x)) * sign(dot(dc, vec2(-0.6, -0.8)));
      vec3 sc2 = mix(c, vec3(dot(c, vec3(0.33))) * vec3(1.05, 0.95, 0.82) * 1.1, 0.5) * (1.0 + 0.35 * bv); c = mix(c, mix(sc2, vec3(0.025, 0.018, 0.012), gp), hd); }
    float a = (1.0 - smoothstep(0.8, 1.0, e + 0.1 * (n2(u * 45.0 + sd) - 0.5))) * v_c.a; gl_FragColor = vec4(min(c, vec3(1.0)) * a, a); }
  else if ((v_k > 72.5 && v_k < 75.5) || (v_k > 77.5 && v_k < 78.5)) { // (v415 EA) Earth's solids: 73 a crystal, 74 a stone, 75 Rocky's fist, 78 dust and floor shade
    vec4 A = vec4(0.0);
    if (v_k < 73.5 && v_q.x > 2999.5) { // md 3 (World Shaking) the golden orb (the quad its radius; screen space: x right, y down, z toward the viewer): a mineral
      // globe of bands, seams, veins and pockets turning about a tilted axis (v_q.z its turn), glossy gold metal reflecting a warm room, a hard specular, a
      // dark limb, a pale rim; at Adept (v_q.y fraction > 0.25) a counter-turning inner globe seen through its translucent pockets. v_c.r the seams' light, v_c.g a white flash
      float S = floor(v_q.y), ade = v_q.y - S > 0.25 ? 1.0 : 0.0, sp = v_q.z, cov = clamp((1.0 - r) * S + 0.5, 0.0, 1.0);
      if (cov > 0.003) { vec3 n = vec3(u, sqrt(max(0.0, 1.0 - r * r))) / max(1.0, r), AX = vec3(-0.3, -0.88, 0.37) / 1.0011, q = n * cos(-sp) + cross(AX, n) * sin(-sp) + AX * dot(AX, n) * (1.0 - cos(-sp));
        float lat = dot(q, AX), w1 = fbm3(q * 1.7 + 3.0), w2 = fbm3(q * 4.6 + 9.0), arg = lat * (2.5 + 0.8 * ade) * 1.5708 + (w1 - 0.5) * 1.5 + (w2 - 0.5) * 0.35, band = 0.5 + 0.5 * sin(arg * 6.2832), gr = fbm3(q * 9.0 + 3.0), pk = smoothstep(0.56, 0.72, fbm3(q * 2.6 + 21.0));
        float fr = fract(arg), bd = min(abs(fr - 0.25), abs(fr - 0.75)), sb = exp(-sq(bd / 0.03)) * (0.45 + 0.55 * gr), vein = pow(1.0 - abs(2.0 * fbm3(q * 3.3 + 31.0) - 1.0), 14.0), tone = clamp(0.26 + 0.58 * band + 0.28 * (gr - 0.5) - 0.42 * pk + 0.12 * vein, 0.0, 1.0), seam = clamp(max(sb * 0.75 * (1.0 - 0.6 * pk), vein * 0.95), 0.0, 1.0);
        vec3 bc = mix(vec3(0.18, 0.086, 0.024), vec3(0.44, 0.23, 0.055), smoothstep(0.0, 0.22, tone)); bc = mix(bc, vec3(0.745, 0.44, 0.1), smoothstep(0.22, 0.42, tone)); bc = mix(bc, vec3(0.91, 0.63, 0.165), smoothstep(0.42, 0.6, tone)); bc = mix(bc, vec3(0.97, 0.78, 0.29), smoothstep(0.6, 0.76, tone)); bc = mix(bc, vec3(1.0, 0.89, 0.59), smoothstep(0.76, 0.95, tone));
        vec3 Lv = vec3(-0.5, -0.66, 0.56) / 0.9934, Hh = normalize(Lv + vec3(0.0, 0.0, 1.0)); float ndl = max(dot(n, Lv), 0.0), ndh = max(dot(n, Hh), 0.0), up = -reflect(vec3(0.0, 0.0, -1.0), n).y;
        vec3 env = mix(vec3(0.3, 0.15, 0.04), vec3(1.0, 0.9, 0.7), smoothstep(-0.35, 0.65, up)) + vec3(1.0, 0.85, 0.55) * exp(-sq((up - 0.08) / 0.09)) * 0.5;
        vec3 c = mix(bc * (0.38 + 0.62 * (0.4 * smoothstep(0.05, 0.3, ndl) + 0.6 * ndl)), bc * env * 1.15, 0.5 * (1.0 - pk));
        if (ade > 0.5 && r < 0.66) { vec3 m = vec3(u / 0.66, sqrt(max(0.0, 1.0 - r * r / 0.4356))), A2 = vec3(0.55, -0.62, 0.56) / 0.9978, m2 = m * cos(sp * 2.0) + cross(A2, m) * sin(sp * 2.0) + A2 * dot(A2, m) * (1.0 - cos(sp * 2.0));
          float t2 = fbm3(m2 * 2.4 + 7.0), s2 = pow(1.0 - abs(2.0 * fbm3(m2 * 3.0 + 13.0) - 1.0), 10.0); c = mix(c, mix(vec3(0.6, 0.3, 0.06), vec3(1.0, 0.8, 0.4), t2) + vec3(1.0, 0.93, 0.75) * s2 * 0.7, pk * 0.75 * smoothstep(0.0, 0.25, m.z)); }
        c += vec3(1.0, 0.95, 0.85) * (pow(ndh, 70.0) * 1.1 + pow(ndh, 12.0) * 0.12) + vec3(1.0, 0.91, 0.72) * pow(1.0 - n.z, 3.0) * clamp(-(u.x * 0.7 + u.y * 0.72), 0.0, 1.0) * 0.6 + vec3(0.85, 0.54, 0.12) * pow(1.0 - n.z, 2.4) * clamp(u.y * 0.9 + u.x * 0.2, 0.0, 1.0) * 0.4;
        c += vec3(1.0, 0.94, 0.77) * seam * (0.15 + 0.6 * v_c.r) * (0.62 + 0.38 * ndl); c *= 1.0 - 0.55 * pow(1.0 - n.z, 1.6) * clamp(0.2 + u.x * 0.5 + u.y * 0.75, 0.0, 1.0);
        c = mix(c, vec3(1.0, 0.97, 0.88), v_c.g); c *= 0.42 + 0.58 * smoothstep(0.0, 3.2, (1.0 - r) * S); A = vec4(min(c, vec3(1.0)), 1.0) * cov; } }
    else if (v_k < 73.5) { // a faceted crystal (eaCSet): honey to amber by the light and its thickness, the back facets showing through as inner planes, the view
      // bent in at the front face and out at the back in bands of light, streaks along its axis, inner fracture planes, pale gold bevelled edges, a hard
      // specular and fresnel; md 0 a dark stone root (v_c.g its height) with a gold seam. v_c.r its palette (0 amber, 1 ember)
      eaCSet(u); float cov = clamp(eaSil + 0.5, 0.0, 1.0);
      if (cov > 0.003) { vec3 n = eaN1.xyz; float bw = max(1.1, eaSS * eaRR * 0.07); if (eaEd < bw) n = normalize(mix(n, eaN2.xyz, 0.5 * (1.0 - smoothstep(0.0, bw, eaEd))));
        float ndl = max(dot(n, eaLt), 0.0), ndv = max(dot(n, eaVw), 0.0), ndh = max(dot(n, eaHv), 0.0), th = clamp(eaTh / (eaRR * 2.0), 0.0, 1.0), z = eaQ.z, fh = h1(floor(eaN1.xy * 23.0 + 50.0) + eaN1.z * 3.7);
        vec3 rf = refract(-eaVw, n, 0.66), ro = refract(rf, -eaNB.xyz, 1.5); if (dot(ro, ro) < 0.01) ro = reflect(rf, -eaNB.xyz);
        float rb = 0.5 + 0.5 * sin(dot(ro, vec3(2.7, 4.1, 3.3)) * 2.6 + z * 5.0 / max(eaRR * 5.0, 0.3) + eaSD), rb2 = smoothstep(0.55, 0.95, rb);
        vec3 c = eaAm(0.03 + 0.58 * pow(ndl, 1.3) + 0.12 * fh + 0.18 * rb * (0.3 + 0.7 * th) - 0.1 * th * (1.0 - ndl), v_c.r);
        float ip = smoothstep(0.2, 0.9, abs(dot(eaNB.xyz, eaLt))) * (0.3 + 0.7 * th) * (1.0 - 0.5 * ndl); c += vec3(0.24 + 0.16 * fh, 0.17 + 0.13 * fh, 0.05) * ip * 0.7 + vec3(0.5, 0.38, 0.16) * rb2 * th * 0.3;
        c += vec3(0.11, 0.086, 0.047) * smoothstep(0.6, 0.82, n3(vec3(eaQ.xy * 9.0 / max(eaRR, 0.05), z * 2.0) + eaSD));
        float fp = abs(fract(dot(eaQ, vec3(0.55, 0.25, 0.8)) / max(eaRR, 0.05) * 0.9 + eaSD * 0.37) - 0.5); c += vec3(0.55, 0.42, 0.18) * exp(-fp * fp * 300.0) * th * 0.45;
        c += vec3(1.0, 0.965, 0.88) * pow(ndh, 46.0) * 1.1 + vec3(0.47, 0.41, 0.27) * pow(1.0 - ndv, 3.0) * 0.3;
        c = mix(c, vec3(1.0, 0.914, 0.722), (1.0 - smoothstep(0.45, 1.5, eaEd)) * (0.4 + 0.6 * clamp(ndl * 1.6, 0.0, 1.0)) * 0.85);
        float rh = v_c.g * 0.3; if (rh > 0.001 && eaMD < 0.5) { float zr = rh * (0.8 + 0.5 * n3(eaQ * 9.0 + eaSD)), rk = 1.0 - smoothstep(-0.02, 0.02, z - zr), sm2 = 1.0 - smoothstep(0.0, rh * 0.16, abs(z - zr));
          c = mix(c, eaStone(n, eaQ / max(eaRR, 0.05) * 0.5, eaSD, 0.5), rk); c = mix(c, vec3(1.0, 0.77, 0.33), sm2 * 0.8); }
        c *= 0.32 + 0.68 * smoothstep(0.0, 2.0, eaSil); A = vec4(min(c, vec3(1.0)), 1.0) * cov; } }
    else if (v_k < 74.5) { // a stone: v_q.x md x 1000 + seed, v_q.y px per unit + its moss (fraction), v_q.z its turn + 7 x floor(100 x its embers). md 0 a rough rock
      // (radius about 0.85; the quad 1.15 units either way), md 1 a slab (half sizes 1 x 0.62 x 0.2; the quad 1.25 either way; v_q.z its heading on the floor
      // + 7 x floor(100 x its lift, 0..1 of upright)). Lit faces, worn pale edges, grain, chips and pits, moss, ember veins; v_c.r a warm light from below, v_c.g dust on it
      float md = floor(v_q.x / 1000.0 + 0.0001), sd = v_q.x - md * 1000.0, S = floor(v_q.y), moss = v_q.y - S, lq = floor(v_q.z / 7.0 + 0.0001), an = v_q.z - lq * 7.0, hot = lq / 100.0; vec2 s; mat3 M;
      if (md > 1.5) { // md 2 (World Shaking) the carved ring round the orb, ray-marched: a chamfered torus (radius 1.46 orb radii, 0.17 x 0.1 its half section) tilted
        // back 1.15 and turned -0.3 on screen; its outer faces dark carved stone (a groove, notched runes), gold bevels catching the light, gold studs turning
        // with it (v_q.z its turn), its inner edge luminous honey (v_c.r its light). The quad 1.75 units either way; v_q.y fraction < 0.5 its back half, else its
        // front; v_c.g (ry - 0.7) / 0.6 its squash, v_c.b (rw + 0.4) / 0.8 its wobble (as the 2D draws it)
        float S2 = floor(v_q.y), fr = v_q.y - S2 > 0.5 ? 1.0 : 0.0, rw = v_c.b * 0.8 - 0.4, ry = 0.7 + v_c.g * 0.6, ta = v_q.z; vec2 w0 = u * 1.75; w0 = vec2(cos(rw) * w0.x + sin(rw) * w0.y, (-sin(rw) * w0.x + cos(rw) * w0.y) / ry);
        vec3 E1 = vec3(cos(-0.3), sin(-0.3), 0.0), E2 = vec3(-sin(-0.3) * cos(1.15), cos(-0.3) * cos(1.15), sin(1.15)), EN = vec3(sin(-0.3) * sin(1.15), -cos(-0.3) * sin(1.15), cos(1.15)), dl = -vec3(E1.z, E2.z, EN.z), ol = vec3(dot(vec3(w0, 4.0), E1), dot(vec3(w0, 4.0), E2), dot(vec3(w0, 4.0), EN));
        float ta0 = (ol.z - 0.16) / -dl.z, ta1 = (ol.z + 0.16) / -dl.z, tt = min(ta0, ta1), te = max(ta0, ta1), hit = 0.0, dm = 9.0, px = 1.0 / max(S2 / 1.75, 1.0); vec3 p = ol;
        for (int i = 0; i < 28; i++) { p = ol + dl * tt; vec2 qq = vec2(abs(length(p.xy) - 1.46), abs(p.z)), aa = qq - vec2(0.17, 0.1); float d = max(length(max(aa, 0.0)) + min(max(aa.x, aa.y), 0.0), (qq.x + qq.y - 0.22) * 0.7071); dm = min(dm, d); if (d < px * 0.3) { hit = 1.0; break; } tt += max(d, px * 0.4); if (tt > te) break; }
        float zs = 4.0 - tt, side = zs > 0.0 ? 1.0 : 0.0, cov = (hit > 0.5 ? 1.0 : clamp(1.0 - dm / px, 0.0, 1.0)) * (1.0 - abs(side - fr));
        if (cov > 0.003) { vec2 e = vec2(0.004, 0.0); vec3 g3; float th = atan(p.y, p.x);
          vec2 q0 = vec2(abs(length(p.xy) - 1.46), abs(p.z));
          #define EARS(P) max(length(max(vec2(abs(length((P).xy) - 1.46), abs((P).z)) - vec2(0.17, 0.1), 0.0)) + min(max(abs(length((P).xy) - 1.46) - 0.17, abs((P).z) - 0.1), 0.0), (abs(length((P).xy) - 1.46) + abs((P).z) - 0.22) * 0.7071)
          g3 = normalize(vec3(EARS(p + e.xyy) - EARS(p - e.xyy), EARS(p + e.yxy) - EARS(p - e.yxy), EARS(p + e.yyx) - EARS(p - e.yyx)));
          #undef EARS
          vec3 rd = vec3(cos(th), sin(th), 0.0); float nr = dot(g3.xy, rd.xy), nw = g3.z, qx = length(p.xy) - 1.46; vec3 ns = g3.x * E1 + g3.y * E2 + g3.z * EN, ne = normalize(vec3(ns.x, ns.z, -ns.y)), q3 = vec3(p.xy * 2.0, p.z * 2.0);
          float ndl = max(dot(ne, eaLt), 0.0), ndh = max(dot(ne, eaHv), 0.0), bev = abs(nw) > 0.3 && abs(nr) > 0.3 ? 1.0 : 0.0, inr = clamp((-nr - 0.25) / 0.6, 0.0, 1.0), fl3 = smoothstep(0.75, 0.9, abs(nw));
          vec3 c = eaStone(ne, q3 * 1.5, 7.0, 0.25);
          float grv = exp(-sq((abs(qx) - 0.066) / 0.011)) * fl3, run = fl3 * smoothstep(0.095, 0.105, abs(qx)) * (1.0 - smoothstep(0.14, 0.15, abs(qx))) * smoothstep(0.3, 0.4, abs(fract((th - ta) * 36.0 / 6.2832) - 0.5));
          c *= 1.0 - 0.6 * grv - 0.45 * run; c = mix(c, vec3(0.95, 0.68, 0.22) * (0.45 + 0.75 * ndl) + vec3(1.0, 0.93, 0.75) * pow(ndh, 30.0), bev * 0.85); c += vec3(0.9, 0.62, 0.2) * exp(-sq((abs(qx) - 0.083) / 0.008)) * fl3 * 0.5 * (0.4 + ndl);
          float stp = 6.2832 / 8.0, ds = length(vec2((mod(th - ta + stp * 0.5, stp) - stp * 0.5) * 1.46, qx)); if (fl3 > 0.5) { float sm3 = 1.0 - smoothstep(0.045, 0.055, ds); c = mix(c, vec3(0.97, 0.75, 0.3) * (0.5 + 0.6 * ndl) + vec3(1.0, 0.95, 0.8) * pow(ndh, 20.0) * 0.8 + vec3(0.12, 0.08, 0.04) * (1.0 - smoothstep(0.02, 0.035, ds)), sm3); }
          c = mix(c, mix(vec3(1.0, 0.75, 0.3), vec3(1.0, 0.93, 0.75), inr), inr * (0.55 + 0.4 * v_c.r) * (0.75 + 0.25 * sin(th * 6.0 - ta * 2.0)));
          c *= 0.45 + 0.55 * smoothstep(0.04, 0.32, abs(ns.z)); A = vec4(min(c, vec3(1.0)), 1.0) * cov; }
        gl_FragColor = A * v_c.a; return; }
      if (md < 0.5) { s = u * 1.15; M = eaFr(normalize(vec3(h1(vec2(sd, 1.1)) - 0.5, h1(vec2(sd, 2.2)) - 0.5, 0.7)), an); eaI(); eaRk(s, M, sd); }
      else { s = u * 1.25; vec3 X = vec3(cos(an), sin(an), 0.0), Z = vec3(0.0, 0.0, 1.0); float ct = cos(hot * 1.5708), st = sin(hot * 1.5708); M = mat3(ct * X + st * Z, vec3(-sin(an), cos(an), 0.0), ct * Z - st * X); hot = 0.0; eaI(); eaSb(s, M, sd); }
      vec2 se = eaSE(S); float cov = clamp(se.x + 0.5, 0.0, 1.0);
      if (cov > 0.003) { vec3 n = eaN1.xyz; float bw = max(1.3, S * 0.06); if (se.y < bw) n = normalize(mix(n, eaN2.xyz, 0.5 * (1.0 - smoothstep(0.0, bw, se.y))));
        vec3 q = eaLoc(M, vec3(s.x, eaU1, eaU1 * 0.55 - s.y)), gq = vec3(n3(q * 5.0 + vec3(0.08, 0.0, 0.0)), n3(q * 5.0 + vec3(0.0, 0.08, 0.0)), n3(q * 5.0 + vec3(0.0, 0.0, 0.08))) - n3(q * 5.0);
        n = normalize(n - (M * gq) * 1.2);
        vec3 c = eaStone(n, q, sd, moss); float ndl = max(dot(n, eaLt), 0.0);
        c = mix(c, vec3(0.6, 0.5, 0.38), (1.0 - smoothstep(0.35, 1.7, se.y)) * 0.5 * clamp(ndl * 2.0, 0.0, 1.0)); c *= 1.0 - 0.35 * smoothstep(0.7, 0.85, n3(q * 13.0 + sd * 3.0));
        c += vec3(0.85, 0.48, 0.12) * v_c.r * clamp(-n.z * 0.8 + 0.5, 0.0, 1.0) * 0.5; c = mix(c, vec3(0.55, 0.47, 0.38) * (0.6 + 0.5 * ndl), v_c.g * smoothstep(0.0, 0.6, n.z + 0.3) * 0.7);
        if (hot > 0.01) { float rv = abs(n3(q * 2.4 + sd + 30.0) - 0.5) + 0.25 * abs(n3(q * 6.0 + 9.0) - 0.5), vn = (1.0 - smoothstep(0.03, 0.07, rv)) * smoothstep(0.35, 0.55, n3(q * 1.3 + sd));
          c = mix(c, mix(vec3(0.45, 0.16, 0.03), mix(vec3(0.95, 0.5, 0.1), vec3(1.0, 0.86, 0.55), smoothstep(0.5, 1.0, hot)), smoothstep(0.0, 0.5, hot)), vn); }
        c *= 0.3 + 0.7 * smoothstep(0.0, 2.2, se.x); A = vec4(min(c, vec3(1.0)), 1.0) * cov; } }
    else if (v_k < 75.5) { // Rocky's fist, ray-marched (eaFist): v_q.x heading + 8 x floor(500 x pitch) (20k2k orient), v_q.y +-(px per unit + tier / 10) (-: a left fist,
      // the right one mirrored on screen as the 2D draws it), v_q.z its build (0..1) + 2 x floor(100 x its reinforcement); v_c.r its veins' light, v_c.g the final
      // punch's charge (light running wrist -> knuckles), v_c.b the floor's light from below. Hewn stones lit and grained, moss on top, dark crevices with amber
      // light deep in them (brightest between the knuckles), a network of ember veins. The quad 1.3 units either way
      float qq = floor(v_q.x / 8.0 + 0.0001), psi = v_q.x - qq * 8.0, phi = qq / 500.0, aq = abs(v_q.y), S = floor(aq), tier = floor((aq - S) * 10.0 + 0.3), rq = floor(v_q.z / 2.0 + 0.0001), bld = v_q.z - rq * 2.0, kb = 1.0 + 0.3 * rq / 100.0;
      vec2 s = u * 1.3; if (v_q.y < 0.0) s.x = -s.x;
      vec3 f = vec3(cos(psi), sin(psi), 0.0), D = vec3(0.0, 0.0, cos(phi)) + f * sin(phi), B0 = f * cos(phi) - vec3(0.0, 0.0, sin(phi)), Bv = B0 * cos(2.0 * phi) - cross(B0, D) * sin(2.0 * phi); mat3 M = mat3(D, cross(Bv, D), Bv);
      vec3 ro = eaLoc(M, vec3(s.x, 2.0, 1.1 - s.y)), rd = eaLoc(M, vec3(0.0, -0.87622, -0.48192)); float b = dot(ro, rd), h = b * b - dot(ro, ro) + 1.96;
      if (h > 0.0) { float tt = -b - sqrt(h), t1 = -b + sqrt(h), dm = 9.0, hit = 0.0, px = 1.0 / max(S, 1.0); vec3 p = ro;
        for (int i = 0; i < 44; i++) { p = ro + rd * tt; float d = eaFist(p, tier, bld, kb); dm = min(dm, d); if (d < px * 0.35) { hit = 1.0; break; } tt += max(d, px * 0.3); if (tt > t1) break; }
        float cov = hit > 0.5 ? 1.0 : clamp(1.0 - dm / (px * 1.1), 0.0, 1.0);
        if (cov > 0.003) { vec2 e = vec2(0.006, -0.006); vec3 nl = normalize(e.xyy * eaFist(p + e.xyy, tier, bld, kb) + e.yyx * eaFist(p + e.yyx, tier, bld, kb) + e.yxy * eaFist(p + e.yxy, tier, bld, kb) + e.xxx * eaFist(p + e.xxx, tier, bld, kb));
          eaFist(p, tier, bld, kb); float gap = eaFk.y - eaFk.x, grp = eaFg, gl = v_c.r, ch = v_c.g;
          vec3 gq = vec3(n3(p * 9.0 + vec3(0.07, 0.0, 0.0)), n3(p * 9.0 + vec3(0.0, 0.07, 0.0)), n3(p * 9.0 + vec3(0.0, 0.0, 0.07))) - n3(p * 9.0), n = normalize(M * normalize(nl - gq * 1.6));
          float plate = (grp > 1.5 && grp < 2.5) || grp > 14.5 ? 1.0 : 0.0, knk = grp > 2.5 && grp < 7.5 ? 1.0 : 0.0, ndv = max(dot(n, eaVw), 0.0);
          vec3 c = eaStone(n, p * 1.7 + grp * 3.1, grp, 0.32 - 0.22 * knk) * (1.0 + 0.14 * plate - 0.1 * knk);
          c = c * vec3(1.2, 1.2, 1.2) + vec3(0.17, 0.15, 0.115) * smoothstep(0.25, 0.85, max(dot(n, eaLt), 0.0)) + vec3(0.06, 0.055, 0.05);   /* (v417 POL: warmer, brighter sandstone on the lit faces, shadows lifted: a wider value range that reads on dark floors) */
          c = mix(c, vec3(0.66, 0.56, 0.44), smoothstep(0.045, 0.06, gap) * (1.0 - smoothstep(0.06, 0.1, gap)) * clamp(dot(n, eaLt) * 1.5, 0.0, 1.0) * 0.5 * hit);   /* (worn pale rims along each stone's edge) */
          float cv = (1.0 - smoothstep(0.0, 0.05, gap)) * hit, hc = (1.0 - smoothstep(0.0, 0.034, gap)) * hit * (knk > 0.5 ? 1.0 : 0.55) * clamp(0.2 + gl * 1.25, 0.0, 1.5);   /* (v417 POL: wider, brighter, a little lit even at rest) */
          c *= 1.0 - 0.62 * cv; c = mix(c, vec3(1.0, 0.68, 0.22), clamp(hc * 0.95, 0.0, 1.0)) + vec3(0.9, 0.5, 0.1) * hc * 0.3;   /* (v417 POL: the gold seams brighter and less red) */
          float rv = abs(n3(p * 2.3 + 20.0) - 0.5) + 0.3 * abs(n3(p * 6.5 + 4.0) - 0.5), vn = (1.0 - smoothstep(0.025, 0.06, rv)) * smoothstep(0.44 - 0.06 * tier, 0.58 - 0.06 * tier, n3(p * 1.2 + 7.0)) * hit;
          float run = 1.0 - smoothstep(ch * 2.2 - 0.95, ch * 2.2 - 0.75, p.x), vg = clamp(gl * 0.75 + ch * run * 0.8, 0.0, 1.6);
          c = mix(c, mix(vec3(0.42, 0.16, 0.03), mix(vec3(1.0, 0.62, 0.16), vec3(1.0, 0.92, 0.66), clamp(vg - 0.6, 0.0, 1.0)), clamp(vg, 0.0, 1.0)), vn);   /* (v417 POL: warmer veins) */
          c += vec3(1.0, 0.62, 0.18) * ch * run * 0.25 * (1.0 - ndv) + vec3(0.85, 0.48, 0.12) * v_c.b * clamp(-n.z * 0.8 + 0.4, 0.0, 1.0) * 0.45;
          c *= 0.6 + 0.4 * smoothstep(0.02, 0.3, ndv); c += vec3(1.0, 0.76, 0.42) * pow(1.0 - ndv, 2.2) * 0.34 * hit * (0.5 + 0.5 * clamp(dot(n, eaLt) + 0.6, 0.0, 1.0));   /* (v417 POL: less edge darkening, a warm rim light) */
          A = vec4(min(c, vec3(1.0)), 1.0) * cov; } } }
    else { // 78 dust and floor shade (v_q.x its form): 0 a billow of dust (v_q.y seed, v_q.z its age 0..1: it swells and thins), lit warm from below; 1 a ring
      // of dust (an annulus at 0.8 of the quad, v_q.z its width of the radius, trailing inward), torn by noise; 2 the fissures' charred lips (eaHex: v_q.y seed,
      // v_q.z the trace); 3 an impact's charred cracks (eaWeb: v_q.y seed, v_q.z rays + 0.99 x their reach). v_c the dust's colour
      float md = v_q.x, a = 0.0; vec3 c = v_c.rgb;
      if (md < 0.5) { float ag = v_q.z; vec2 p = u * 1.15; float n = fbm(p * 2.1 + v_q.y + vec2(0.0, ag * 0.9)), nb = fbm(p * 4.3 - v_q.y * 1.3 + vec2(ag * 0.6, 0.0));
        a = (1.0 - smoothstep(0.3 + 0.1 * ag, 1.0, length(p) + (n - 0.5) * 0.7)) * (0.45 + 0.75 * n * (0.6 + 0.4 * nb)) * (1.0 - 0.45 * ag);
        c = mix(c * 0.62, c * 1.15 + vec3(0.16, 0.08, 0.0), smoothstep(-0.7, 0.8, u.y + (nb - 0.5) * 0.4)) * (0.82 + 0.3 * (1.0 - smoothstep(-0.8, 0.2, u.x + u.y))); }
      else if (md < 1.5) { float rr = r / 0.8, w = max(v_q.z, 0.02), an = atan(u.y, u.x), n = fbm(vec2(an * 3.0, rr * 4.0) + v_q.y), x = (rr - 1.0) / w;
        a = exp(-x * x * 2.2 - max(-x, 0.0) * 0.6) * (0.35 + 0.9 * n) * (1.0 - smoothstep(0.85, 1.0, r)); c *= 0.75 + 0.45 * n; }
      else if (md < 2.5) { a = exp(-eaHex(u * 1.18, v_q.z, v_q.y).x / 0.02) * 0.8 * (1.0 - smoothstep(0.9, 1.0, r)); c = vec3(0.06, 0.04, 0.028); }
      else { a = exp(-eaWeb(u * 1.1, v_q.y, floor(v_q.z + 0.0001), fract(v_q.z) / 0.99).x / 0.018) * 0.75 * (1.0 - smoothstep(0.85, 1.0, r)); c = vec3(0.06, 0.04, 0.028); }
      a = clamp(a, 0.0, 1.0); A = vec4(c * a, a); }
    gl_FragColor = A * v_c.a; }
  else if (v_k > 103.5 && v_k < 106.5) { // (v417 BR) Ball Crusher and Rapid Fire (20k2s, 20k2t), all solid. 104 a run of the boulder's scuffed trail (uv.x -1 its start .. 1 its end, uv.y across;
    // v_q.x the trail's length in tiles at its start, v_q.y its length, v_q.z floor(1000 a0) + 0.999 a1, its strength at each end; v_c the dirt). 105 a stone chip or pebble (v_q.x the
    // light's turn, its quad's rotation; v_q.y seed; v_q.z its stone (0 sandstone, 1 terracotta, 2 charcoal basalt, 3 dark orange) + 0.9 x how far it is crushed flat: a flake
    // pressed into the floor in a ring of powder). 106 a shard's tight trail of stone flecks (uv.x -1 its tail .. 1 at the shard, uv.y across, 0.14 tile; v_q.x how far the
    // shard has flown, tiles; v_q.y the trail's length; v_q.z seed; v_c the dust's colour)
    vec4 A = vec4(0.0);
    if (v_k < 104.5) { float uu = u.x * 0.5 + 0.5, s = v_q.x + uu * v_q.y, ak = mix(floor(v_q.z) / 1000.0, fract(v_q.z) / 0.999, uu), ay = abs(u.y);
      float f = fbm(vec2(s * 1.6, u.y * 1.2 + 3.0)), gv = smoothstep(0.5, 0.85, n2(vec2(s * 0.45, u.y * 6.5))), gv2 = smoothstep(0.62, 0.9, n2(vec2(s * 0.8 + 9.0, u.y * 13.0)));   // (grooves pressed along it)
      float body = 1.0 - smoothstep(0.5 + 0.32 * f, 1.0, ay), scr = smoothstep(0.7, 0.9, n2(vec2(s * 2.4 + 5.0, u.y * 21.0))) * (1.0 - gv), grit = step(0.88, h1(floor(vec2(s * 26.0, u.y * 10.0))));
      vec3 c = mix(col * 0.82, col * 0.42, gv * 0.85 + gv2 * 0.3); c = mix(c, mix(col, vec3(0.88, 0.78, 0.62), 0.6), scr * 0.75); c = mix(c, vec3(0.1, 0.07, 0.05), grit * 0.45);
      float a = body * (0.42 + 0.55 * gv + 0.3 * gv2 + 0.4 * scr + 0.25 * grit) * (0.65 + 0.55 * f) * ak; a = clamp(a, 0.0, 0.9) * v_c.a; A = vec4(c * a, a); }
    else if (v_k < 105.5) { float md = floor(v_q.z + 0.001), fl = fract(v_q.z) / 0.9, sd = v_q.y, ca = cos(v_q.x), sa = sin(v_q.x);
      vec3 Ld = normalize(vec3(-0.5 * ca - 0.62 * sa, 0.5 * sa - 0.62 * ca, 0.6)), Hv = normalize(Ld + vec3(0.0, 0.0, 1.0));
      vec2 w = u / mix(0.92, 0.72, fl); float e = ebPoly(w, sd), i0 = floor(atan(w.y, w.x) / 6.2831853 * 7.0), mid = (i0 + 0.5) / 7.0 * 6.2831853;
      vec3 n = normalize(mix(vec3(cos(mid) * 0.95, sin(mid) * 0.95, 0.6 + 0.3 * h1(vec2(i0, sd + 4.0))), vec3((h1(vec2(sd, 1.0)) - 0.5) * 0.5, (h1(vec2(sd, 2.0)) - 0.5) * 0.5, 1.0), max(smoothstep(0.3, 0.5, e), fl * 0.85)));
      float dif = max(dot(n, Ld), 0.0), sp = pow(max(dot(n, Hv), 0.0), 26.0), g = n2(u * 6.0 + sd), g2 = n2(u * 17.0 + sd * 1.3), bd = smoothstep(0.4, 0.6, n2(vec2(dot(u, vec2(0.3, 0.95)) * 5.0 + sd, sd)));
      vec3 alb = md < 0.5 ? vec3(0.8, 0.66, 0.46) : md < 1.5 ? vec3(0.68, 0.36, 0.2) : md < 2.5 ? vec3(0.16, 0.145, 0.14) : vec3(0.8, 0.45, 0.16); alb *= (0.78 + 0.35 * g) * (0.9 + 0.2 * g2) * (1.0 - 0.18 * bd);
      vec3 c = alb * (0.3 + 1.15 * dif) + vec3(1.0, 0.92, 0.8) * sp * (md > 1.5 && md < 2.5 ? 0.35 : 0.15); c = mix(c, alb * 1.25 + 0.08, (1.0 - smoothstep(0.0, 0.08, e)) * (1.0 - fl) * 0.45); c *= 1.0 - 0.3 * fl;   /* (fresh pale chipped rims; a crushed flake darker) */
      float a = smoothstep(0.0, 0.06, e); c *= 0.6 + 0.4 * smoothstep(0.0, 0.12, e);
      float pw = (1.0 - smoothstep(0.45, 1.0, r)) * fl * 0.5 * (0.55 + 0.6 * n2(u * 9.0 + sd)); vec3 pc = alb * 0.95 + 0.07; A = vec4(c * a + pc * pw * (1.0 - a), a + pw * (1.0 - a)) * v_c.a; }   /* (the powder round a crushed one) */
    else { float uu = u.x * 0.5 + 0.5, age = 1.0 - uu, xT = v_q.x - age * v_q.y, yT = u.y * 0.14, cs = xT * 11.0, ci = floor(cs), fk = 0.0, sh = 0.0;   /* (the flecks keep their place in the world as the shard flies on) */
      for (int j = -1; j <= 1; j++) { float cj = ci + float(j), h0 = h1(vec2(cj, v_q.z)), cx = (cj + h1(vec2(cj, v_q.z + 7.7))) / 11.0, ag = clamp((v_q.x - cx) / max(v_q.y, 0.01), 0.0, 1.0), cy = (h1(vec2(cj, v_q.z + 3.1)) - 0.5) * 0.14 * (0.25 + 1.3 * ag), rs = (0.024 + 0.022 * h0) * (1.0 - 0.5 * ag);
        float k = (1.0 - smoothstep(0.55, 1.0, length(vec2(xT - cx, yT - cy)) / rs)) * step(0.22, h0) * (1.0 - ag); if (k > fk) { fk = k; sh = h0; } }
      vec3 fc = mix(vec3(0.15, 0.13, 0.12), vec3(0.8, 0.64, 0.43), step(0.58, sh)); float hz = exp(-sq(u.y / (0.28 + 0.6 * age))) * sq(1.0 - age) * 0.55 * (0.5 + 0.7 * fbm(vec2(xT * 6.0, u.y * 2.0 + v_q.z)));
      float a = fk + hz * (1.0 - fk); vec3 c = (fc * fk + col * hz * (1.0 - fk)) / max(a, 1e-3); a = clamp(a, 0.0, 1.0) * smoothstep(0.0, 0.1, uu) * v_c.a; A = vec4(c * a, a); }
    gl_FragColor = A * pk; }
  else if (v_k > 95.5 && v_k < 97.5) { // (v417 GH) Earth's Strongs on the floor (solids). 96 God's Hand's low ring of cracked stone (a unit disc on the floor squashed by its quad): the floor
    // broken into plates in a band just inside the front v_q.x and buckled into a low ridge (each plate tilted its own way, lit from the upper left, dark gaps, pale broken lips, raised
    // a little as it heaves), a soft shadow just outside it; v_q.z the heave 0..1 (settling to 0: the plates lie flat), v_q.y seed, v_c the stone's tint. 97 a stretch of Fault Line's
    // crack (ghCr): its dark jagged core and side cracks, broken lips lit from the upper left, a faint scuff of dust round it; v_q.z how open 0..1, v_c the dust's tint
    vec4 A = vec4(0.0); vec3 Ld = normalize(vec3(-0.45, -0.55, 0.7));
    if (v_k < 96.5) { float sd = v_q.y, F = v_q.x, hv = clamp(v_q.z, 0.0, 1.0), W = 0.16 + 0.09 * hv;
      float an0 = atan(u.y, u.x), s0 = (F + (n2(vec2(an0 * 3.0, sd)) - 0.5) * 0.08 - r) / W; vec2 w = u + vec2(0.0, 0.07 * hv * max(0.0, 1.0 - abs(s0 - 0.5) * 2.0));   /* (the ridge raised up the screen as it heaves) */
      float rw = length(w), an = atan(w.y, w.x), s = (F + (n2(vec2(an * 3.0, sd)) - 0.5) * 0.08 - rw) / W, N = 22.0, ca = an / 6.2831853 * N + (n2(vec2(rw * 5.0, sd + 1.0)) - 0.5) * 0.8 + sd, ci = floor(ca), fa = fract(ca);
      float mid = 0.5 + 0.22 * (h1(vec2(ci, sd)) - 0.5), row = step(mid, s), hp = h1(vec2(ci, sd + row * 7.0)), gap = min(min(min(fa, 1.0 - fa) * 6.2831853 / N * rw, abs(s - mid) * W), min(abs(s), abs(s - 1.0)) * W);
      vec2 dr = w / max(rw, 0.001); float tl = hv * (0.5 + 0.4 * hp) * (row > 0.5 ? -1.0 : 1.0);   /* (the outer row lifts its inner edge, the inner row its outer one: a ridge between them) */
      vec3 nn = normalize(vec3(dr * tl + vec2(hp - 0.5, h1(vec2(ci, sd + 3.0)) - 0.5) * 0.35 * hv, 1.0)); float dif = max(dot(nn, Ld), 0.0), g = fbm(w * 12.0 + sd), g2 = n2(w * 38.0 + sd);
      vec3 alb = mix(col, vec3(0.58, 0.3, 0.15), step(0.74, hp) * 0.85) * (0.72 + 0.4 * g) * (0.88 + 0.18 * g2);
      float gw = 0.006 + 0.008 * hv, ink = 1.0 - smoothstep(gw * 0.5, gw, gap), lip = (1.0 - smoothstep(gw, gw * 2.8, gap)) * (1.0 - ink);
      vec3 c = alb * (0.32 + 1.05 * dif) + vec3(1.0, 0.92, 0.78) * pow(max(dot(nn, normalize(Ld + vec3(0.0, 0.0, 1.0))), 0.0), 24.0) * 0.18;
      c = mix(c, vec3(0.9, 0.8, 0.64) * (0.55 + 0.6 * dif), lip * 0.55 * (0.3 + 0.7 * hv)); c = mix(c, vec3(0.045, 0.032, 0.025), ink);
      float a = smoothstep(-0.04, 0.03, s) * (1.0 - smoothstep(0.95, 1.04, s)), sh = smoothstep(-0.45, -0.03, s) * (1.0 - smoothstep(-0.03, 0.02, s)) * 0.4 * hv;
      A = vec4(c * a + vec3(0.035, 0.024, 0.016) * sh * (1.0 - a), a + sh * (1.0 - a)) * (1.0 - smoothstep(0.92, 1.0, r)); }
    else { vec4 K = ghCr(u, v_q); float op = clamp(v_q.z, 0.0, 1.0), d = abs(K.x), hw = K.z * (0.35 + 0.65 * op), g = n2(vec2(K.w * 9.0, u.y * 6.0) + 3.0);
      float core = 1.0 - smoothstep(hw * 0.6, hw, d), br = (1.0 - smoothstep(0.0, 0.004 + 0.01 * op, K.y)) * step(0.004, K.z), ld = d - hw, lip = exp(-sq(ld / 0.022)) * step(0.0, ld), lit = K.x < 0.0 ? 1.0 : 0.35;
      float sc = (1.0 - smoothstep(0.0, 0.2 + 0.06 * g, d)) * 0.22, cr = max(core * 0.96, br * 0.85);
      vec3 c = mix(col * (0.6 + 0.3 * g), mix(vec3(0.3, 0.21, 0.14), vec3(0.86, 0.74, 0.55), lit) * (0.8 + 0.3 * g), clamp(lip * 1.6, 0.0, 1.0)); float a = max(sc, lip * 0.55);
      c = mix(c, vec3(0.05, 0.035, 0.028), cr); a = max(a, cr); A = vec4(c * a, a) * op * (1.0 - smoothstep(0.9, 1.0, abs(u.y))); }
    gl_FragColor = A * v_c.a; }
  else if (v_k > 88.5 && v_k < 89.5) { // (v415 TI, Titan) broken ground (solid; a unit disc on the floor): dark fissures out to v_q.x, and v_q.z a dark pit at the middle (0 none .. 1 a deep opening with a heaved dirt rim); v_q.y seed
    vec3 cr = ttnCr(u * 0.97, v_q.y, 1.7); float lt = 1.0 - smoothstep(v_q.x - 0.06, v_q.x + 0.02, r), f = fbm(u * 4.0 + v_q.y), fis = min(1.0, cr.x * 1.15 + cr.y * 0.7) * lt, pz = v_q.z, pr = r + 0.2 * (f - 0.5);
    float pit = pz * (1.0 - smoothstep(0.4 * pz + 0.08, 0.6 * pz + 0.14, pr)), rim = pz * exp(-sq((pr - (0.6 * pz + 0.2)) / 0.11)) * (1.0 - pit);
    vec3 c = mix(vec3(0.06, 0.045, 0.035), vec3(0.012, 0.009, 0.008), pit), rc = vec3(0.42, 0.36, 0.29) * (0.72 + 0.45 * f) * (1.0 - 0.3 * smoothstep(-0.3, 0.8, u.y));
    float a = max(fis * 0.85, pit * (0.78 + 0.22 * f)); c = mix(c, rc, rim * 0.9 * (1.0 - fis)); a = max(a, rim * 0.62 * (0.55 + 0.45 * f));
    a = clamp(a, 0.0, 1.0) * v_c.a * (1.0 - smoothstep(0.88, 1.0, r)); gl_FragColor = vec4(c * a, a); }
  else if (v_k > 89.5 && v_k < 90.5) { // (v415 TI, Titan) a rolling ring of dust on the floor (quad 1.3 times its radius): billows streaming outward, densest just behind the front, thinning inward over v_q.x radii; v_q.y seed, v_q.z age 0..1 (thinner, broken); v_c its colour
    float rr = r * 1.3, d = rr - 1.0, th = max(v_q.x, 0.03); vec2 dr = u / max(r, 0.001);
    float f = fbm3(vec3(dr * 3.0, rr * 3.5 - t * 1.3) + v_q.y), f2 = fbm3(vec3(dr * 7.0, rr * 8.0 - t * 2.0) + v_q.y * 1.7);
    float body = smoothstep(-th * (1.0 + 0.8 * f), -th * 0.12, d) * (1.0 - smoothstep(-0.01, th * (0.18 + 0.55 * f), d)), dns = body * smoothstep(0.22 + 0.3 * v_q.z, 0.72, f * 0.75 + f2 * 0.45) * (1.0 - 0.55 * v_q.z);
    vec3 c = col * (0.8 - 0.16 * dr.y + 0.25 * (f2 - 0.5) + 0.18 * smoothstep(-th * 0.5, 0.0, d)); float a = clamp(dns * 1.2, 0.0, 1.0) * v_c.a * (1.0 - smoothstep(1.18, 1.3, rr)); gl_FragColor = vec4(c * a, a); }
  else if (v_k > 111.5 && v_k < 112.5) { // (v417 MH, Mercury's Hammer) a swing's smear (solid): the quad is the swing's circle (uv the unit disc in the swing's own plane, the head
    // at angle 0, the trail behind it toward +v); v_q.x the trail's span (radians), v_q.y the inner radius (the smear of the head runs from it out to 1, the shaft's fainter
    // inside it), v_q.z seed; v_c the dust's colour: grit and stone dust streaked along the arc behind the head, densest at the head, thinning back along the trail
    float an = atan(u.y, u.x); if (an < -0.35) an += 6.2831853; float sp = max(v_q.x, 0.05), x = an / sp, r0 = v_q.y;
    float lead = smoothstep(-0.14, 0.0, an), tail = 1.0 - smoothstep(0.1, 1.0, x), rad = smoothstep(r0 - 0.1, r0 + 0.1, r) * (1.0 - smoothstep(0.92, 1.0, r)), shaft = (1.0 - smoothstep(r0 - 0.06, r0 + 0.02, r)) * smoothstep(0.15, 0.4, r) * 0.3;
    float st = n2(vec2(r * 30.0 + v_q.z, an * 1.5 - t * 0.5)), st2 = n2(vec2(r * 8.0 - v_q.z, an * 5.0 + t)), d = (rad + shaft) * lead * tail * tail * (0.4 + 0.8 * st) * (0.7 + 0.5 * st2);
    vec3 c = col * (0.62 + 0.45 * smoothstep(r0, 1.0, r) - 0.2 * x) * (0.85 + 0.3 * st2); float a = clamp(d * 0.9, 0.0, 0.78) * v_c.a * pk; gl_FragColor = vec4(min(c, vec3(1.0)) * a, a); }
  else if (v_k > 114.5 && v_k < 115.5) { // (v417 MH, Mercury's Hammer) a ground impact (solid; a unit disc on the floor): the stone broken in radial and ring cracks out to
    // v_q.x (0..1), the slabs near the middle heaved up by v_q.z (lit on the side toward the upper-left light, shaded away from it), crushed dust in the middle; v_q.y seed;
    // v_c the stone's colour
    vec3 K = mhCrk(u, v_q.y); float rr = r + 0.04 * (n2(u * 6.0 + v_q.y) - 0.5), reach = 1.0 - smoothstep(v_q.x - 0.1, v_q.x + 0.02, rr);
    float slab = step(0.3, K.y) * v_q.z * (0.5 + 0.5 * K.y) * (1.0 - smoothstep(0.22, 0.7, K.z)) * reach; vec2 dO = u / max(r, 0.001);
    vec3 nn = normalize(vec3(-dO * slab * 1.5, 1.0)), Ld = normalize(vec3(-0.5, -0.62, 0.6)); float dif = max(dot(nn, Ld), 0.0), g = n2(u * 23.0 + v_q.y);
    vec3 c = col * (0.5 + 0.85 * dif) * (0.85 + 0.3 * g); float crk = K.x * reach, dust = (1.0 - smoothstep(0.0, 0.32, rr)) * v_q.z * 0.55;
    c = mix(c, vec3(0.05, 0.035, 0.025), crk * 0.9);
    float a = max(max(crk * 0.9, smoothstep(0.02, 0.12, slab) * 0.88), dust) * (1.0 - smoothstep(0.86, 1.0, r)) * v_c.a; gl_FragColor = vec4(min(c, vec3(1.0)) * a, a); }
  else if (v_k > 67.5 && v_k < 68.5) { // (v412 LM, Lantern Fall) a lantern (solid): its 2D design (20k4l lantern()) as a lit object. A hexagonal silk lantern
    // seen a little from above, turned by v_q.x: six upper panels and six lower petals (hinged at the equator, opening by fract(v_q.y) / 0.98) of
    // pearly pink silk with the light scattering through them (brightest before its heart of light, shaded along the ribs, heart cutouts glowing
    // in the front panels; the back panels lit from inside, seen through), rose-gold rods and rings, a lacquered dome cap with a rose-gold rim,
    // knob and loop, a rose-gold base bead, two silk tassels swinging (v_q.z: 4 x seed + 2 + sway), a heart of flame flickering inside, a flame
    // licking from its cleft; floor(v_q.y) its tier; v_c: its glow, its flash, its dissolution (0..1: tassels, petals, body, cap in turn).
    // Lantern units: w across, y down, the equator at 0 (the quad: 0.95 w either side, 0.9 h above and below 0.1 h)
    vec2 p = vec2(u.x * 0.95, (0.1 + u.y * 0.9) * 1.25); float spin = v_q.x, tier = floor(v_q.y + 0.001), op = clamp((v_q.y - tier) / 0.98, 0.0, 1.0), sd = floor(v_q.z / 4.0), sw = v_q.z - sd * 4.0 - 2.0;
    float gl = v_c.r, dis = v_c.b, nz = n2(p * 13.0 + sd * 7.1) - 0.5, fk = 1.0 + 0.07 * sin(u_t * 17.0 + sd * 3.0) + 0.05 * sin(u_t * 29.3 + sd);
    float aPet = 1.0 - smoothstep(0.15, 0.6, dis + 0.14 * nz), aBody = 1.0 - smoothstep(0.35, 0.85, dis + 0.14 * nz), aCap = 1.0 - smoothstep(0.55, 1.0, dis + 0.14 * nz), aCr = 1.0 - smoothstep(0.0, 0.35, dis + 0.14 * nz);
    float rbo = 0.3 + op * 0.34, yB = mix(0.4, 0.175, op), ks = 0.24 * (1.0 + 1.4 * op), bY = mix(0.472, 0.25, op * 0.6);
    vec3 PE = vec3(1.0, 0.941, 0.969), BL = vec3(1.0, 0.718, 0.835), RO = vec3(1.0, 0.412, 0.706), DP = vec3(0.851, 0.294, 0.569), DE = vec3(0.561, 0.176, 0.451), RG = vec3(0.91, 0.686, 0.722), RD = vec3(0.612, 0.353, 0.4);
    vec3 Ld = normalize(vec3(-0.5, -0.62, 0.6)), Hv = normalize(Ld + vec3(0.0, 0.0, 1.0));
    float vU = clamp((p.y + 0.45) / 0.45, 0.0, 1.0), vL = clamp(p.y / max(yB, 0.1), 0.0, 1.0); vec2 q = vec2(p.x / (1.0 + (p.y < 0.0 ? 0.24 * vU * (1.0 - vU) : 0.2 * vL * (1.0 - vL))), p.y);   /* (the panels' sides bow out a little, as the 2D curves) */
    vec2 dc = (p - vec2(0.0, 0.02)) * vec2(1.2, 1.0); float gc = exp(-dot(dc, dc) / 0.075);   /* (the light falls off from the heart of light) */
    vec4 A = vec4(0.0);
    for (int ps = 0; ps < 2; ps++) { bool fr = ps == 1;
      if (fr) { // the heart of light inside, behind the front panels: a volume of rose light, a heart of flame, a flame licking from its cleft, light pouring down when open
        A = lmO(A, RO, 0.5 * gl * gc * aBody);
        float kh = 0.3 * (0.85 + 0.25 * gl) * (0.97 + 0.03 * fk) / 1.2; vec2 hp = vec2(p.x / kh, 0.55 - p.y / kh); hp.x += (n2(vec2(hp.y * 3.0, u_t * 4.0 + sd)) - 0.5) * 0.14 * smoothstep(0.3, 1.1, hp.y);
        float dh = hsd(hp), ins = clamp(-dh / 0.32, 0.0, 1.0); vec3 hc = mix(RO, vec3(1.0, 0.72, 0.8), smoothstep(0.0, 0.35, ins)); hc = mix(hc, vec3(1.0, 0.92, 0.86), smoothstep(0.35, 0.8, ins)); hc = mix(hc, vec3(1.0, 0.99, 0.96), smoothstep(0.75, 1.0, ins) * min(fk, 1.0));
        A = lmO(A, RO, exp(-max(dh, 0.0) / 0.16) * 0.5 * gl * aBody * step(0.0, dh)); A = lmO(A, hc, (1.0 - smoothstep(-0.03, 0.02, dh)) * (0.5 + 0.5 * gl) * aBody);
        float ty = (-0.45 * kh - p.y) / (0.7 * kh * fk), tx = p.x - sin(u_t * 9.0 + sd + ty * 3.0) * 0.18 * kh * ty, tw = 0.16 * kh * pow(max(1.0 - ty, 0.0), 0.8) * sqrt(max(ty, 0.0) + 0.08);
        A = lmO(A, mix(vec3(1.0, 0.98, 0.94), vec3(1.0, 0.8, 0.74), clamp(ty, 0.0, 1.0)), (1.0 - smoothstep(0.55, 1.0, abs(tx) / max(tw, 1e-3))) * smoothstep(-0.15, 0.05, ty) * (1.0 - smoothstep(0.7, 1.0, ty)) * 0.9 * gl * aBody);
        if (op > 0.02) A = lmO(A, PE, 0.5 * op * gl * aPet * exp(-sq(p.x / 0.24) - sq((p.y - 0.3) / 0.13))); }
      for (int k = 0; k < 6; k++) { // the panels: back ones first, then front ones; each its upper panel then its petal
        float a0 = spin + float(k) * 1.0471976, a1 = a0 + 1.0471976, am = a0 + 0.5235988, ms = sin(am); if ((ms >= 0.0) != fr) continue;
        vec2 c0 = vec2(cos(a0), sin(a0)), c1 = vec2(cos(a1), sin(a1)), t0 = vec2(0.3 * c0.x, -0.45 + 0.072 * c0.y), t1 = vec2(0.3 * c1.x, -0.45 + 0.072 * c1.y), e0 = vec2(0.5 * c0.x, 0.12 * c0.y), e1 = vec2(0.5 * c1.x, 0.12 * c1.y);
        vec2 b0 = vec2(rbo * c0.x, yB + rbo * ks * c0.y), b1 = vec2(rbo * c1.x, yB + rbo * ks * c1.y); float lt = 0.5 + 0.5 * cos(am - 2.2708); vec3 tg = vec3(-ms, 0.0, cos(am));
        vec2 st = lmIB(q, t0, t1, e1, e0); float cu = smoothstep(-0.007, 0.007, min(min(st.x, 1.0 - st.x) * length(mix(t1 - t0, e1 - e0, st.y)), min(st.y, 1.0 - st.y) * length(mix(e0 - t0, e1 - t1, st.x))));
        if (aBody > 0.01 && cu > 0.0) {
          if (fr) { vec3 n = normalize(vec3(cos(am), -0.385, ms) - tg * (st.x - 0.5) * 0.7 + vec3(0.0, (st.y - 0.5) * 0.45, 0.0)); float df = max(dot(n, Ld), 0.0), spc = pow(max(dot(n, Hv), 0.0), 26.0);
            float rib = smoothstep(0.0, 0.2, min(st.x, 1.0 - st.x)) * smoothstep(0.0, 0.16, st.y) * smoothstep(0.0, 0.14, 1.0 - st.y), tr = gl * fk * (0.52 + 0.9 * gc) * (0.5 + 0.5 * rib) * (0.92 + 0.08 * n2(vec2(st.x * 30.0, st.y * 44.0) + sd));
            vec3 c = mix(DP * 0.62, RO, smoothstep(0.0, 0.45, tr)); c = mix(c, mix(RO, BL, 0.55), smoothstep(0.45, 0.9, tr)); c = mix(c, BL, smoothstep(0.9, 1.3, tr)); c = c * (0.78 + 0.22 * df) + mix(DP, BL, lt * 0.7) * df * 0.12 + PE * spc * 0.4; float al = (mix(0.88, 0.64, gc) + 0.06 * lt) * cu;
            float hv = smoothstep(tier > 1.5 ? 0.25 : 0.6, tier > 1.5 ? 0.45 : 0.8, ms);
            if (hv > 0.0) { float hs = tier > 1.5 ? 0.63 : 0.58, dh = hsd(vec2((st.x - 0.5) / hs * 1.2, (0.5 - st.y) / (hs * 0.81) * 1.1 + 0.55)), hin = 1.0 - smoothstep(-0.02, 0.03, dh);   /* (a heart cut in the silk: the light comes through it) */
              c = mix(c, mix(BL, PE, 0.3 + 0.6 * gl), hin * hv * (0.45 + 0.55 * gl)); al = mix(al, 0.97 * cu, hin * hv); c = mix(c, DE, exp(-sq((dh - 0.025) / 0.03)) * 0.6 * hv); if (tier > 1.5) c += PE * exp(-sq((dh - 0.11) / 0.03)) * 0.5 * gl * hv; }
            A = lmO(A, min(c, vec3(1.0)), al * aBody); }
          else A = lmO(A, mix(DE, RO, 0.25 + 0.3 * gl * gc), 0.55 * aBody * cu); }
        vec2 sp = lmIB(q, e0, e1, b1, b0); float sg = 0.044 * (1.0 - 0.5 * op) / max(abs(0.5 * (b0.y + b1.y - e0.y - e1.y)), 0.06), sb = 1.0 + sg * 4.0 * sp.x * (1.0 - sp.x);
        float W = length(mix(e1 - e0, b1 - b0, sp.y)), Hh = length(mix(b0 - e0, b1 - e1, sp.x)), de = min(min(sp.x, 1.0 - sp.x) * W, min(sp.y, sb - sp.y) * Hh), cp = smoothstep(-0.007, 0.007, de);
        if (aPet > 0.01 && cp > 0.0) { vec3 c; float al;
          if (fr) { vec3 n = normalize(vec3(cos(am), mix(0.433, -0.69, op), ms) - tg * (sp.x - 0.5) * 0.6); float df = max(dot(n, Ld), 0.0), spc = pow(max(dot(n, Hv), 0.0), 26.0), rib = smoothstep(0.0, 0.2, min(sp.x, 1.0 - sp.x)) * smoothstep(0.0, 0.14, sp.y);
            float tr = gl * fk * (0.38 + 0.8 * gc + 0.4 * op * (0.4 + 0.6 * sp.y)) * (0.55 + 0.45 * rib);
            c = mix(DP * 0.62, RO, smoothstep(0.0, 0.45, tr)); c = mix(c, mix(RO, BL, 0.55), smoothstep(0.45, 0.9, tr)); c = mix(c, BL, smoothstep(0.9, 1.3, tr)); c = c * (0.78 + 0.22 * df) + mix(DP, BL, lt * 0.7 * (1.0 - 0.3 * op)) * df * 0.12 + PE * spc * 0.35; al = 0.74 + 0.1 * lt;
            if (tier > 1.5 && ms > 0.4) { float dh = hsd(vec2((sp.x - 0.5) / 0.34 * 1.2, (0.5 - sp.y) / 0.3 * 1.1 + 0.55)); c = mix(c, BL * (0.7 + 0.4 * gl), (1.0 - smoothstep(-0.02, 0.03, dh)) * smoothstep(0.4, 0.6, ms) * gl); } }
          else { c = mix(DE, RO, 0.2 + 0.3 * gl * min(gc + op, 1.0)); al = 0.45; }
          c = mix(c, fr ? mix(RD, RG, 0.55) : RD * 0.8, (1.0 - smoothstep(0.012, 0.024, de)) * (fr ? 0.9 : 0.45)); A = lmO(A, min(c, vec3(1.0)), al * aPet * cp); } }   /* (its rose-gold piping) */
      // the rods (each corner from the top ring down to the equator) and the two rings: rounded rose-gold, the back ones dim behind the light
      float bw = 0.034, cov = 0.0; vec3 bn = vec3(0.0, 0.0, 1.0);
      for (int k = 0; k < 6; k++) { float a0 = spin + float(k) * 1.0471976, s0 = sin(a0); if ((s0 > -0.05) != fr) continue;
        vec2 ta = vec2(0.3 * cos(a0), -0.45 + 0.072 * s0), ba = vec2(0.5 * cos(a0), 0.12 * s0) - ta, pa = q - ta, dv = pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); float d = length(dv), cv = 1.0 - smoothstep(bw - 0.01, bw + 0.006, d);
        if (cv > cov) { cov = cv; vec2 nn = dv / max(d, 1e-4) * clamp(d / bw, 0.0, 1.0); bn = vec3(nn, sqrt(max(0.0, 1.0 - dot(nn, nn)))); } }
      for (int k = 0; k < 2; k++) { float R = k == 0 ? 0.3 : 0.5, y0 = k == 0 ? -0.45 : 0.0; if ((q.y >= y0) != fr) continue; vec2 e = vec2(q.x / R, (q.y - y0) / (0.24 * R)); float le = length(e);
        vec2 gg = vec2(e.x / R, e.y / (0.24 * R)) / max(le, 1e-4); float d = abs(le - 1.0) / max(length(gg), 1e-4), cv = 1.0 - smoothstep(bw - 0.01, bw + 0.006, d);
        if (cv > cov) { cov = cv; vec2 nn = normalize(gg + 1e-5) * sign(le - 1.0) * clamp(d / bw, 0.0, 1.0); bn = vec3(nn, sqrt(max(0.0, 1.0 - dot(nn, nn)))); } }
      if (cov > 0.0) A = lmO(A, fr ? min(lmMt(bn, Ld, Hv) * mix(0.45, 1.0, smoothstep(0.0, 0.55, bn.z)) + RO * 0.15 * gl * (1.0 - bn.z), vec3(1.0)) : mix(RD, RO, 0.35) * 0.75, cov * aBody * (fr ? 1.0 : 0.45)); }
    if (aCap > 0.01) { // the cap: a lacquered dome on a rose-gold rim, its knob, the loop it hangs from
      float X = p.x / 0.336, s2 = max(0.0, 1.0 - X * X), yTop = -0.45 - 0.3125 * pow(s2, 0.55), yBot = -0.45 + 0.081 * sqrt(s2);
      float m = smoothstep(yTop - 0.008, yTop + 0.01, p.y) * (1.0 - smoothstep(yBot - 0.01, yBot + 0.006, p.y)) * (1.0 - smoothstep(0.985, 1.02, abs(X)));
      if (m > 0.0) { float Y = (p.y + 0.45) / 0.3125; bool dome = p.y < -0.462; vec3 c;
        if (dome) { vec3 n = normalize(vec3(X * 0.95, Y * 0.85, sqrt(max(0.03, 1.0 - X * X * 0.9 - Y * Y * 0.72)))); float df = max(dot(n, Ld), 0.0), spc = pow(max(dot(n, Hv), 0.0), 48.0);
          c = mix(DE * 0.65, DP, 0.25 + 0.75 * df) + BL * smoothstep(-0.2, 0.6, -n.y) * 0.16 * (1.0 - 0.5 * df) + PE * spc * 0.45 + BL * exp(-sq((n.x + 0.42) / 0.2) - sq((n.y + 0.4) / 0.32)) * 0.4 + RO * 0.22 * gl * sq(1.0 - n.z);
          c = mix(c, lmMt(n, Ld, Hv), exp(-sq((p.y + 0.49) / 0.014)) * 0.85); c = mix(c, RD * 0.6, exp(-sq((p.y - yTop) / 0.012)) * 0.5); }
        else c = lmMt(normalize(vec3(X * 0.85, 0.45, sqrt(max(0.05, 1.0 - X * X * 0.72)))), Ld, Hv);
        A = lmO(A, min(c, vec3(1.0)), m * aCap); }
      float ld = (length(p - vec2(0.0, -0.85)) - 0.07) / 0.022; if (abs(ld) < 1.3) { vec2 dr = normalize(p - vec2(0.0, -0.85) + 1e-5) * clamp(ld, -1.0, 1.0); A = lmO(A, min(lmMt(vec3(dr, sqrt(max(0.0, 1.0 - dot(dr, dr)))), Ld, Hv), vec3(1.0)), (1.0 - smoothstep(0.75, 1.25, abs(ld))) * aCap); }
      vec2 kq = (p - vec2(0.0, -0.7625)) / 0.05; float kr = length(kq); if (kr < 1.2) A = lmO(A, min(lmMt(vec3(kq * min(1.0, 1.0 / max(kr, 1e-3)) * min(kr, 1.0), sqrt(max(0.0, 1.0 - kr * kr))), Ld, Hv), vec3(1.0)), (1.0 - smoothstep(0.85, 1.15, kr)) * aCap); }
    if (aCr > 0.01) { // the crystal's thread, the two silk tassels (cords of twisted silk, a rose-gold knot, a tuft of fine threads), the base bead
      A = lmO(A, RG * 0.9, (1.0 - smoothstep(0.008, 0.016, lmSeg(p, vec2(0.0, bY), vec2(0.0, bY + 0.175)))) * aCr * 0.9);
      for (int s = 0; s < 2; s++) { float sg = s == 0 ? -1.0 : 1.0, x0 = sg * 0.255, sww = sw + sg * 0.12; vec2 pp = vec2(x0, bY), pv = pp;
        for (int j = 1; j <= 4; j++) { float fj = float(j) / 4.0, an = sww * fj, hw = 0.5 * (0.075 - float(j) * 0.013); vec2 nq = vec2(x0 + sin(an) * 0.6875 * fj, bY + cos(an) * 0.625 * fj), bb = nq - pp, pa = p - pp;
          float h = clamp(dot(pa, bb) / max(dot(bb, bb), 1e-6), 0.0, 1.0), d = length(pa - bb * h), cv = 1.0 - smoothstep(hw - 0.006, hw + 0.006, d);
          if (cv > 0.0) { float x = clamp(d / hw, 0.0, 1.0) * sign(bb.x * pa.y - bb.y * pa.x), al = dot(pa, bb) / max(length(bb), 1e-4), tw = 0.5 + 0.5 * sin(al * 150.0 + x * 2.6);
            A = lmO(A, min((j < 3 ? DP : RO) * (0.5 + 0.6 * sqrt(max(0.0, 1.0 - x * x))) * (0.82 + 0.18 * tw) + PE * pow(max(0.0, 1.0 - abs(x + 0.4)), 6.0) * 0.3, vec3(1.0)), cv * aCr); }
          pv = pp; pp = nq; }
        vec2 dr = normalize(pp - pv + 1e-5), pr = vec2(-dr.y, dr.x), lq = p - pp; float v = dot(lq, dr) / 0.15, x = dot(lq, pr) / (0.016 + 0.03 * clamp(v, 0.0, 1.0));
        float tf = (1.0 - smoothstep(0.75, 1.05, abs(x))) * smoothstep(-0.02, 0.06, v) * (1.0 - smoothstep(0.8, 1.0, v)), th = 0.6 + 0.4 * sin(x * 9.0 + v * 2.0 + sd);
        A = lmO(A, mix(RO, BL, clamp(v, 0.0, 1.0)) * th * (0.7 + 0.3 * sqrt(max(0.0, 1.0 - x * x))), tf * aCr);
        vec2 kq = (p - pp) / 0.024; float kr = length(kq); if (kr < 1.2) A = lmO(A, min(lmMt(vec3(kq * min(kr, 1.0) / max(kr, 1e-3), sqrt(max(0.0, 1.0 - kr * kr))), Ld, Hv), vec3(1.0)), (1.0 - smoothstep(0.8, 1.15, kr)) * aCr); }
      vec2 kq = (p - vec2(0.0, bY)) / 0.04; float kr = length(kq); if (kr < 1.2) A = lmO(A, min(lmMt(vec3(kq * min(kr, 1.0) / max(kr, 1e-3), sqrt(max(0.0, 1.0 - kr * kr))), Ld, Hv), vec3(1.0)), (1.0 - smoothstep(0.85, 1.12, kr)) * aCr); }
    gl_FragColor = A * v_c.a; }
  else if (v_k > 68.5 && v_k < 69.5) { // (v412 LM, Love Mirrors) a mirror (solid): its 2D design (20k4l frameSpr) as a polished object. An arched mirror in a
    // moulded pink lacquer frame lit from the upper left (a lip, a cove, a raised rose-gold wire, a round outer bead; a second wire and pearl beads at
    // Adept, rose-gold hearts at Celestial) and a silvered face reflecting a room of light (a pearl ceiling, arched windows, a rose floor) that shifts as
    // it turns (yaw) and tilts down, a specular sweep crossing it, fresnel brightening as it turns away, a fine bevel at the face's edge, a soft inner
    // shade; faint hearts drifting in the reflection, its suspended heart of light, the lance's ripple. uv: its sprite (96 x 176) about its centre.
    // v_q.x mode + 10 x tier (0 the mirror, 1 its thickness swept back by v_q.y sprite px, 2 / 3 its left / right half, 4 a soft shadow on the floor);
    // v_q.y 4 x round(100 x its heart's size) + 2 + yaw; v_q.z 16 x round(100 x its heart's light) + 2 x seed + tilt; v_c: its heart (0..1), a flash, the ripple (0 none)
    float tier = floor(v_q.x / 10.0 + 0.01), md = v_q.x - tier * 10.0, a = 0.0; vec3 c = vec3(0.0);
    vec3 PE = vec3(1.0, 0.941, 0.969), BL = vec3(1.0, 0.718, 0.835), RO = vec3(1.0, 0.412, 0.706), DP = vec3(0.851, 0.294, 0.569), DE = vec3(0.561, 0.176, 0.451), RG = vec3(0.91, 0.686, 0.722), LV = vec3(0.847, 0.706, 1.0);
    if (md > 3.5) { float e = 1.0 - smoothstep(0.0, 1.0, r); a = e * e * 0.6; c = vec3(0.15, 0.04, 0.13); }
    else if (md > 0.5 && md < 1.5) { float off = v_q.y, hw = 48.0 + abs(off) * 0.5; vec2 p = vec2(u.x * hw + off * 0.5, u.y * 88.0); float d = lmAr(vec2(p.x - clamp(p.x, min(off, 0.0), max(off, 0.0)), p.y), 42.0, 84.0), w = clamp(p.x / (abs(off) > 0.01 ? off : 0.01), 0.0, 1.0);
      a = 1.0 - smoothstep(-0.8, 0.8, d); c = mix(DP * 0.8, DE * 0.45, w) * (0.75 + 0.25 * smoothstep(84.0, -84.0, p.y)) + RG * 0.35 * exp(-sq(d / 1.3)) * (1.0 - w); }
    else { float gi = floor(v_q.y / 4.0), yaw = v_q.y - gi * 4.0 - 2.0, grow = gi / 100.0, bi = floor(v_q.z / 16.0), rs = v_q.z - bi * 16.0, sd = floor(rs / 2.0), tilt = clamp((rs - sd * 2.0) / 0.999, 0.0, 1.0), hb = bi / 100.0;
      vec2 p = vec2(u.x * 48.0, u.y * 88.0); float dO = lmAr(p, 42.0, 84.0), dI = lmAr(p, 29.0, 71.0);
      a = 1.0 - smoothstep(-0.7, 0.7, dO); if (md > 1.5) a *= md < 2.5 ? 1.0 - smoothstep(-0.5, 0.5, p.x) : smoothstep(-0.5, 0.5, p.x);
      float ya = yaw + 0.07 * sin(u_t * 0.6 + sd * 1.9), cy = cos(ya), sy = -sin(ya), ta = tilt * 0.68, ct = cos(ta), st = sin(ta); vec3 Ld = normalize(vec3(-0.5, -0.62, 0.6)), Hv = normalize(Ld + vec3(0.0, 0.0, 1.0));
      vec2 gI = vec2(lmAr(p + vec2(0.6, 0.0), 29.0, 71.0) - lmAr(p - vec2(0.6, 0.0), 29.0, 71.0), lmAr(p + vec2(0.0, 0.6), 29.0, 71.0) - lmAr(p - vec2(0.0, 0.6), 29.0, 71.0)); gI /= max(length(gI), 1e-4);
      vec3 cf = vec3(0.0), cm = vec3(0.0);
      if (dI > -1.0) { // the frame
        float fw = clamp(dI / max(dI - dO, 0.01), 0.0, 1.0), dh = (lmFh(fw + 0.02) - lmFh(fw - 0.02)) / 0.04; vec3 n = lmRt(normalize(vec3(-gI * dh * 0.3, 1.0)), cy, sy, ct, st);
        float df = max(dot(n, Ld), 0.0), spc = pow(max(dot(n, Hv), 0.0), 40.0), gk = clamp((p.x / 42.0 + p.y / 84.0) * 0.5 + 0.5, 0.0, 1.0);
        vec3 base = mix(BL, RO, smoothstep(0.0, 0.36, gk)); base = mix(base, DP, smoothstep(0.36, 0.8, gk)); base = mix(base, mix(DP, DE, 0.5), smoothstep(0.8, 1.0, gk));
        cf = base * (0.58 + 0.62 * df) + PE * spc * 0.8 + BL * sq(1.0 - n.z) * 0.25;
        float dw = lmAr(p, 37.5, 79.5), wv = 1.0 - smoothstep(0.75, 1.15, abs(dw)); if (wv > 0.0) cf = mix(cf, lmMt(lmRt(vec3(gI * clamp(dw / 0.95, -1.0, 1.0), sqrt(max(0.0, 1.0 - sq(dw / 0.95)))), cy, sy, ct, st), Ld, Hv), wv);
        if (tier > 1.5) { float d2 = lmAr(p, 35.2, 77.2), w2 = 1.0 - smoothstep(0.35, 0.65, abs(d2)); if (w2 > 0.0) cf = mix(cf, lmMt(lmRt(vec3(gI * clamp(d2 / 0.5, -1.0, 1.0), sqrt(max(0.0, 1.0 - sq(d2 / 0.5)))), cy, sy, ct, st), Ld, Hv) * 0.9, w2 * 0.85);
          float an = atan(p.y + 42.0, p.x), bi2 = clamp(floor((an + 3.1415927) / 0.3926991 + 0.5), 1.0, 7.0), ba = -3.1415927 + bi2 * 0.3926991; vec2 bp = vec2(cos(ba), sin(ba)) * 39.6 + vec2(0.0, -42.0);
          vec2 bs = vec2(sign(p.x) * 39.6, -30.0 + 16.0 * clamp(floor((p.y + 30.0) / 16.0 + 0.5), 0.0, 5.0)); if (p.y > -42.0 || length(p - bs) < length(p - bp)) bp = bs;
          vec2 bq = (p - bp) / 1.9; float br = length(bq); if (br < 1.3) { vec3 nb = lmRt(vec3(bq * min(br, 1.0) / max(br, 1e-3), sqrt(max(0.0, 1.0 - br * br))), cy, sy, ct, st);
            vec3 pc = PE * (0.62 + 0.42 * max(dot(nb, Ld), 0.0)) + vec3(1.0) * pow(max(dot(nb, Hv), 0.0), 50.0) * 0.9 + LV * sq(1.0 - nb.z) * 0.25; pc = mix(pc, vec3(0.62, 0.38, 0.42), exp(-sq((br - 1.0) / 0.18)) * 0.4); cf = mix(cf, pc, 1.0 - smoothstep(1.0, 1.25, br)); } }
        if (tier > 2.5) { vec2 hq = vec2((p.x - sign(p.x) * 38.0) / 8.4, (13.4 - p.y) / 8.4); float d3 = hsd(hq) * 8.4; if (d3 < 1.5) { vec2 g3 = vec2(hsd(hq + vec2(0.02, 0.0)) - hsd(hq - vec2(0.02, 0.0)), hsd(hq + vec2(0.0, 0.02)) - hsd(hq - vec2(0.0, 0.02))); g3 = vec2(g3.x, -g3.y) / max(length(g3), 1e-4);
            float e3 = clamp(-d3 / 3.0, 0.0, 1.0); vec3 hc = lmMt(lmRt(normalize(vec3(g3 * (1.0 - e3) * 1.4, 0.5 + e3)), cy, sy, ct, st), Ld, Hv); hc = mix(hc, DE * 0.8, exp(-sq(d3 / 0.6)) * 0.8); hc = mix(hc, PE, (1.0 - smoothstep(1.0, 1.6, length(p - vec2(sign(p.x) * 38.0 - 1.6, 6.8)))) * 0.9);
            cf = mix(cf, hc, 1.0 - smoothstep(-0.2, 0.6, d3)); } }
        cf = mix(cf, DE * 0.7, exp(-sq(dO / 0.8)) * 0.6); cf = mix(cf, DE * 0.75, exp(-sq(dI / 0.9)) * 0.65); cf += (PE * 0.45 + RO * 0.15) * v_c.g * (0.5 + 0.5 * df); }
      if (dI < 1.0) { // the face: the room of light reflected (its view widening with the face: a near viewer), tinted pink silver, lavender to its foot
        vec3 N = vec3(-sin(ya) * ct, st, cy * ct), V = normalize(vec3(p.x * 0.007, p.y * 0.0055 + 0.08, -1.0)), R = reflect(V, N); float el = -R.y, az = atan(R.x, R.z) + sd * 0.83;
        float wx = abs(fract(az / 0.9 + 0.5) - 0.5) * 0.9, wt = 0.34 + 0.09 * sqrt(max(0.0, 1.0 - sq(wx / 0.14)));
        vec3 sky = mix(vec3(1.0, 0.86, 0.93), vec3(1.0, 0.98, 1.0), smoothstep(0.0, 0.45, el)), flr = mix(vec3(0.95, 0.74, 0.9), vec3(0.8, 0.44, 0.7), smoothstep(0.0, 0.45, -el));
        cm = mix(flr, sky, smoothstep(-0.03, 0.03, el)) + LV * exp(-sq(el / 0.045)) * 0.22 + RO * exp(-sq((el + 0.17) / 0.04)) * 0.3 * (0.6 + 0.4 * sin(az * 3.0 + u_t));
        float win = (1.0 - smoothstep(0.125, 0.145, wx)) * smoothstep(0.05, 0.07, el) * (1.0 - smoothstep(wt - 0.015, wt, el)), mul = max(1.0 - smoothstep(0.006, 0.012, wx), 1.0 - smoothstep(0.005, 0.01, abs(el - 0.2)));
        cm = mix(cm, mix(vec3(1.0, 0.99, 1.0), vec3(0.95, 0.8, 0.9), mul * 0.85), win * 0.8);
        cm *= vec3(0.97, 0.9, 0.95); cm = mix(cm, cm * mix(vec3(1.0), LV, 0.6), smoothstep(5.0, 71.0, p.y) * 0.5);
        for (int k = 1; k <= 3; k++) { float fq = float(k); if (fq > (tier > 1.5 ? 3.5 : 1.5)) break; vec2 o = vec2(sin(u_t * 0.9 + sd * 1.3 + fq * 2.0) * 11.5 * fq, -7.0 * fq + cos(u_t * 0.7 + fq) * 3.5); float kk = 45.0 * (0.95 - 0.15 * fq) / 1.2, d4 = hsd(vec2((p.x - o.x) / kk, 0.55 - (p.y - o.y) / kk)) * kk;
          cm = mix(cm, mod(fq, 2.0) > 0.5 ? LV : BL, (1.0 - smoothstep(-5.0, 3.0, d4)) * (0.34 - 0.07 * fq) * 1.2); }
        cm = mix(cm, PE, (1.0 - abs(dot(V, N))) * 0.6);   /* (fresnel: whiter as it turns away) */
        float sx = (fract((u_t * 0.45 + sd * 0.37) / 1.6) * 1.6 - 0.8) * 134.0, xr = (p.x - sx) * 0.9 + p.y * 0.435; cm += PE * (exp(-sq(xr / 10.0)) * 0.42 + exp(-sq((xr - 15.0) / 2.2)) * 0.3);
        if (md < 0.5 && v_c.r > 0.01) { float kk = 45.0 * grow / 1.2; vec2 hp = vec2(p.x / kk, 0.55 - p.y / kk); float d5 = hsd(hp), rc = length(hp - vec2(-0.07, 0.64));   /* (its suspended heart of light, glossy, in the glass) */
          vec3 hc = mix(PE, BL, smoothstep(0.0, 0.22, rc)); hc = mix(hc, RO, smoothstep(0.2, 0.55, rc)); hc = mix(hc, DP, smoothstep(0.52, 0.85, rc)); hc = hc * (0.8 + 0.45 * hb) + PE * exp(-sq(length(hp - vec2(-0.27, 0.8)) / 0.09)) * 0.7;
          cm = mix(cm, RO, exp(-max(d5, 0.0) / 0.22) * step(0.0, d5) * 0.4 * v_c.r * (0.6 + 0.6 * hb)); cm = mix(cm, min(hc, vec3(1.0)), (1.0 - smoothstep(-0.02, 0.02, d5)) * (0.35 + 0.65 * v_c.r)); }
        if (md < 0.5 && v_c.b > 0.01) { float rp = v_c.b, kk = 45.0 * 1.15 * (0.5 + 1.4 * rp) / 1.2, d6 = hsd(vec2(p.x / kk, 0.55 - p.y / kk)) * kk, rr = length(p / vec2(1.0, 1.3)) - 96.0 * (0.2 + 0.6 * rp);
          cm += (PE * exp(-sq(d6 / 1.4)) * 0.8 + RO * exp(-sq(d6 / 4.5)) * 0.35 + PE * exp(-sq(rr / 1.2)) * 0.6) * (1.0 - rp); }
        cm *= 1.0 - 0.32 * exp(min(dI, 0.0) / 4.5); float bv = smoothstep(-3.0, -1.6, dI) * (1.0 - smoothstep(-0.9, -0.2, dI)), bl = dot(-gI, vec2(-0.63, -0.78)); cm += PE * bv * max(bl, 0.0) * 0.75 - cm * bv * max(-bl, 0.0) * 0.25; }
      c = mix(cf, cm, 1.0 - smoothstep(-0.5, 0.5, dI)); }
    a *= v_c.a; gl_FragColor = vec4(min(c, vec3(1.0)) * a, a); }
  else if (v_k > 63.5 && v_k < 66.5) { // (v412 SA) satin ribbons, each ONE continuous strip (Q.satin): 64 its body (solid), 65 the light along its edges (added); 66 a soft contact shadow (solid, a quad)
    // a strip's vertex: uv (arc length along, signed px across), v_q (its twist, its half width px, its direction on screen), v_c (flash, pale edges or glow reach px, palette + trim, alpha)
    if (v_k > 65.5) { float a = v_c.a * exp(-r * r * 2.8) * (1.0 - smoothstep(0.7, 1.0, r)); gl_FragColor = vec4(v_c.rgb * a, a); }
    else { float hw = max(v_q.y, 0.05), ed = hw - abs(v_uv.y), s = clamp(v_uv.y / hw, -1.0, 1.0), pal = floor(v_c.b + 0.01), trim = v_c.b - pal, ar = v_uv.x;
      // the cross-section bows gently and rolls in slow soft folds along the ribbon: the normal's turn about the ribbon at this pixel; the face
      // shown flips where the twist turns it edge-on (a soft crease there), the underside lit by the reversed normal
      float ph = v_q.x + 0.9 * s + 0.1 * sin(ar * 0.8 - s * 1.2 + pal * 1.7) + 0.05 * sin(ar * 1.9 + s * 1.6), cf = cos(v_q.x + 0.3 * s), face = smoothstep(-0.07, 0.07, cf);
      vec3 T = vec3(cos(v_q.z), sin(v_q.z), 0.0), N = vec3(-T.y * sin(ph), T.x * sin(ph), cos(ph)), LD = vec3(-0.6, -0.62, 0.5), HV = normalize(LD + vec3(0.0, 0.0, 1.0)), hp = HV - T * dot(HV, T);
      float hl = length(hp), an = hl * hl * hl, dT = dot(N, LD), hT = dot(N, hp) / max(hl, 0.001);   /* (fibres along the ribbon: anisotropic, its sheen a band across it where the twist faces the light, dimmer where it runs toward the light) */
      float bS = an * pow(max(hT, 0.0), 10.0), sS = an * pow(max(hT, 0.0), 34.0), bB = an * pow(max(-hT, 0.0), 6.0);   /* (a broad soft sheen with a brighter core: satin, never a razor line) */
      float lift = pal < 0.5 ? 0.08 : 0.0;   /* (Eternal Light's satin is a ribbon of light: lifted) */
      vec3 cT = satTop(pal, 0.16 + lift + 0.56 * max(dT, 0.0) + 0.08 * dT + 0.3 * bS) + vec3(1.0, 0.84, 0.93) * (0.3 * sS + 0.05 * bS);
      vec3 cB = satBack(pal, 0.12 + lift * 2.0 + 0.6 * max(-dT, 0.0) + 0.12 * bB);   /* (the back is matte) */
      vec3 c = mix(cB, cT, face) * (1.0 - 0.22 * exp(-cf * cf * 60.0));
      float eg = (1.0 - smoothstep(0.0, 0.8 + hw * 0.1, ed)) * smoothstep(0.5, 3.0, hw); c = mix(c, vec3(1.0, 0.95, 0.98), v_c.g * eg * mix(0.25, 0.6, face) * (0.6 + 0.5 * max(dot(N * sign(cf), LD), 0.0)));   // pale selvedges
      if (pal < 0.5) c = mix(c, vec3(1.0, 0.94, 0.97), trim * exp(-s * s / 0.02) * mix(0.35, 0.9, face));   // (Eternal Light) a pearl centre stripe
      else c = mix(c, vec3(0.91, 0.69, 0.72), trim * exp(-sq((abs(s) - 0.55) * hw / 0.9)) * face * 0.8);   // rose-gold trim lines
      c += v_c.r * 0.4 * vec3(1.0, 0.9, 0.96);
      if (v_k < 64.5) { float a = v_c.a * smoothstep(-0.5, 0.5, ed); gl_FragColor = vec4(min(c, vec3(1.0)) * a, a); }
      else { float gw = max(v_c.g, 0.5); vec3 gc = pal > 1.5 && pal < 2.5 ? vec3(1.0, 0.75, 0.88) : vec3(1.0, 0.36, 0.75);
        float e2 = max(ed, 0.0); vec3 L = (gc * 0.45 * exp(-e2 / gw) + vec3(1.0, 0.92, 0.97) * 0.7 * exp(-sq(e2 - 0.6) / 0.6) * (0.4 + 0.6 * face)) * smoothstep(-0.5, 0.5, ed) * (1.0 + v_c.r) * v_c.a * smoothstep(1.5, 3.0 + 3.0 * gw, hw);   /* (inside its edges only, so its folds never stack; a narrow stretch keeps its colour) */ L = min(L, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); } } }
  else if (v_k > 52.5 && v_k < 58.5 && (v_k < 54.5 || v_k > 55.5)) { // (v404 DK) Dark's solids: 53 void smoke, 54 a cut's body, 56 a sphere of darkness, 57 a rift, 58 a crystal shard
    vec3 c = vec3(0.0); float a = 0.0;
    if (v_k < 53.5) { // void smoke: billowing violet-black, curling, a violet rim where it thins (v_q.x), crimson embers deep in it (v_q.z); v_q.y seed
      vec2 w = u + 0.28 * vec2(fbm(u * 1.6 + vec2(v_q.y, t * 0.22)) - 0.5, fbm(u * 1.6 + vec2(v_q.y + 4.1, -t * 0.27)) - 0.5); float rr = length(w), f = fbm(w * 2.3 + vec2(v_q.y * 3.1, v_q.y - t * 0.38)), g = fbm(w * 5.2 + vec2(-t * 0.5, v_q.y * 2.0));
      float d = clamp((1.0 - rr * rr) * (0.25 + 1.5 * f * f) - 0.14, 0.0, 1.0) * (1.0 - smoothstep(0.75, 1.0, r)) * (0.75 + 0.5 * g), rim = smoothstep(0.0, 0.08, d) * (1.0 - smoothstep(0.08, 0.3, d));
      c = mix(col * 0.4, col, smoothstep(-0.6, 0.6, -u.y + f * 0.6)) * (0.7 + 0.55 * g) + vec3(0.55, 0.3, 0.95) * rim * v_q.x * (0.45 + 0.55 * g) + vec3(0.85, 0.08, 0.25) * v_q.z * smoothstep(0.55, 0.85, g) * smoothstep(0.3, 0.7, d);
      a = smoothstep(0.0, 0.55, d) * 0.9; }
    else if (v_k < 54.5) { // a cut's crescent body: translucent indigo-black, densest at the sharp outer edge, its inner side breaking into smoke; v_q.x span, v_q.y its strength at the tail, v_q.z thickness
      vec3 B = dcr(u, v_q.x, v_q.z); float d = B.x, v = clamp(B.y, 0.0, 1.0), sl = atan(u.y, u.x) * r, f = fbm(vec2(sl * 3.0 + t * 1.4, d * 2.2 + v_q.x * 3.0)), lim = 1.0 + 0.4 * (f - 0.5) + 0.2 * v, e = clamp(1.0 - d, 0.0, 1.0);
      a = (0.26 + 0.5 * pow(e, 1.4)) * (0.7 + 0.5 * f) * (1.0 - smoothstep(lim - 0.55, lim, d)) * smoothstep(-0.05, 0.02, d) * mix(1.0, v_q.y, v) * B.z;
      c = mix(vec3(0.04, 0.015, 0.09), vec3(0.3, 0.11, 0.52), pow(e, 1.6)); }
    else if (v_k < 56.5) { // a sphere of darkness: a turning globe of void, violet currents swirling in it, a violet limb, fissures of light opening
      // as it strains (v_q.x 0..1); v_q.y seed; v_q.z 1: a dome (its lower half below the floor)
      a = 1.0 - smoothstep(0.9, 1.0, r); vec3 n = vec3(u, sqrt(max(0.0, 1.0 - r * r))); float ang = t * 0.9 + v_q.y, ca = cos(ang), sa = sin(ang); vec3 p = vec3(n.x * ca + n.z * sa, n.y, -n.x * sa + n.z * ca);
      vec2 q = vec2(fbm3(p * 2.0 + vec3(0.0, t * 0.4, v_q.y)), fbm3(p * 2.0 + vec3(4.3, -t * 0.3, 1.7)));
      float f = fbm3(p * 3.0 + vec3(q * 2.5, t * 0.2)), sw = smoothstep(0.45, 0.8, f), lit = clamp(dot(n, vec3(-0.45, -0.6, 0.66)), 0.0, 1.0), fres = pow(1.0 - n.z, 2.4);
      float rg = 1.0 - abs(fbm3(p * 3.4 + vec3(q * 1.2, v_q.y)) * 2.0 - 1.0), rg2 = 1.0 - abs(fbm3(p * 7.0 - vec3(q * 0.8, v_q.y)) * 2.0 - 1.0), fis = (smoothstep(0.93 - 0.08 * v_q.x, 0.985, rg) + 0.35 * smoothstep(0.95 - 0.06 * v_q.x, 0.99, rg2)) * min(1.0, v_q.x * 1.6);
      c = mix(vec3(0.02, 0.012, 0.045), vec3(0.13, 0.055, 0.24), lit * 0.8 + sw * 0.5) + vec3(0.43, 0.16, 0.66) * sw * 0.35 * (1.0 - fres);
      c += vec3(0.65, 0.36, 1.0) * fres * 0.95 + vec3(0.82, 0.09, 0.25) * pow(1.0 - n.z, 6.0) * 0.5 + vec3(0.92, 0.85, 1.0) * pow(lit, 30.0) * 0.25 + mix(vec3(1.0, 0.25, 0.45), vec3(1.0, 0.9, 1.0), clamp(fis - 0.5, 0.0, 1.0)) * fis * 1.3 + vec3(0.65, 0.36, 1.0) * exp(-sq((rg - 0.9) / 0.05)) * v_q.x * 0.35;
      if (v_q.z > 0.5) a *= 1.0 - smoothstep(-0.02, 0.06, u.y); }
    else if (v_k < 57.5) { // a rift torn in the air (uv.y along it, uv.x across): a black slit between ragged lips lit violet from within, a violet
      // haze round it; v_q.x its opening 0..1, v_q.y seed
      float y = u.y, f = fbm(vec2(y * 3.0 + v_q.y, t * 0.8)), g = fbm(vec2(y * 7.0 - t * 1.3, u.x * 2.0 + v_q.y)), w = 0.6 * pow(max(0.0, 1.0 - y * y), 0.75) * v_q.x * (0.8 + 0.4 * f), x = abs(u.x + (f - 0.5) * 0.16 * (1.0 - y * y));
      float inner = 1.0 - smoothstep(w * 0.5, w * 0.72, x), lip = exp(-sq((x - w * 0.62) / max(w * 0.2, 0.012))), hz = exp(-max(x - w * 0.6, 0.0) / max(w * 0.7, 0.03)) * (1.0 - inner) * (1.0 - smoothstep(0.7, 1.0, abs(y)));
      c = vec3(0.012, 0.004, 0.03) * inner + vec3(0.62, 0.34, 1.0) * lip * (0.6 + 0.5 * g) + vec3(0.25, 0.1, 0.45) * hz * 0.35; a = clamp(inner + lip * 0.9 + hz * 0.35, 0.0, 1.0) * (1.0 - smoothstep(0.8, 1.0, abs(y))); c = min(c + vec3(0.95, 0.88, 1.0) * pow(lip, 5.0) * 0.5 * a, vec3(1.0)); c /= max(a, 0.001); }
    else { // a shard of black crystal: a faceted kite (its long point up), four facets lit from the upper left (v_q.x turns the light), violet
      // light along its ridges and edges (v_q.z), a glint; v_q.y seed
      float sk = 0.32 + 0.22 * h1(vec2(v_q.y, 1.3)), m = -0.2 + 0.15 * h1(vec2(v_q.y, 7.1)), x = u.x, y = u.y, pr = y < m ? (y + 0.98) / (m + 0.98) : (0.72 - y) / (0.72 - m), e = 1.0 - abs(x) / max(sk * pr, 0.001);
      a = smoothstep(0.0, 0.1, e) * step(-0.98, y) * step(y, 0.72); float la = v_q.x, sx = x < 0.0 ? -1.0 : 1.0; vec3 n = normalize(vec3(sx * 0.62, y < m ? -0.45 : 0.42, 0.66)), Ld = normalize(vec3(-0.5 * cos(la) - 0.3 * sin(la), -0.6 * cos(la) + 0.4 * sin(la), 0.62));
      float df = max(dot(n, Ld), 0.0), sp = pow(max(dot(n, normalize(Ld + vec3(0.0, 0.0, 1.0))), 0.0), 40.0), rid = exp(-sq(x / 0.035)) * 0.6 + exp(-sq((y - m) / 0.04)) * 0.4, ed = exp(-sq(e / 0.14));
      c = vec3(0.035, 0.02, 0.07) + vec3(0.2, 0.12, 0.34) * df * df + vec3(0.95, 0.9, 1.0) * sp * 0.7 + vec3(0.65, 0.36, 1.0) * (rid * 0.35 + ed * 0.6) * (0.35 + v_q.z); }
    a *= v_c.a * pk; gl_FragColor = vec4(min(c, vec3(1.0)) * a, a); }
  else if (v_k > 59.5 && v_k < 63.5) { // (v409 DK2, Umbra Heart; 63 Requiem's portal) 60 its heart of glossy shadow, 61 a pool of liquid shadow, 62 a strand or drop of it (solids)
    vec3 c = vec3(0.0); float a = 0.0; vec3 VI = vec3(0.65, 0.36, 1.0), EN = vec3(0.43, 0.16, 0.66), BD = vec3(0.094, 0.043, 0.18);
    if (v_k < 60.5) { // the heart (its own curve, in heart units: uv x 1.25 about its visual centre), a thick slab turned about the vertical: the
      // near face at v_q.x (heart units), its side band swept back to -v_q.x. v_q.y seed; v_q.z its tier (0..2) + its fissures' base light x 0.9;
      // v_c.rgb: the inner light, the beat's flash, the widening (the end)
      vec2 hp = u * 1.25 + vec2(0.0, 0.295); float nh = v_q.x, sd = v_q.y, tier = floor(v_q.z), crk = fract(v_q.z) / 0.9, inn = v_c.r, fl = v_c.g, wide = v_c.b;
      vec3 F = uhd(hp - vec2(nh, 0.0)); float db = F.x; for (int i = 0; i < 4; i++) db = min(db, uhd(hp - vec2(nh * (-1.0 + 0.5 * float(i)), 0.0)).x);
      float yy = clamp((hp.y + 0.56) / 1.71, 0.0, 1.0); vec3 bc = mix(vec3(0.243, 0.173, 0.322), vec3(0.169, 0.043, 0.271), smoothstep(0.0, 0.3, yy)); bc = mix(bc, BD, smoothstep(0.3, 0.68, yy)); bc = mix(bc, vec3(0.11, 0.043, 0.2), smoothstep(0.68, 0.88, yy)); bc = mix(bc, vec3(0.227, 0.09, 0.392), smoothstep(0.88, 1.0, yy));
      bc *= 0.75 + 0.25 * smoothstep(-0.05, -0.0, -abs(db + 0.03)); bc *= 1.0 - 0.75 * exp(-sq(db / 0.018));   /* (the band: lit on top, a violet bounce from the pool beneath, inked) */
      float ins = -F.x; vec2 q = hp - vec2(nh, 0.0), od = F.yz; float e = clamp(ins / 0.34, 0.0, 1.0), sl = (1.0 - e) / max(sqrt(max(1.0 - sq(1.0 - e), 0.0)), 0.1);
      vec2 g = od * min(sl, 3.5) * 0.55; for (int i = 0; i < 2; i++) { vec2 dq = q - vec2(i == 0 ? -0.46 : 0.46, -0.18); g += dq * 2.2 * exp(-dot(dq, dq) / 0.2) * 0.5; }
      vec3 n = normalize(vec3(g, 1.0)), Ld = normalize(vec3(-0.5 - nh * 1.2, -0.62, 0.6)); float dif = max(dot(n, Ld), 0.0), fres = pow(1.0 - n.z, 1.8);
      vec3 fc = mix(BD * 0.8, vec3(0.44, 0.33, 0.57), pow(dif, 1.7) * 0.9); fc *= 1.0 - 0.55 * smoothstep(-0.2, 1.3, q.x * 0.55 + (q.y - 0.25) * 0.75); fc += vec3(0.17, 0.06, 0.27) * exp(-sq(length((q - vec2(0.0, 0.4)) * vec2(1.0, 1.1)) / 0.55)) * 0.6;
      if (tier > 0.5) { float nc = tier > 1.5 ? 4.0 : 2.0; for (int j = 0; j < 4; j++) { if (float(j) >= nc) break; float dir = mod(float(j), 2.0) > 0.5 ? -1.0 : 1.0, ph = u_t * (0.5 + 0.18 * float(j)) * dir + float(j) * 2.3, y0 = -0.3 + float(j) * 1.1 / nc + 0.06 * sin(u_t * 0.4 + float(j) * 1.7);
          float cy2 = y0 + 0.08 * sin(q.x * 3.1 + ph) + 0.03 * sin(q.x * 7.0 - ph * 1.6), dd = abs(q.y - cy2); fc = mix(fc, vec3(0.2, 0.13, 0.28), exp(-sq(dd / 0.05)) * 0.45 * (1.0 - fres)); fc += EN * exp(-sq(dd / 0.014)) * (0.25 + 0.3 * fl) * (1.0 - fres); } }   /* (Adept: currents under the surface; Celestial: four, crossing) */
      fc += VI * inn * exp(-dot(q - vec2(0.0, 0.32), q - vec2(0.0, 0.32)) / 0.42) * (0.25 + 0.5 * (1.0 - dif)) * 0.7 + EN * inn * 0.12;
      vec2 fq = q * vec2(1.0, 0.9) + vec2(sd * 0.37, sd * 0.61); float rg = 1.0 - abs(fbm(fq * 2.4) * 2.0 - 1.0), rg2 = 1.0 - abs(fbm(fq * 4.6 + 3.7) * 2.0 - 1.0), w = 0.035 + 0.075 * wide;
      float fis = (smoothstep(1.0 - w, 1.0 - w * 0.2, rg) + 0.45 * smoothstep(1.0 - w * 0.7, 1.0 - w * 0.12, rg2)) * smoothstep(0.03, 0.12, ins), hal = smoothstep(1.0 - w * 4.0, 1.0 - w, rg) * smoothstep(0.03, 0.12, ins);
      float bl = 0.0; for (int i = 0; i < 3; i++) { if (float(i) >= (tier > 1.5 ? 3.0 : tier > 0.5 ? 1.0 : 0.0)) break; float yb = -0.6 + fract(u_t * (0.22 + 0.09 * float(i)) + float(i) * 0.37) * 1.9; bl += max(0.0, 1.0 - abs(q.y - yb) / 0.22) * 0.7; }
      float tr = tier > 0.5 ? smoothstep(0.82, 0.97, fract(rg2 * 3.0 + q.x * 0.7 - u_t * 0.6)) * 0.5 : 0.0, br = min(1.7, crk * (0.55 + 0.45 * sin(u_t * 1.7 + q.x * 2.3 + q.y * 1.3 + sd)) + fl * 0.85 + wide * 0.9 + bl + tr * fis);
      fc += EN * hal * br * (0.32 + 0.3 * wide); fc = mix(fc, VI, clamp(fis * br * 0.9, 0.0, 1.0)); fc += vec3(0.85, 0.72, 1.0) * fis * max(br - 0.6, 0.0) * (0.9 + 0.6 * wide);
      vec3 Hh = normalize(Ld + vec3(0.0, 0.0, 1.0)); float nh2 = max(dot(n, Hh), 0.0); fc += vec3(0.96, 0.94, 1.0) * (pow(nh2, 70.0) * 0.95 + pow(nh2, 9.0) * 0.12);
      float shp = q.x * 0.9 + q.y * 0.44 - (nh * 2.5 + 0.12 * sin(u_t * 0.5)); fc += vec3(0.82, 0.68, 1.0) * exp(-sq(shp / 0.22)) * 0.13 * (0.4 + dif);   /* (a sheen sliding over it as it turns) */
      fc += VI * fres * clamp(dot(od, vec2(0.55, 0.83)), 0.0, 1.0) * 0.75 + vec3(0.82, 0.68, 1.0) * fres * clamp(dot(od, vec2(-0.7, -0.7)), 0.0, 1.0) * 0.18;
      fc *= 1.0 - 0.8 * exp(-sq(ins / 0.016)); fc += VI * 0.35 * exp(-sq((ins - 0.03) / 0.012)) * clamp(dot(od, vec2(0.55, 0.83)), 0.0, 1.0);
      float af = smoothstep(-0.008, 0.008, ins), ab = smoothstep(-0.008, 0.008, -db); c = mix(bc, fc, af); a = max(af, ab); }
    else if (v_k < 61.5) { // a pool of liquid shadow on the floor (uv a unit disc): a dark translucent surface, its edge breathing in lobes (v_q.z), a slow
      // liquid sheen and glints, veins beneath lit by the beat (v_q.x), the heart's violet light reflected in it; v_q.y seed; v_c tints its depth
      float an = atan(u.y, u.x), sd = v_q.y, lb = v_q.z, rim = 0.84 + lb * (0.06 * sin(an * 3.0 + sd + t * 0.6) + 0.045 * sin(an * 5.0 - t * 0.9 + sd * 2.0) + 0.06 * (fbm(vec2(an * 1.6 + sd, t * 0.25)) - 0.5)), e = r / rim;
      vec2 sp = u * 2.6 + vec2(sd * 1.3, sd * 0.7) + vec2(t * 0.12, -t * 0.09); float h0 = fbm(sp), hx = fbm(sp + vec2(0.06, 0.0)), hy = fbm(sp + vec2(0.0, 0.06));
      vec3 n = normalize(vec3((h0 - hx) * 7.0, (h0 - hy) * 7.0, 1.0)); float spc = pow(max(dot(n, normalize(vec3(-0.25, -0.75, 0.6))), 0.0), 30.0);
      c = mix(vec3(0.024, 0.014, 0.05), v_c.rgb * 0.4 + vec3(0.06, 0.025, 0.1), smoothstep(0.35, 0.95, e)) + vec3(0.06, 0.03, 0.1) * h0;
      float vr = 1.0 - abs(fbm(vec2(an * 2.2 + r * 1.5 + sd, r * 3.2 - t * 0.08)) * 2.0 - 1.0), vn = smoothstep(0.87, 0.975, vr) * smoothstep(0.08, 0.3, e) * (1.0 - smoothstep(0.85, 1.0, e));
      c += VI * vn * (0.12 + 0.9 * v_q.x) + EN * smoothstep(0.7, 0.95, vr) * v_q.x * 0.35 * (1.0 - smoothstep(0.85, 1.0, e)) + EN * exp(-dot(u - vec2(0.0, -0.05), u - vec2(0.0, -0.05)) * 2.6) * (0.12 + 0.4 * v_q.x);
      c += vec3(0.78, 0.66, 1.0) * spc * 0.55 * (1.0 - smoothstep(0.75, 1.0, e)) + vec3(0.4, 0.22, 0.62) * exp(-sq((e - 0.86) / 0.05)) * 0.28;
      a = (1.0 - smoothstep(0.8, 1.0, e)) * mix(0.86, 0.66, smoothstep(0.35, 0.85, e)); }
    else if (v_k < 62.5) { // a strand or a drop of liquid shadow (uv.x across in its half-widths, uv.y along: -1 its root .. 1 its bulb's foot): v_q.x its half-length
      // over its half-width, v_q.y its neck's half-width, v_q.z its root's (both in half-widths); a bulb of radius 0.92 at the foot
      float asp = max(v_q.x, 1.0); vec2 p = vec2(u.x, u.y * asp), pb = p - vec2(0.0, asp - 0.95); float dbb = length(pb) - 0.92, v = clamp((p.y + asp) / max(2.0 * asp - 0.95, 0.01), 0.0, 1.0);
      float hw = mix(v_q.z, v_q.y, smoothstep(0.0, 0.75, v)), dn = abs(p.x) - hw, k = 0.35, hh = clamp(0.5 + 0.5 * (dn - dbb) / k, 0.0, 1.0), d = mix(dn, dbb, hh) - k * hh * (1.0 - hh);
      a = (1.0 - smoothstep(-0.05, 0.04, d)) * smoothstep(-asp, -asp + 0.3, p.y);
      vec2 nx = mix(vec2(clamp(p.x / max(hw, 0.04), -1.0, 1.0), -0.15), pb / 0.92, hh); vec3 n = normalize(vec3(nx * 0.92, sqrt(max(0.06, 1.0 - dot(nx, nx) * 0.85))));
      float dif = max(dot(n, normalize(vec3(-0.55, -0.55, 0.62))), 0.0), fr = pow(1.0 - n.z, 1.6), spc = pow(max(dot(n, normalize(vec3(-0.35, -0.4, 1.0))), 0.0), 50.0);
      c = mix(BD * 0.85, vec3(0.4, 0.3, 0.55), pow(dif, 1.8) * 0.75) + VI * fr * clamp(dot(nx, vec2(0.6, 0.8)), 0.0, 1.0) * 0.8 + vec3(0.92, 0.88, 1.0) * spc * 0.95;
      c *= 1.0 - 0.7 * exp(-sq(d / 0.07)); }
    else { // (Requiem) a portal (uv a unit disc, squashed by its quad): a hollow of void opened to v_q.x, violet currents spiralling down into
      // it (v_q.z their turn), a ragged lip of void smoke, a crisp flickering rim of violet light with a pale core; v_q.y seed
      float an = atan(u.y, u.x), sd = v_q.y, R = 0.8 * max(v_q.x, 0.02), ln = fbm(vec2(an * 2.6 + sd, t * 0.7)) - 0.5, ed = R * (1.0 + 0.07 * ln), e = r - ed, rr = clamp(r / ed, 0.0, 1.0);
      float sp = an * 2.0 + log(max(r / max(R, 0.05), 0.03)) * 2.6 - t * 1.7 * v_q.z, arm = pow(0.5 + 0.5 * sin(sp * 3.0 + (fbm(u * 3.0 + sd) - 0.5) * 4.0), 3.0);
      vec3 hole = mix(vec3(0.008, 0.004, 0.02), EN * 0.75 + VI * 0.12 * arm, arm * smoothstep(0.15, 1.0, rr) * 0.85) + VI * 0.35 * smoothstep(0.75, 1.0, rr) * (0.6 + 0.4 * arm);
      float fk = 0.75 + 0.4 * fbm(vec2(an * 5.0 - t * 2.6, sd + t)), rim = exp(-sq(e / (0.03 + 0.012 * ln))) * fk, core = exp(-sq(e / 0.011)) * fk;
      float lip = (1.0 - smoothstep(0.0, 0.13 + 0.08 * fbm(vec2(an * 4.0 - sd, t * 0.5)), e)) * step(0.0, e) * 0.75;
      vec3 lc = mix(vec3(0.07, 0.03, 0.12), BD, 0.5);
      float ins = 1.0 - smoothstep(-0.012, 0.004, e); c = mix(lc, hole, ins); a = max(ins, lip); c = mix(c, VI * 1.15, clamp(rim, 0.0, 1.0)); c = mix(c, vec3(0.93, 0.88, 1.0), clamp(core * 0.8, 0.0, 1.0)); a = max(a, clamp(rim * 1.2, 0.0, 1.0));
      a *= 1.0 - smoothstep(0.92, 1.0, r); }
    a *= v_c.a; gl_FragColor = vec4(min(c, vec3(1.0)) * a, a); }
  else if (v_k > 15.5 && v_k < 16.5) { // (v346, Thunderstorm) a storm cloud (solid): billowing lobes of night violet, darker beneath, a cool rim
    // of light along the top, lit from within by its lightning (v_q.x) in electric blue-white; v_c its colour, v_q.y seed
    float f = fbm(u * 1.9 + vec2(v_q.y, t * 0.07)), g = fbm(u * 4.4 + vec2(-t * 0.11, v_q.y * 2.3)), d = clamp((1.0 - dot(u, u)) * (0.35 + 1.25 * f * f) - 0.12, 0.0, 1.0);
    float rim = smoothstep(0.02, 0.16, d) * (1.0 - smoothstep(0.16, 0.5, d)); d = smoothstep(0.0, 0.42, d) * (0.8 + 0.2 * g); float top = clamp(-u.y * 0.85 + (f - 0.5) * 1.1 + 0.1, 0.0, 1.0), cav = smoothstep(0.35, 0.75, g);
    vec3 c = mix(vec3(0.04, 0.03, 0.1), col, 0.22 + 0.55 * top) * (0.4 + 0.9 * cav) + vec3(0.62, 0.7, 1.0) * pow(top, 3.0) * 0.35 + vec3(0.55, 0.6, 1.0) * rim * (0.25 + 0.5 * top);   /* (dark folds, lit billows, a silver lining) */
    c += vec3(0.5, 0.82, 1.0) * v_q.x * (0.3 + 1.1 * f * cav) * exp(-dot(u, u) * 1.2);
    float a = d * v_c.a * pk; gl_FragColor = vec4(min(c, vec3(1.0)) * a, a); }
  else if (v_k > 11.5 && v_k < 12.5) { // (v342, Apocalypse) a great sphere of fire (solid), seen as a turning globe: domain-warped
    // turbulence over its surface (3D noise on the sphere, so nothing stretches), a crust of cooler crimson plasma lit from the
    // upper left, hotter fire welling up through it, ridged molten veins that brighten and widen as it grows unstable
    // (v_q.z), a limb glowing hot where the fire is seen edge-on; v_c its crust colour, v_q.x heat, v_q.y seed
    float a = 1.0 - smoothstep(0.965, 1.0, r), inst = v_q.z; vec3 n = vec3(u, sqrt(max(0.0, 1.0 - r * r)));
    float ang = t * 0.16 + v_q.y, ca = cos(ang), sa = sin(ang); vec3 p = vec3(n.x * ca + n.z * sa, n.y, -n.x * sa + n.z * ca);
    vec3 w = p * 2.1 + vec3(0.0, t * 0.12, 0.0), q = vec3(fbm3(w + vec3(0.0, 0.0, t * 0.3)), fbm3(w + vec3(5.2, 1.3, -t * 0.25)), fbm3(w + vec3(2.7, 8.1, t * 0.2)));
    float f = fbm3(p * 3.0 + q * 2.4 + vec3(0.0, -t * 0.35, 0.0)), g = fbm3(p * 7.0 + q * 1.2 + vec3(t * 0.5, 0.0, -t * 0.3));
    float rg = 1.0 - abs(fbm3(p * 4.6 + q * 1.8 - vec3(t * 0.22)) * 2.0 - 1.0), veins = pow(rg, mix(11.0, 4.0, inst)) * (0.6 + 0.4 * g);
    float lit = clamp(dot(n, vec3(-0.45, -0.55, 0.7)) * 1.15, 0.0, 1.0), fres = pow(1.0 - n.z, 2.2);
    vec3 crust = col * mix(0.2, 0.85, lit) * (0.55 + 0.7 * f) * (0.85 + 0.3 * g);
    float temp = v_q.x * (0.12 + 0.7 * f * f + 0.18 * g + 0.5 * veins) + 0.08 * lit, hk = smoothstep(0.5, 0.95, f * 0.95 + g * 0.2 + veins * 0.55 + inst * 0.2);
    vec3 c = mix(crust, ramp(min(temp, 0.72)), hk * 0.8) + ramp(min(1.05, v_q.x * (0.85 + 0.25 * inst))) * veins * (0.3 + 0.7 * inst);   /* (mostly crimson crust; fire wells up in patches; the veins carry the heat) */
    c += vec3(0.95, 0.3, 0.08) * fres * (0.35 + 0.3 * f) + vec3(1.0, 0.9, 0.72) * pow(lit, 26.0) * 0.18;   /* (the hot limb; a soft sheen) */
    a *= v_c.a * pk; gl_FragColor = vec4(min(c, vec3(1.0)) * a, a); }
  else if (v_k > 10.5 && v_k < 11.5) { // the body of a fire beam (solid, under its light): it keeps its colour over a pale floor
    float al = u.x * 0.5 + 0.5, fe = fth(v_k), ee = fte(al, fe), f = fbm(vec2(al * 6.0 - t * v_q.z, u.y * 2.2 + v_q.y)), ay = abs(u.y) / (0.62 + 0.4 * f) / (1.0 - 0.6 * ee);   /* (v388 E: a far end feathers out) */
    float dns = (1.0 - smoothstep(0.45, 0.95, ay)) * smoothstep(0.0, 0.06, al) * (fe > 0.0 ? ftk(ee) : 1.0 - smoothstep(0.9, 1.0, al)), temp = (v_q.x * (1.2 - ay * 1.05) + (f - 0.5) * 0.4) * (1.0 - 0.3 * ee), a = dns * v_c.a * pk * smoothstep(0.1, 0.45, temp);
    gl_FragColor = vec4(ramp(min(temp, 0.78)) * 0.9 * a, a); }
  else if (v_k > 9.5 && v_k < 10.5) { // the body of fire (the solid pass, under its light): the same turbulent ball, its colour laid over so it reads on a bright floor
    vec2 w = u + 0.22 * vec2(fbm(u * 2.0 + vec2(t * 0.7, -t * 1.6)) - 0.5, fbm(u * 2.0 + vec2(5.2, -t * 1.9)) - 0.5); float rr = length(w), f = fbm(w * 3.0 + vec2(0.0, -t * 2.2)), dns = 1.0 - smoothstep(0.4 + 0.35 * f, 0.95, rr);
    float temp = v_q.x * (1.15 - rr * 0.95) + (f - 0.5) * 0.55, a = dns * v_c.a * pk * smoothstep(0.1, 0.45, temp); gl_FragColor = vec4(ramp(min(temp, 0.8)) * 0.85 * a, a); }
  else if (v_k > 8.5 && v_k < 9.5) { // smoke (the solid pass): billowing density, darker in its heart, lit a little from below
    float f = fbm(u * 2.2 + vec2(v_q.y * 3.1, v_q.y - t * 0.35)), d = clamp((1.0 - r * r) * (0.55 + 0.9 * f) - 0.25, 0.0, 1.0) * edge; float a = d * v_c.a * pk;
    vec3 c = mix(col * 0.6, col, smoothstep(-0.5, 0.6, -u.y + f * 0.5)) + vec3(0.35, 0.12, 0.03) * v_q.x * smoothstep(0.0, 1.0, u.y + 0.3); gl_FragColor = vec4(c * a, a); }
  else if (v_k > 23.5 && v_k < 24.5) { // (v361, water) a sphere of water (solid): a turning globe of translucent water, deep
    // sapphire low in it and in its heart, its colour above, currents banding round it, clearer water swirling through, a bright
    // rim of reflected light all round its limb (fresnel: clear in the middle, denser at the edge); feathered limb. v_c its
    // colour, v_q.x density, v_q.y seed, v_q.z the turn of its currents
    float a = 1.0 - smoothstep(0.86, 1.0, r); vec3 n = vec3(u, sqrt(max(0.0, 1.0 - r * r)));   /* (v364: a defined limb, just feathered) */
    float ang = t * 0.3 * v_q.z + v_q.y, ca = cos(ang), sa = sin(ang); vec3 p = vec3(n.x * ca + n.z * sa, n.y, -n.x * sa + n.z * ca);
    float f = fbm3(p * 2.2 + vec3(0.0, t * 0.15, v_q.y)), g = fbm3(p * 5.0 + vec3(t * 0.3, -t * 0.2, 0.0) + f * 1.5), bands = 0.5 + 0.5 * sin((p.y + f * 0.9) * 9.0 + t * 1.3 * v_q.z);
    float lit = clamp(dot(n, vec3(-0.5, -0.62, 0.6)) * 1.1, 0.0, 1.0), fres = pow(1.0 - n.z, 2.0);
    vec3 deep = col * vec3(0.16, 0.26, 0.48), sh = mix(col, vec3(0.55, 0.98, 1.0), 0.55);
    vec3 c = mix(deep, col, smoothstep(-0.25, 0.95, -u.y * 0.55 + lit * 0.75 + (f - 0.5) * 0.8)); c = mix(c, sh, bands * smoothstep(0.35, 0.8, g) * 0.5);
    c += vec3(0.6, 0.95, 1.0) * fres * 0.55;
    a *= mix(0.42, 0.95, fres) * (0.85 + 0.15 * f) * mix(0.7, 1.0, v_q.x) * v_c.a * pk; gl_FragColor = vec4(min(c, vec3(1.0)) * a, a); }
  else if (v_k > 24.5 && v_k < 25.5) { // (v361, water) a stream of water (solid; uv.x along, uv.y across): a translucent tube of
    // flowing water with wavering edges, darker and denser at its sides, clearer down its middle, flow streaks of paler water
    // racing along it, a glossy highlight along its upper side; both ends feathered. v_q.x density, v_q.y seed, v_q.z flow speed
    float al = u.x * 0.5 + 0.5, f = fbm(vec2(al * 4.0 - t * v_q.z * 0.6, u.y * 1.3 + v_q.y + t * 0.4)), ay = abs(u.y + (f - 0.5) * 0.55) / (0.58 + 0.55 * f);   /* (v364: edges billowing and flowing) */
    float dns = pow(1.0 - smoothstep(0.15, 1.0, ay), 1.4) * smoothstep(0.0, 0.24, al) * (1.0 - smoothstep(0.76, 1.0, al)), tube = sqrt(max(0.0, 1.0 - ay * ay));   /* (v364: the body thins softly to nothing at its sides: no edge) */
    float st = fbm(vec2(al * 14.0 - t * v_q.z * 1.4, u.y * 3.0 + v_q.y * 2.0)), streak = smoothstep(0.52, 0.8, st), rim = smoothstep(0.5, 0.95, ay);
    // (v364) finer detail: a refraction web of light and shade running through the body, foam flecks boiling along both edges,
    // a crisper glossy highlight
    float rw = caus(vec2(al * 2.6 - t * v_q.z * 0.12, u.y * 0.9 + v_q.y) * 6.28 + vec2(-250.0), t * 0.7), fl = n2(vec2(al * 34.0 - t * v_q.z * 3.0, u.y * 9.0 + v_q.y * 5.0)), foam = smoothstep(0.62, 0.86, fl) * smoothstep(0.55, 0.92, ay) * (1.0 - smoothstep(0.92, 1.0, ay));
    vec3 c = mix(col * vec3(0.18, 0.28, 0.55), mix(col, vec3(0.3, 0.85, 0.95), 0.35), tube); c = mix(c, mix(col, vec3(0.55, 1.0, 1.0), 0.65), streak * 0.6);
    c = mix(c, c * 0.55, smoothstep(0.35, 0.8, fbm(vec2(al * 9.0 - t * v_q.z, u.y * 4.0 - v_q.y))) * tube * 0.45) + mix(col, vec3(0.8, 1.0, 1.0), 0.6) * min(rw, 1.0) * 0.32 * tube;
    c += vec3(0.85, 1.0, 1.0) * exp(-sq((u.y + 0.36 + (f - 0.5) * 0.35) / 0.13)) * (0.5 + 0.5 * st) * 0.55 + vec3(0.5, 0.9, 1.0) * rim * 0.28 + vec3(0.9, 1.0, 1.0) * smoothstep(0.62, 0.8, st) * rim * 0.5;
    c = mix(c, vec3(0.92, 0.98, 1.0), foam * 0.6);
    float a = min(1.0, dns * max(mix(0.5, 0.75, rim), foam * 0.8) * v_q.x) * v_c.a * pk; gl_FragColor = vec4(min(c, vec3(1.0)) * a, a); }
  else if (v_k > 40.5 && v_k < 41.5) { // (v402, Sunflare) a love heart (solid): a thick glossy candy heart, pillowed and lit from the upper left
    // (a blush centre deepening to rose, a deep-rose shadowed rim, a pearl lip on the lit side, a specular gleam on each lobe), bands
    // of radiance turning inside it, a glint sweeping across, a pearl heart-of-light at level 3. v_q.x: fract its brightening 0..1,
    // floor / 100 its dissolution 0..1 (eaten into motes); v_q.y seed; v_q.z 1..3 its level, -1 its side (thickness), -2 a flat emblem
    vec2 p = hmap(u); float d = hsd(p), a = 1.0 - smoothstep(-0.014, 0.004, d); vec3 c;
    if (v_q.z < -1.5) c = col;
    else if (v_q.z < -0.5) c = mix(vec3(0.82, 0.29, 0.66), vec3(0.5, 0.15, 0.4), smoothstep(-0.7, 0.7, u.x + u.y * 0.4));
    else { float e = 0.006, h = clamp(-d / 0.3, 0.0, 1.0), k1 = (1.0 - h) * (1.0 - h), br = fract(v_q.x);
      vec2 g = vec2(hsd(p + vec2(e, 0.0)) - hsd(p - vec2(e, 0.0)), hsd(p + vec2(0.0, e)) - hsd(p - vec2(0.0, e))) / (2.0 * e);
      vec3 n = normalize(vec3(g * k1 * 1.6, 0.32 + h)), Ld = vec3(-0.5, 0.62, 0.6);
      float df = max(dot(n, Ld), 0.0), sp = pow(max(dot(n, normalize(Ld + vec3(0.0, 0.0, 1.0))), 0.0), 60.0), sp2 = pow(max(dot(n, normalize(vec3(0.55, 0.5, 0.67))), 0.0), 26.0), fr = sq(1.0 - n.z);
      float rc = length(p - vec2(-0.07, 0.64));
      c = mix(vec3(1.0, 0.74, 0.91), vec3(1.0, 0.56, 0.86), smoothstep(0.0, 0.26, rc)); c = mix(c, vec3(1.0, 0.36, 0.8), smoothstep(0.22, 0.58, rc)); c = mix(c, vec3(0.93, 0.27, 0.72), smoothstep(0.52, 0.8, rc));
      c *= 0.66 + 0.48 * df; c = mix(c, vec3(0.5, 0.14, 0.42), fr * 0.6 * (1.0 - df)); c += vec3(1.0, 0.8, 0.94) * fr * df * 0.55;
      vec2 q = p - vec2(-0.02, 0.6); float an = atan(q.y, q.x), rq = length(q);
      float bands = pow(0.5 + 0.5 * sin(an * 7.0 + u_t * 0.35), 3.0) * exp(-rq * 2.0);
      if (v_q.z > 1.5) bands += 0.7 * pow(0.5 + 0.5 * sin(an * 5.0 - u_t * 0.55 + 0.4), 3.0) * exp(-rq * 2.6);
      c += vec3(1.0, 0.42, 0.8) * bands * (0.24 + 0.3 * br) * h;
      float sw = fract(u_t * 0.32) * 2.6 - 1.3; c += vec3(1.0, 0.92, 0.98) * exp(-sq((p.x + (p.y - 0.6) * 0.6 - sw) / 0.08)) * 0.4 * h;
      if (v_q.z > 2.5) c += vec3(1.0, 0.95, 0.98) * exp(-rq * rq * 34.0) * (0.6 + 0.15 * sin(u_t * 3.0));
      c += vec3(1.0) * sp * 0.95 + vec3(1.0, 0.85, 0.95) * sp2 * 0.3 + vec3(1.0, 0.6, 0.86) * br * 0.12 * h; }
    c = mix(c, vec3(0.46, 0.12, 0.38), (1.0 - smoothstep(0.008, 0.03, -d)) * 0.6);
    float dis = floor(v_q.x) / 100.0; if (dis > 0.0) { float nz = fbm(u * 4.5 + v_q.y), th = dis * 1.3; a *= smoothstep(th - 0.2, th - 0.06, nz); c = mix(c, vec3(1.0, 0.94, 0.98), (1.0 - smoothstep(th - 0.06, th + 0.08, nz)) * 0.8); }
    a *= v_c.a; gl_FragColor = vec4(min(c, vec3(1.0)) * a, a); }
  else if (v_k > 44.5 && v_k < 47.5) { // (v404 LT) Light's solids: 45 a feather of light, 46 a glass bubble, 47 a candy star
    vec3 c = vec3(0.0); float a = 0.0;
    if (v_k < 45.5) { // a feather (uv.x -1 its root .. 1 its tip, uv.y across, +y its shaded side): a tapered blade bending by v_q.z, deep pink at the
      // root through candy and blossom to a pearl tip, lit along its upper edge, fine barbs slanting from a pearl shaft; v_q.x a brightening, v_q.y seed
      float al = u.x * 0.5 + 0.5, c0 = v_q.z * (al * al - al) * 1.6, w = 0.1 + 0.9 * pow(sin(3.1416 * clamp(pow(al, 0.72), 0.0, 1.0)), 0.85) * (1.0 - 0.3 * al), y = (u.y - c0) / max(w, 0.02), ay = abs(y);
      a = (1.0 - smoothstep(0.74, 1.0, ay)) * smoothstep(0.0, 0.08, al) * (1.0 - smoothstep(0.9, 1.0, al));
      c = mix(vec3(0.85, 0.29, 0.57), vec3(1.0, 0.41, 0.71), smoothstep(0.04, 0.36, al)); c = mix(c, vec3(1.0, 0.72, 0.84), smoothstep(0.34, 0.72, al)); c = mix(c, vec3(1.0, 0.94, 0.97), smoothstep(0.68, 0.95, al));
      c *= mix(1.15, 0.62, smoothstep(-0.9, 0.9, y)); c = mix(c, vec3(0.55, 0.11, 0.34), smoothstep(0.4, 1.0, y) * 0.45);
      float barb = pow(0.5 + 0.5 * sin((al * 30.0 - ay * 3.5 + v_q.y) * 3.1416), 10.0) * smoothstep(0.1, 0.45, ay) * (1.0 - smoothstep(0.7, 0.98, ay)) * smoothstep(0.1, 0.3, al), sh = exp(-sq(y / 0.08)) * smoothstep(0.04, 0.3, al) * (1.0 - smoothstep(0.82, 1.0, al)), sw = fract(t * 0.45);
      c = mix(c, vec3(1.0, 0.94, 0.97), clamp(barb * 0.22 + sh * 0.7 + v_q.x * 0.45, 0.0, 1.0)) + vec3(1.0, 0.9, 0.96) * exp(-sq((y + 0.76) / 0.1)) * 0.5 * smoothstep(0.15, 0.6, al);
      c = mix(c, vec3(0.45, 0.08, 0.28), exp(-sq((y - 0.84) / 0.1)) * 0.5) + vec3(1.0, 0.92, 0.97) * exp(-sq((al - sw * 1.3 + 0.15) / 0.07)) * 0.4 * (1.0 - 0.5 * ay); }
    else if (v_k < 46.5) { // a glass bubble in v_c filling 0.92 of its quad: a clear middle, a saturated rim, a pearl core of radius v_q.x (solid), shade low
      // right, a reflected light along the lower right rim, a soft highlight and a glint upper left (v_q.z the gloss)
      float rr = r / 0.92; vec3 n = vec3(u / 0.92, sqrt(max(0.0, 1.0 - rr * rr))); float fr = pow(1.0 - n.z, 1.5), df = max(dot(n, normalize(vec3(-0.5, -0.6, 0.65))), 0.0);
      c = mix(min(col * 1.1 + 0.12, vec3(1.0)), col * vec3(0.7, 0.36, 0.55), fr) * (0.78 + 0.32 * df); a = mix(0.42, 0.97, fr) * (1.0 - smoothstep(0.96, 1.0, rr)); c = mix(c, col * vec3(0.5, 0.2, 0.38), smoothstep(0.88, 0.97, rr) * 0.7);
      c += vec3(1.0, 0.72, 0.87) * exp(-sq((rr - 0.84) / 0.08)) * smoothstep(0.0, 0.7, dot(u / max(r, 0.001), vec2(0.7, 0.7))) * 0.55;
      float core = v_q.x > 0.0 ? 1.0 - smoothstep(v_q.x - 0.05, v_q.x, r) : 0.0, hl = exp(-sq((u.x + 0.33) / 0.2) - sq((u.y + 0.38) / 0.11)) * 0.7 + pow(max(dot(n, normalize(vec3(-0.35, -0.45, 1.6))), 0.0), 60.0) * 1.2;
      c = mix(c, vec3(1.0, 0.95, 0.98), core); a = max(a, core); c += vec3(1.0) * hl * v_q.z; a = max(a, min(1.0, hl * v_q.z) * (1.0 - smoothstep(0.96, 1.0, rr))); }
    else { // (Wish Upon a Star) a shallow rounded five-pointed star (a point toward +u.x, its edge at 0.9 of the quad): a height field rising to
      // ridges along its points, lit from the upper left (v_q.y the quad's turn, so the light stays put), pearl at its heart to saturated rose
      // and magenta points, a pearly bevel inside the rim, translucent, every edge feathered; v_q.x a brightening; v_q.z -1 its side band
      vec2 p = u / 0.9; float q = length(p) / wprof(atan(p.y, p.x)), rr = length(p);
      if (v_q.z < -0.5) { c = mix(vec3(0.91, 0.24, 0.67), vec3(0.56, 0.18, 0.45), clamp(0.5 + u.y * 0.5, 0.0, 1.0)); a = 0.85 * (1.0 - smoothstep(0.84, 1.04, q)); }
      else { float e = 0.02, h0 = 1.0 - pow(min(q, 1.0), 1.6), hx = 1.0 - pow(min(length(p + vec2(e, 0.0)) / wprof(atan(p.y, p.x + e)), 1.0), 1.6), hy = 1.0 - pow(min(length(p + vec2(0.0, e)) / wprof(atan(p.y + e, p.x)), 1.0), 1.6);
        float cr = cos(v_q.y), sr = sin(v_q.y); vec2 l2 = vec2(-0.45 * cr - 0.6 * sr, 0.45 * sr - 0.6 * cr); vec3 n = normalize(vec3(-(hx - h0) / e * 0.22, -(hy - h0) / e * 0.22, 1.0)), Ld = normalize(vec3(l2, 0.66));
        float dt = dot(n, Ld), sh = clamp(1.0 + (dt - Ld.z) * 1.1, 0.6, 1.35);
        c = mix(vec3(1.0, 0.96, 0.99), vec3(1.0, 0.83, 0.93), smoothstep(0.22, 0.4, rr)); c = mix(c, vec3(1.0, 0.69, 0.9), smoothstep(0.4, 0.5, rr)); c = mix(c, vec3(1.0, 0.56, 0.86), smoothstep(0.5, 0.68, rr)); c = mix(c, vec3(1.0, 0.36, 0.8), smoothstep(0.68, 0.86, rr)); c = mix(c, vec3(0.91, 0.24, 0.67), smoothstep(0.86, 1.0, rr));
        c = sh <= 1.0 ? c * (0.55 + 0.45 * sh) : c + (1.0 - c) * (sh - 1.0) * 1.2; float bev = exp(-sq((q - 0.9) / 0.035)) * max(0.0, dt - Ld.z) * 2.2; c = mix(c, vec3(1.0), clamp(bev, 0.0, 1.0)); c += vec3(1.0, 0.8, 0.93) * v_q.x * 0.3 * (1.0 - rr);
        a = (1.0 - smoothstep(0.86, 1.05, q)) * (0.55 + 0.38 * pow(1.0 - clamp(rr, 0.0, 1.0), 1.5) + 0.1 * clamp(bev, 0.0, 1.0)); } }
    a *= v_c.a; gl_FragColor = vec4(min(c, vec3(1.0)) * a, a); }
  else if (v_k > 51.5 && v_k < 52.5) { // (v404 LT, Honey Sugar Heart Attack, Luv Me Chain) a heart drawn as a glassy tube (solid): v_q.x the tube's half
    // width (heart units), lit from the upper left (a hot-pink body deepening on its shaded side, a blossom inner light, a pearl core line, a thin
    // hot-pink outer rim), a highlight sliding round it at v_q.y (0..1 from the cleft round the left side); shown from its point up to v_q.z (1.1 all)
    vec2 p = hmap(u); float d = hsd(p), w = max(v_q.x, 0.008), x = clamp(d / w, -1.0, 1.0), up = abs(atan(p.x, 0.55 - p.y)) / 3.1416, e = 0.006;
    vec2 g = vec2(hsd(p + vec2(e, 0.0)) - hsd(p - vec2(e, 0.0)), hsd(p + vec2(0.0, e)) - hsd(p - vec2(0.0, e))) / (2.0 * e); g = normalize(g + 1e-4);
    vec3 n = vec3(g * x, sqrt(max(0.0, 1.0 - x * x))); float df = max(dot(n, normalize(vec3(-0.5, 0.62, 0.65))), 0.0), sp = pow(max(dot(n, normalize(vec3(-0.25, 0.35, 1.0))), 0.0), 28.0);
    float fr = p.x < 0.0 ? up * 0.5 : 1.0 - up * 0.5, dh = abs(fract(fr - v_q.y + 0.5) - 0.5), hl = exp(-sq(dh / 0.06)) * exp(-sq((x + 0.3) / 0.35));
    vec3 c = mix(vec3(0.62, 0.17, 0.42), vec3(1.0, 0.41, 0.71), 0.25 + 0.75 * df); c = mix(c, vec3(1.0, 0.72, 0.84), exp(-sq((x + 0.2) / 0.22)) * 0.45); c = mix(c, vec3(1.0, 0.94, 0.97), exp(-sq((x + 0.22) / 0.08)) * 0.75);
    c += vec3(1.0) * sp * 0.45 + vec3(1.0, 0.95, 0.98) * hl * 0.6; c = mix(c, vec3(1.0, 0.25, 0.64), exp(-sq((x - 0.88) / 0.08)) * 0.8); c = mix(c, vec3(0.5, 0.14, 0.36), exp(-sq((x + 0.95) / 0.07)) * 0.5);
    float a = (1.0 - smoothstep(0.82, 1.0, abs(d / w))) * (1.0 - smoothstep(v_q.z - 0.04, v_q.z, up)) * (0.86 + 0.14 * df) * v_c.a; gl_FragColor = vec4(min(c, vec3(1.0)) * a, a); }
  else if (v_k > 48.5 && v_k < 49.5) { // (v404 LT, Sweetheart Stamp) a heart seal (solid): v_q.z 1 its stamping face (a bevelled rose-gold rim, a pearly pink
    // face, nested engraved hearts glowing by v_q.x), 2 its back (the rim, a pearly domed plate, a raised rose-gold heart), -1 its side (the
    // thickness band), -2 the side at a face (a rose-gold rim line); v_q.y a sheen's place across it (-1..1)
    vec2 p = hmap(u), c0 = vec2(0.0, 0.52); float d = hsd(p), a = 1.0 - smoothstep(-0.012, 0.004, d); vec3 c;
    if (v_q.z < 0.0) { c = mix(vec3(1.0, 0.83, 0.9), vec3(0.94, 0.55, 0.75), smoothstep(-0.8, 0.0, u.y)); c = mix(c, vec3(0.7, 0.25, 0.5), smoothstep(0.0, 0.85, u.y)); if (v_q.z < -1.5) c = mix(c, vec3(0.91, 0.69, 0.72), exp(-sq(d / 0.035))); }
    else { float e = 0.006, di = hsd((p - c0) / 0.84 + c0) * 0.84, gk = clamp(0.5 + 0.6 * (p.x - (p.y - 0.55)) * 0.7, 0.0, 1.0);
      vec2 g = vec2(hsd(p + vec2(e, 0.0)) - hsd(p - vec2(e, 0.0)), hsd(p + vec2(0.0, e)) - hsd(p - vec2(0.0, e))) / (2.0 * e); float lt = dot(normalize(g + 1e-4), vec2(-0.6, 0.8));
      vec3 gold = mix(vec3(1.0, 0.89, 0.92), vec3(0.91, 0.69, 0.72), smoothstep(0.0, 0.35, gk)); gold = mix(gold, vec3(0.79, 0.54, 0.58), smoothstep(0.3, 0.7, gk)); gold = mix(gold, vec3(0.61, 0.37, 0.43), smoothstep(0.65, 1.0, gk));
      gold *= 0.8 + 0.38 * lt * (d + di > 0.0 ? 1.0 : -0.6); gold += vec3(1.0, 0.95, 0.97) * exp(-sq((d + 0.03) / 0.012)) * 0.5 * max(lt, 0.0);
      vec3 f; if (v_q.z < 1.5) { float rc = length(p - vec2(-0.13, 0.66)) / 0.62; f = mix(vec3(1.0, 0.94, 0.97), vec3(1.0, 0.72, 0.84), smoothstep(0.0, 0.22, rc)); f = mix(f, vec3(1.0, 0.41, 0.71), smoothstep(0.2, 0.55, rc)); f = mix(f, vec3(0.85, 0.29, 0.57), smoothstep(0.5, 0.85, rc)); f = mix(f, vec3(0.56, 0.18, 0.45), smoothstep(0.82, 1.0, rc));
        for (int k = 0; k < 2; k++) { float s = k == 0 ? 0.62 : 0.42, dk = hsd((p - c0 - vec2(0.0, 0.05 - 0.07 * float(k))) / s + c0) * s; f = mix(f, vec3(0.5, 0.14, 0.4), exp(-sq(dk / 0.02)) * 0.75); f = mix(f, vec3(1.0, 0.94, 0.97), exp(-sq((dk + 0.02) / 0.01)) * 0.85); f += vec3(1.0, 0.45, 0.78) * exp(-sq(dk / 0.04)) * v_q.x * 0.35 + vec3(1.0, 0.9, 0.96) * exp(-sq((dk + 0.02) / 0.01)) * v_q.x * 0.3; }
        f = mix(f, vec3(1.0, 0.95, 0.98), 1.0 - smoothstep(-0.006, 0.006, hsd((p - c0 - vec2(0.0, -0.08)) / 0.2 + c0) * 0.2)); }
      else { float rc = length(p - vec2(-0.15, 0.7)) / 0.82; f = mix(vec3(1.0), vec3(1.0, 0.94, 0.97), smoothstep(0.0, 0.15, rc)); f = mix(f, vec3(1.0, 0.72, 0.84), smoothstep(0.12, 0.4, rc)); f = mix(f, vec3(1.0, 0.41, 0.71), smoothstep(0.38, 0.75, rc)); f = mix(f, vec3(0.85, 0.29, 0.57), smoothstep(0.72, 1.0, rc));
        float dk = hsd((p - c0 - vec2(0.0, 0.0)) / 0.4 + c0) * 0.4; f = mix(f, vec3(0.91, 0.69, 0.72), exp(-sq(dk / 0.022))); f = mix(f, vec3(1.0, 0.94, 0.97), exp(-sq((dk + 0.012) / 0.008)) * 0.7); }
      c = mix(f, gold, smoothstep(-0.012, 0.004, di)); c = mix(c, vec3(0.56, 0.18, 0.45), exp(-sq(di / 0.008)) * 0.6);
      c += vec3(1.0, 0.95, 0.98) * (exp(-sq((p.x * 0.85 + (p.y - 0.55) * 0.5 - v_q.y * 0.6) / 0.09)) * 0.3 + exp(-sq((p.x * 0.85 + (p.y - 0.55) * 0.5 - v_q.y * 0.6 - 0.16) / 0.03)) * 0.25); }
    c = mix(c, vec3(0.47, 0.2, 0.29), (1.0 - smoothstep(0.004, 0.02, -d)) * (v_q.z > -1.5 && v_q.z < -0.5 ? 0.0 : 0.85));   /* (the inner copies of the side band carry no contour: no stripes) */
    a *= v_c.a; gl_FragColor = vec4(min(c, vec3(1.0)) * a, a); }
  else if (v_k > 123.5 && v_k < 124.5) { // (v418 AB, Abaddon) a dark disc (solid): the black moon's shadow, the eclipse's dark; v_q.x its radius (uv), v_q.y its softness, a faint dark haze beyond; laid over in v_c
    float a = 1.0 - smoothstep(v_q.x - max(v_q.y, 0.004), v_q.x, r); a += (1.0 - a) * exp(-max(r - v_q.x, 0.0) / max(v_q.y * 3.0, 0.01)) * 0.35 * step(v_q.x, r); a *= (1.0 - smoothstep(0.9, 1.0, r)) * v_c.a;
    gl_FragColor = vec4(col * a, a); }
  else if (v_k > 143.5 && v_k < 145.5) { // (v420 CB, Abaddon the boss, 20o2) its tells' soft dark underlays (solid, laid over in v_c): 144 a feathered band
    // (uv.x along -1..1, uv.y across; its ends fade), 145 a feathered crescent: an arc of radius 0.8, its head at angle v_q.x, v_q.y its span back, v_q.z its thickness
    float a = 0.0;
    if (v_k < 144.5) a = exp(-u.y * u.y * 3.2) * (1.0 - smoothstep(0.8, 1.0, abs(u.x))) * (1.0 - smoothstep(0.86, 1.0, abs(u.y)));
    else { float an = atan(u.y, u.x), s = mod(v_q.x - an + 0.04, 6.2831853) - 0.04, v = s / max(v_q.y, 0.05), x = (r - 0.8) / max(v_q.z, 0.01);
      a = exp(-x * x * 2.2) * smoothstep(-0.02, 0.12, v) * (1.0 - smoothstep(0.8, 1.0, v)) * (1.0 - smoothstep(0.92, 1.0, r)); }
    a *= v_c.a; gl_FragColor = vec4(col * a, a); }
  else if (v_k > 136.5 && v_k < 137.5) { // (v420 GC) violet mist (solid, laid over): a drifting bank thinning to its rim; v_q.x its drift, v_q.y seed, v_q.z density; v_c its colour
    vec2 p = u * vec2(2.2, 1.4) + vec2(u_t * 0.05 * v_q.x, u_t * 0.012) + v_q.y; float f = fbm(p), f2 = fbm(p * 2.3 - vec2(u_t * 0.08 * v_q.x, 0.0) + 3.1);
    float a = smoothstep(0.3, 0.85, f * 0.75 + f2 * 0.45) * (1.0 - smoothstep(0.3, 1.0, r)) * v_q.z * v_c.a; vec3 c = mix(col * 0.78, min(col * 1.18 + 0.08, vec3(1.0)), f2);
    gl_FragColor = vec4(c * a, a); }
  /*<TM-FX solid 379 (v451 TM: 20k9m-thunder-tiamat.js, Tiamat: the scorched shade under the ground's discharge, so its light reads on a pale floor)>*/
  else if (v_k > 378.5 && v_k < 379.5) { // 379 one floor tile (uv across it; v_q.xy its centre from the impact, tiles; v_q.z its missing-neighbour mask x 64 + the shade's front, tiles; v_c its colour): a deep indigo shade, darkest at the strike, mottled, feathered at the walls and at its front
    float mk = floor(v_q.z / 64.0 + 0.0001), Rs = v_q.z - mk * 64.0; vec2 p = v_q.xy + u * 0.5; float d = length(p), e = mdEdge(u, mk, 1.0), fr = smoothstep(Rs + 0.1, Rs - 0.9, d);
    float a = e * fr * (0.5 + 0.3 * (1.0 - clamp(d / max(Rs, 0.5), 0.0, 1.0))) * (0.85 + 0.3 * n2(p * 1.7 + 3.0)) * v_c.a; gl_FragColor = vec4(col * a, a); }
  /*</TM-FX>*/
  /*<BW-FX solids 216, 218 (v430 BW: 20n9e-belfry-drain.js, the Drowned Belfry's draining halls)>*/
  else if (v_k > 215.5 && v_k < 216.5) { // 216 a hall's water over its sloping floor (its quad the hall's rect, uv -1..1): the floor dips to the drain at the sump and rises to the walls (BEL_DRAIN's elev, the same function); the water lies where the surface v_q.x stands above it, its edge feathered; the revealed floor dark and wet, drying. v_q.y the sump (packed), v_q.z turbulence + dryness (packed); v_c.r aspect / 4, v_c.g seed, v_c.b mode (0 the shallows, 1 deep water, 0.5 the deep water's tint over what stands in it)
    float ar = max(v_c.r * 4.0, 0.05), sd = v_c.g * 6.2832, md = v_c.b, sq0 = floor(v_q.y), tq = floor(v_q.z), turb = tq / 1000.0, dry = (v_q.z - tq) / 0.998;
    vec2 s = vec2((sq0 / 1000.0 * 2.0 - 1.0) * ar, (v_q.y - sq0) / 0.998 * 2.0 - 1.0), p = vec2(u.x * ar, u.y);
    float dm = max(max(length(vec2(ar, 1.0) - s), length(vec2(-ar, 1.0) - s)), max(length(vec2(ar, -1.0) - s), length(vec2(-ar, -1.0) - s)));
    float d = length(p - s), e = 0.06 + 0.84 * pow(d / dm, 0.8) + 0.05 * sin(p.x * 3.1 + sd) * sin(p.y * 2.7 + sd * 0.7) + 0.07 * (1.0 - smoothstep(0.0, 0.3, min(ar - abs(p.x), 1.0 - abs(p.y))));
    float an = atan(p.y - s.y, p.x - s.x), fl = n2(vec2(an * 3.0 + sd, d * 7.0 + u_t * (0.4 + 1.6 * turb)));
    float dep = v_q.x - e + (fl - 0.5) * 0.012 * turb, wm = smoothstep(-0.003, 0.012, dep), a = 0.0; vec3 c = vec3(0.0);
    if (md > 0.75) { float k = smoothstep(0.0, 0.45, dep); c = mix(vec3(0.118, 0.42, 0.5), vec3(0.025, 0.1, 0.155), k) * (0.94 + 0.12 * fl); a = wm * mix(0.42, 0.93, k); }
    else if (md > 0.25) { float k = smoothstep(0.12, 0.5, dep); c = vec3(0.055, 0.24, 0.33); a = wm * k * 0.42; }
    else { c = vec3(0.118, 0.463, 0.557) * (0.92 + 0.16 * fl * turb); a = wm * (0.3 + 0.12 * smoothstep(0.0, 0.45, dep) + 0.05 * turb); }
    vec3 P = c * a; if (md < 0.25 || md > 0.75) { float wf = (1.0 - wm) * (1.0 - dry) * (0.1 + 0.32 * exp(min(dep, 0.0) * 9.0)); P += vec3(0.02, 0.05, 0.06) * wf * (1.0 - a); a += wf * (1.0 - a); }
    gl_FragColor = vec4(min(P, vec3(1.0)), a) * v_c.a; }
  else if (v_k > 217.5 && v_k < 218.5) { // 218 a north wall face over a draining hall (uv.x along it, uv.y -1 its top .. 1 its foot): the water against it up to v_q.x of its height (its top feathered, lapping), the stone above dark and wet up to the old line (v_q.y packed: that height, its wetness), streaked where it drips; v_q.z seed; v_c the water's colour
    float yb = (1.0 - u.y) * 0.5, h = v_q.x, q0 = floor(v_q.y), hm = q0 / 1000.0, wt = (v_q.y - q0) / 0.998, sd = v_q.z * 37.0;
    float drip = smoothstep(0.55, 1.0, n2(vec2((u.x * 9.0 + sd) * 1.7, yb * 2.0 - u_t * 0.15)));
    float stain = (1.0 - smoothstep(hm - 0.04 + drip * 0.09, hm + 0.03 + drip * 0.14, yb)) * wt, wtr = 1.0 - smoothstep(h - 0.025, h + 0.01, yb + 0.01 * sin(u.x * 30.0 + u_t * 3.0)) * step(0.002, h) - step(h, 0.002);
    float ends = 1.0 - smoothstep(0.9, 1.0, abs(u.x)), a = max(stain * 0.4, max(wtr, 0.0) * 0.5) * ends; vec3 c = mix(vec3(0.02, 0.05, 0.06), col, max(wtr, 0.0));
    gl_FragColor = vec4(c * a, a) * v_c.a; }
  /*</BW-FX>*/
  /*<MD-FX solids 360, 362, 365 (v450 MD: 20k7r-water-mobydick.js, Moby Dick's starry ocean, the whale's shadow under it, a tidal ring's raised crest)>*/
  else if ((v_k > 359.5 && v_k < 360.5) || (v_k > 361.5 && v_k < 362.5) || (v_k > 364.5 && v_k < 365.5)) { float tt = u_t; vec4 A = vec4(0.0);
    if (v_k < 360.5) { // 360 the ocean over one floor tile (v_c.r 1: a 2 x 2 block): uv across it; v_q.xy its centre from the impact (tiles); v_q.z 64 x its missing-neighbour mask + the water's front (tiles from the impact): deep midnight blue, slow currents in it
      float sz = 1.0 + v_c.r, mk = floor(v_q.z / 64.0 + 0.0001), Rs = v_q.z - mk * 64.0; vec2 p = v_q.xy + u * 0.5 * sz; float d = length(p), e = mdEdge(u, mk, sz);
      float fr = smoothstep(Rs + 0.15, Rs - 1.0, d + 0.5 * (n2(p * 1.3 + 4.0) - 0.5));
      float w1 = n2(p * 0.45 + vec2(tt * 0.05, -tt * 0.035)), w2 = n2(p * 1.6 - vec2(tt * 0.12, tt * 0.08));
      vec3 c = mix(vec3(0.01, 0.025, 0.085), vec3(0.03, 0.065, 0.19), w1 * 0.65 + w2 * 0.35);
      /* v455 MD2: Shiny Aqua Illusion's pool (20k7d): deep midnight inside, turning sapphire toward its rim (here the water's edge at the walls and its outer reach; v_c.g its reach / 16) */
      float MDr = max(v_c.g * 16.0, 2.0), rim = max(1.0 - mdEdgeF(u, mk, sz, 0.95), smoothstep(0.5, 1.05, d / MDr));
      c = mix(c, vec3(0.047, 0.14, 0.376), rim * 0.5); c = mix(c, vec3(0.086, 0.31, 0.59), rim * rim * 0.3);
      float a = e * fr * (0.84 + 0.1 * w1 - 0.1 * rim); A = vec4(c * a, a); }
    else if (v_k < 362.5) { // 362 the whale's shadow under the water (uv.x along it: 1 the head .. -1 behind the flukes; uv.y across): a dark silhouette, its edge softened by v_q.x (0 sharp .. 1 deep and soft), swimming (v_q.y its phase); v_c its colour
      // v455 MD2: v_q.z a window of the body (its submerged run): floor(z) / 999 the head end (at uv.x 1), fract(z) the tail end (0 the snout .. 0.8 the flukes' root .. 1 their tips); 0 all of it. A cut end fades (the waterline)
      float wlo = v_q.z < 0.0005 ? 0.0 : floor(v_q.z + 0.0001) / 999.0, whi = v_q.z < 0.0005 ? 1.0 : fract(v_q.z + 0.0001), cutE = (wlo > 0.003 ? smoothstep(1.0, 0.72, u.x) : 1.0) * (whi < 0.99 ? smoothstep(-1.0, -0.72, u.x) : 1.0);
      float a0 = mix(wlo, whi, (1.0 - u.x) * 0.5), sw = sin(a0 * 5.0 - v_q.y) * 0.05 * a0, y = abs(u.y - sw), bl = 0.04 + 0.12 * v_q.x;
      float w = a0 < 0.02 ? 0.0 : 0.34 * smoothstep(0.0, 0.07, a0 - 0.02) * (1.0 - 0.18 * smoothstep(0.3, 0.45, a0)) * (1.0 - smoothstep(0.45, 0.8, a0) * 0.82) + 0.02;
      float body = smoothstep(bl, -bl, y - w) * step(a0, 0.82), fl = smoothstep(bl, -bl, max(y - 0.5 * clamp((a0 - 0.76) / 0.17, 0.0, 1.0), a0 - 0.97 + 0.5 * y * y)) * step(0.76, a0);
      float a = max(body, fl) * (1.0 - smoothstep(0.92, 1.0, abs(u.y))) * cutE; A = vec4(col * a, a); }
    else { // 365 a tidal ring's raised crest (a quad standing on its stretch of the ring: uv.x along it, uv.y -1 its top .. 1 the floor): translucent deep teal rising to a curling lip; v_q.x the stretch's start along the ring (tiles), v_q.y 1 its left end fades, 2 its right, 3 both; v_q.z its length (tiles)
      float L0 = v_q.x + (u.x + 1.0) * 0.5 * v_q.z, fl = floor(v_q.y + 0.001), y = (1.0 - u.y) * 0.5;   // (y 0 the floor .. 1 the quad's top)
      float hc = 0.62 + 0.18 * n2(vec2(L0 * 1.3, tt * 0.6)) + 0.08 * sin(L0 * 2.3 + tt * 2.0), lip = smoothstep(hc + 0.04, hc - 0.02, y), face = smoothstep(0.0, 0.08, y);
      float ends = (mdB(fl, 1.0) > 0.5 ? smoothstep(-1.0, -0.2, u.x) : 1.0) * (mdB(fl, 2.0) > 0.5 ? smoothstep(1.0, 0.2, u.x) : 1.0);
      vec3 c = mix(vec3(0.02, 0.12, 0.26), vec3(0.08, 0.42, 0.6), smoothstep(0.1, hc, y)); float cu = exp(-sq((y - hc + 0.12) / 0.05));
      c = mix(c, vec3(0.01, 0.06, 0.16), cu * 0.6);   // (the shade under the curl)
      float a = lip * face * ends * (0.38 + 0.4 * smoothstep(0.2, hc, y)); A = vec4(c * a, a); }
    gl_FragColor = A * v_c.a; }
  /*</MD-FX>*/
  /*<GE-FX solids 368, 371, 374, 386, 387 (v451 GE, v455 GE2: 20k5ye-wind-goldeneagle.js, the Golden Eagle: a wave's standing body, the shade and dust under its trail, a golden feather, a pebble, a leaf)>*/
  else if ((v_k > 367.5 && v_k < 368.5) || (v_k > 370.5 && v_k < 371.5) || (v_k > 373.5 && v_k < 374.5) || (v_k > 385.5 && v_k < 387.5) /* v455 GE2 */) { vec4 A = vec4(0.0);
    if (v_k > 385.5) { // (v455 GE2) 386 a pebble lifted by a front (uv the stone's box: a lumpy, lit stone; v_c its colour; v_q.x seed); 387 a leaf torn off foliage (uv.x -1 its stalk .. 1 its tip, uv.y across; v_c its colour; v_q.x seed, v_q.y its curl)
      if (v_k < 386.5) { float sh = n2(u * 2.5 + v_q.x * 9.0), r2 = length(u * vec2(1.0, 1.15)) + (sh - 0.5) * 0.3, a = smoothstep(1.0, 0.82, r2); vec3 nr = normalize(vec3(u.x, u.y, 0.75)); float lt = clamp(dot(nr, normalize(vec3(-0.5, -0.6, 0.65))), 0.0, 1.0);
        A = vec4(col * (0.42 + 0.8 * lt) * (0.85 + 0.3 * h1(vec2(v_q.x, 3.0))) * a, a); }
      else { float x = u.x, yy = u.y - v_q.y * (x * x - 1.0) * 0.4, w = 0.62 * pow(max(0.0, 1.0 - x * x), 0.75) * (0.8 + 0.2 * x), q = yy / max(w, 0.001), a = smoothstep(1.0, 0.82, abs(q)) * smoothstep(-1.0, -0.88, x), rib = exp(-sq(yy / 0.05)) * 0.35;
        A = vec4(col * (0.62 + 0.42 * (0.5 + 0.5 * q)) * (1.0 + rib) * (0.85 + 0.3 * h1(vec2(v_q.x, 5.0))) * a, a); } }
    else if (v_k < 374.0) { // 368, 371 a stretch of a wave's crescent: uv.x along the stretch; v_q.x its left end across the crescent (-1 .. 1), v_q.y its width (same units) + 4 x its end flags (1 the left end fades, 2 the right), v_q.z the distance run (tiles) + 37 x the wave; v_c.r 1 the final wave
      float fl = floor(v_q.y / 4.0 + 0.001), duu = v_q.y - fl * 4.0, uu = v_q.x + (u.x + 1.0) * 0.5 * duu, tip = 1.0 - smoothstep(0.75, 1.0, abs(uu)), fin = v_c.r;
      float ends = (mod(fl, 2.0) > 0.5 ? smoothstep(-1.0, -0.3, u.x) : 1.0) * (fl > 1.5 ? smoothstep(1.0, 0.3, u.x) : 1.0);
      if (v_k < 368.5) { // 368 its standing body (the quad stands on the stretch, leaning ahead: uv.y 1 the floor .. -1 its top): a translucent jade sheet rising to the lip, densest just under it
        float y = (1.0 - u.y) * 0.5, pr = 0.8 * pow(max(0.0, 1.0 - uu * uu), 0.6) * (0.9 + 0.1 * n2(vec2(uu * 6.0 + v_q.z * 0.7, v_q.z * 0.3))), lay = v_c.g;   // (v456 GE3: the crest at 0.8 (a bloom above it); v_c.g the sheet: the far ones thinner)
        float a = smoothstep(pr + 0.01, pr - 0.05, y) * smoothstep(0.0, 0.3, y) * (0.06 + 0.26 * smoothstep(0.15, pr, y)) * (1.0 + 0.3 * fin) * tip * ends * (lay < 0.25 ? 1.0 : fin > 0.5 && lay < 0.75 ? 0.7 : lay < 0.75 ? 0.45 : 0.28);
        vec3 c = mix(vec3(0.02, 0.2, 0.15), vec3(0.06, 0.42, 0.32), smoothstep(0.2, pr, y));
        float ub = exp(-sq((y - pr + 0.075 + 0.03 * fin) / (0.035 + 0.01 * fin))) * step(y, pr) * tip * ends * (lay < 0.25 ? 1.0 : 0.4) /* v456 GE3 */; c = mix(c, vec3(0.0, 0.07, 0.05), ub * 0.6); a = max(a, ub * (0.32 + 0.1 * fin));   // (v455 GE2: the shade under the thick rim: the rim reads as a rolled edge)
        A = vec4(c * a, a); }
      else { // 371 the shade on the floor under its trail (uv.y -1 a little ahead of the front .. 1 the trail's end): soft and low, so the wave reads on a pale floor
        float bk = ((u.y + 1.0) * 0.5 - 0.12) / 0.88, a = smoothstep(-0.06, 0.03, bk) * pow(max(0.0, 1.0 - bk), 2.0) * 0.3 * (1.0 + 0.4 * fin) * tip * ends;
        float du = n2(vec2(uu * 7.0 + v_q.z * 0.6, bk * 4.0 - v_q.z * 1.4)) * 0.6 + n2(vec2(uu * 17.0 - v_q.z, bk * 9.0 - v_q.z * 2.3)) * 0.4, ad = smoothstep(0.42, 0.78, du) * exp(-max(bk, 0.0) / (0.16 + 0.06 * fin)) * smoothstep(-0.04, 0.06, bk) * (0.3 + 0.12 * fin) * tip * ends;   // (v455 GE2: the moving dust crescent rolled up just behind the front) (v456 GE3: fainter, 0.42 + 0.18 fin before: the longer trail stretched it into hatching)
        A = vec4(vec3(0.5, 0.43, 0.33) * ad + vec3(0.01, 0.06, 0.045) * a * (1.0 - ad), ad + a * (1.0 - ad)); } }
    else { // 374 a golden feather (uv.x -1 the quill .. 1 the tip, uv.y across): its vane round a curved rachis, gold paling to the tip, fine barbs, a champagne edge; v_q.x seed, v_q.y the rachis's curve, v_q.z how far it has burnt away (0..1: its edges glowing as it goes)
      float x = u.x, yy = u.y - v_q.y * (x * x - 1.0) * 0.3, w = 0.36 * sqrt(max(0.0, 1.0 - x * x)) * (0.75 + 0.25 * smoothstep(-1.0, 0.0, x)), rq = yy / max(w, 0.001), sd = v_q.x, bn = clamp(v_q.z, 0.0, 1.0);
      float vane = smoothstep(1.0, 0.78, abs(rq)) * smoothstep(-0.98, -0.82, x), quill = exp(-sq(yy / 0.035)) * smoothstep(-1.0, -0.92, x) * (1.0 - smoothstep(0.85, 0.98, x)), bb = fract(x * 9.0 + abs(rq) * 1.6 + sd * 3.0);
      vec3 c = mix(vec3(0.62, 0.38, 0.12), vec3(0.98, 0.8, 0.42), 0.5 + 0.5 * x) * (0.88 + 0.12 * smoothstep(0.2, 0.6, bb)) * (0.85 + 0.25 * h1(vec2(sd, 1.0)));
      c = mix(c, vec3(1.0, 0.94, 0.75), smoothstep(0.6, 0.95, abs(rq)) * 0.5); c = mix(c, vec3(1.0, 0.95, 0.82), quill * 0.8);
      float burnt = bn * smoothstep(0.25, 0.85, n2(u * 3.0 + sd * 7.0) + bn * 0.55), a = max(vane, quill) * (1.0 - burnt);
      c = mix(c, vec3(1.0, 0.86, 0.48), bn * 0.45); A = vec4(min(c, vec3(1.0)) * a, a); }
    gl_FragColor = A * v_c.a; }
  /*</GE-FX>*/
  /*<DS-FX solid 244 (v433 DS: 20r3-dune-sky.js, the Mouth Beneath the Dunes' far views)>*/
  else if (v_k > 243.5 && v_k < 244.5) { // 244 a veil of blowing sand or mist (solid, laid over): a long bank streaming along x, thinning to its rim, its upper side in the light (uv.x along -1..1, uv.y -1 its top .. 1 its foot); v_q.x its streaming speed, v_q.y seed, v_q.z its density; v_c its colour
    float sd = v_q.y * 23.0, tt = u_t * v_q.x; vec2 p = vec2(u.x * 2.4 + sd, u.y * 1.2 + sd * 0.37);
    float f = n2(p * vec2(1.0, 2.0) - vec2(tt * 0.07, 0.0)) * 0.55 + n2(p * vec2(2.3, 4.4) + vec2(3.1 - tt * 0.11, 1.3)) * 0.3 + n2(p * vec2(5.1, 9.0) - vec2(tt * 0.19, 0.0)) * 0.15;
    float yb = u.y + 0.18 * sin(u.x * 2.7 + sd) + 0.1 * sin(u.x * 6.1 - tt * 0.05 + sd * 2.0), env = (1.0 - smoothstep(0.4, 1.0, abs(u.x))) * (1.0 - smoothstep(0.1, 0.95, abs(yb)));
    float streak = 0.72 + 0.4 * n2(vec2(u.x * 1.6 - tt * 0.25, u.y * 13.0 + sd));
    float a = smoothstep(0.3, 0.78, f) * env * streak * v_q.z * v_c.a; vec3 c = mix(col * 0.8, min(col * 1.3 + 0.07, vec3(1.0)), clamp(0.55 - yb * 0.7 + (f - 0.5) * 0.8, 0.0, 1.0));
    gl_FragColor = vec4(c * a, a); }
  /*</DS-FX>*/
/*<W>*/  else if (v_k > 32.5 && v_k < 33.5) { // (v370, wind) the body of a blade of wind (solid): deep emerald toward its sharp outer edge, its
    // opacity fading toward the inner edge, streaked as the air races along it; v_q.x span + 10 x mode, v_q.y seed, v_q.z thickness
    vec4 B = wbl(u, v_q.x, v_q.z); float d = B.x, rr = r, md = floor(v_q.x / 10.0), along = md < 0.5 ? pow(clamp(1.0 - B.y, 0.0, 1.0), 1.3) : md < 1.5 ? 1.0 - smoothstep(0.7, 1.0, B.y) : 1.0;
    float outer = 1.0 - smoothstep(0.796, 0.806, rr), prof = pow(clamp(1.0 - d, 0.0, 1.0), 1.7) * step(0.0, d + 0.02), st = fbm(vec2(B.w * 3.0 - t * 2.5, d * 4.0 + v_q.y));
    float a = min(1.0, 1.05 * pow(clamp(1.0 - d, 0.0, 1.0), 0.9) * step(0.0, d + 0.02) * along * (0.72 + 0.4 * st)) * outer * B.z * v_c.a; vec3 c = mix(col * 0.55, col, clamp(1.0 - d, 0.0, 1.0) * (0.7 + 0.3 * st));   /* (v371: a firmer body, so a blade reads on a pale floor) */ gl_FragColor = vec4(c * a, a); }
  else if (v_k > 35.5 && v_k < 36.5) { // (v370, wind) shade under wind (solid), so it reads on a pale floor: a soft swirling disc (v_q.x 0)
    // or a funnel's body (v_q.x 1 + its foot's width), streaked; v_q.z its density
    float a = 0.0, sh = 0.0;
    if (v_q.x < 0.5) { float f = fbm(vec2(atan(u.y, u.x) * 2.0 + t * 0.6, r * 3.0 - t * 0.4) + v_q.y); a = (1.0 - smoothstep(0.25 + 0.2 * f, 1.0, r)) * (0.55 + 0.45 * f); sh = f; }
    else { float h = (1.0 - u.y) * 0.5; vec2 fw = wfun(h, v_q.x - 1.0, t); float x = (u.x - fw.x) / fw.y, f = fbm(vec2(asin(clamp(x, -1.0, 1.0)) * 2.0 + h * 5.0 - t * 2.5, h * 4.0) + v_q.y);
      a = (1.0 - smoothstep(0.5, 1.0, abs(x))) * smoothstep(0.0, 0.1, h) * (1.0 - smoothstep(0.72 + 0.15 * f, 0.98, h)) * (0.45 + 0.55 * f); sh = f; }
    a *= v_q.z * v_c.a; vec3 c = mix(col * 0.5, col, sh); gl_FragColor = vec4(c * a, a); }
  else if (v_k > 38.5 && v_k < 39.5) { // (v370, wind) the body of a ribbon of wind (solid; uv.x along, uv.y across): v_q.x 0 both edges
    // bright, 1 the edge at +y; v_q.y seed, v_q.z its flow
    float e = v_q.x > 0.5 ? (u.y + 1.0) * 0.5 : abs(u.y), af = 1.0 - smoothstep(0.65, 1.0, abs(u.x)), st = fbm(vec2(u.x * 2.0 - t * v_q.z, u.y * 3.0 + v_q.y));
    float a = min(1.0, pow(e, 1.1) * (1.0 - smoothstep(0.9, 0.98, e)) * af * (0.65 + 0.5 * st) * 0.95) * v_c.a; vec3 c = mix(col * 0.45, col, e); gl_FragColor = vec4(c * a, a); }
  else if (v_k > 39.5 && v_k < 40.5) { // (v376, Sun Wheel) a blade of the sun (solid): a golden crescent bulging toward +x, its horns at
    // (-0.06, +-0.92); a dark bronze rim so it reads on a pale floor, gold deepening to amber toward its inner edge, a white-hot
    // sharpened outer edge, engraved rays and a gleam running along it. v_q.x the gleam's place along it (-1..1), v_q.y seed, v_q.z heat
    float d1 = 0.92 - r, d2 = length(u - vec2(-0.36, 0.0)) - 0.97, s = min(d1, d2), an = atan(u.y, u.x), w = clamp(d1 / max(d1 + max(d2, 0.0), 0.001), 0.0, 1.0);
    float a = smoothstep(-0.006, 0.012, s), ray = smoothstep(0.6, 0.97, abs(sin(an * 10.0 + v_q.y))) * smoothstep(0.05, 0.09, d1) * smoothstep(0.02, 0.05, d2);
    vec3 deep = col * vec3(0.62, 0.4, 0.14), c = mix(min(col * 1.12 + 0.06, vec3(1.0)), deep * 1.5, smoothstep(0.1, 0.95, w));
    c = mix(c, deep, ray * 0.4) * (0.9 + 0.1 * fbm(vec2(an * 6.0, r * 8.0) + v_q.y));
    float gl = exp(-sq((u.y - v_q.x) / 0.2)) * (1.0 - w * 0.7), edge = 1.0 - smoothstep(0.035, 0.085, d1);
    c = mix(c, vec3(1.0, 0.98, 0.86), clamp(gl * 0.75 + edge * (0.55 + 0.45 * v_q.z), 0.0, 1.0));
    c = mix(c, vec3(0.3, 0.16, 0.03), (1.0 - smoothstep(0.016, 0.034, d1)) * 0.85 + (1.0 - smoothstep(0.02, 0.05, d2)) * 0.95 * step(d2, d1));   /* (the rim: a hair along the sharp edge, firmer along the inner) */
    a *= v_c.a; gl_FragColor = vec4(min(c, vec3(1.0)) * a, a); }
/*</W>*/  else { vec3 L = vec3(0.0);
    /*<GB-FX kinds 176..191 (v423 GB: 20x2-ambrel-gl.js, 20x3-calyx-gl.js)>*/
    if (v_k > 175.5 && v_k < 191.5) { float tt = u_t;
      if (v_k < 176.5) { // 176 a lane of falling pollen seen from above (uv.x along, uv.y across): a soft gold haze, motes drifting down the screen through it, glints; v_q.x the half length (tiles), v_q.y seed, v_q.z the lane's angle (for the screen's down)
        float hl = max(v_q.x, 0.5), hw = 1.15; vec2 b = vec2(u.x * hl, u.y * hw), dn = vec2(sin(v_q.z), cos(v_q.z)), pr = vec2(-dn.y, dn.x);
        float sp = 0.0; for (int k = 0; k < 3; k++) { float fk = float(k), s = 2.0 + fk * 0.9; vec2 q = (b + dn * (-tt * (1.3 + fk * 0.45) - fk * 3.7)) * s + v_q.y * (fk + 1.0); vec2 gi = floor(q), gf = fract(q) - 0.5, of = (vec2(h1(gi + 1.3), h1(gi + 7.1)) - 0.5) * 0.5;
          float hh = h1(gi + fk * 11.0 + v_q.y); vec2 dd = gf - of; float al2 = dot(dd, dn), ac = dot(dd, pr);
          sp += step(0.55, hh) * exp(-ac * ac * 260.0 - al2 * al2 * 40.0) * (0.55 + 0.45 * sin(tt * (3.0 + hh * 6.0) + hh * 30.0)) * (1.0 - fk * 0.22); }
        float side = 1.0 - smoothstep(0.62, 1.0, abs(u.y)), ends = 1.0 - smoothstep(0.86, 1.0, abs(u.x)), hz = (0.5 + 0.5 * fbm(vec2(b.x * 0.6 + v_q.y, b.y * 0.9 - tt * 0.35))) * exp(-u.y * u.y * 1.6);
        L = (col * hz * 0.32 + mix(col, vec3(1.0), 0.6) * sp * 0.95) * side * ends; }
      else if (v_k < 177.5) { // 177 a sheet of moonlight: the triangle from the floor under its source (uv -1,-1) along the floor (uv.x) and up to its source (uv.y): rays stirring from the source, motes drifting in it, its slanted edge brightest; v_q.y seed, v_q.z the motes
        float su = u.x * 0.5 + 0.5, sv = u.y * 0.5 + 0.5, e = 1.0 - su - sv, rq = su / max(1.0 - sv, 0.02);
        float ins = smoothstep(-0.01, 0.07, e) * smoothstep(0.0, 0.05, su) * smoothstep(0.0, 0.03, sv + 0.02);
        float rays = 0.55 + 0.45 * fbm(vec2(rq * 9.0 + v_q.y, (1.0 - sv) * 1.5 - tt * 0.25)), mot = pow(n2(vec2(su * 34.0 + v_q.y, sv * 14.0 - tt * 1.1)), 14.0) * 4.0 * v_q.z;
        float fall = 0.22 + 0.4 * pow(1.0 - sv, 1.5) + 0.35 * exp(-sv * 18.0);
        L = (col * fall * rays + mix(col, vec3(1.0), 0.7) * exp(-e * e / 0.0016) * 0.45 + vec3(1.0) * mot) * ins; }
      else if (v_k < 178.5) { // 178 a wing scale tumbling (uv.x toward its tip): a pearl teardrop, iridescent as it turns, a bright rim, a soft halo; v_q.x its turn (its width the cosine), v_q.y seed
        float fw = max(0.12, abs(cos(v_q.x))), x = u.x, w = 0.52 * fw * sqrt(max(0.0, 1.0 - x * x)) * (1.0 - 0.45 * max(x, 0.0)), dd = abs(u.y) - w, ins = 1.0 - smoothstep(-0.03, 0.03, dd) ;
        float hue = v_q.x * 1.3 + x * 1.5 + v_q.y; vec3 ir = 0.55 + 0.45 * cos(vec3(0.0, 2.1, 4.2) + hue);
        vec3 bodyc = mix(col, ir, 0.55) * (0.55 + 0.45 * abs(sin(v_q.x))) + vec3(1.0) * exp(-sq(dd / 0.04)) * 0.6 * ins;
        L = bodyc * ins + col * exp(-r * r * 3.0) * 0.28 * (1.0 - ins); L *= 1.0 - smoothstep(0.85, 1.0, r); }
      else if (v_k < 179.5) { // 179 a thorny strand of vine light along a lane (uv.x along, uv.y across): a winding bright line, barbs off it, light running out along it; v_q.x its length in its widths, v_q.y seed, v_q.z how near the lash (0..1)
        float asp = max(v_q.x, 1.0), x = u.x * asp, yc = 0.32 * sin(x * 1.1 + v_q.y + tt * 1.6) * (0.6 + 0.4 * v_q.z), dy = u.y - yc, core = exp(-dy * dy / 0.006), halo = exp(-dy * dy / 0.08);
        float bx = fract(x * 0.9 + v_q.y), bar = exp(-sq((dy - (bx - 0.5) * 0.7 * sign(sin(floor(x * 0.9 + v_q.y) * 2.3))) / 0.05)) * smoothstep(0.5, 0.2, abs(bx - 0.5)) * step(abs(dy), 0.42);
        float run = 0.55 + 0.45 * pow(0.5 + 0.5 * sin(x * 0.8 - tt * 5.0 * (0.4 + v_q.z)), 3.0), ends = smoothstep(-1.0, -0.9, u.x) * (1.0 - smoothstep(0.85, 1.0, u.x));
        L = (col * (halo * 0.35 + bar * 0.5) + mix(col, vec3(1.0), 0.6) * core * 0.9) * run * ends * (1.0 - smoothstep(0.8, 1.0, abs(u.y))); }
      else if (v_k < 180.5) { // 180 a petal of light (uv.x toward its tip): cream at its heart, gold toward its rim, a vein down it, a soft halo; v_q.x its turn (its width the cosine), v_q.y seed
        float fw = max(0.15, abs(cos(v_q.x))), x = u.x, w = 0.5 * fw * pow(max(0.0, 1.0 - x * x), 0.6) * (1.0 - 0.3 * x), dd = abs(u.y) - w, ins = 1.0 - smoothstep(-0.04, 0.04, dd), vein = exp(-sq(u.y / (0.05 * fw))) * smoothstep(1.0, -0.4, x);
        L = (mix(vec3(1.0, 0.96, 0.84), col, smoothstep(0.0, 1.0, (abs(u.y) / max(w, 0.01)))) * (0.7 + 0.3 * abs(sin(v_q.x))) + vec3(1.0) * vein * 0.35) * ins + col * exp(-r * r * 3.0) * 0.25 * (1.0 - ins); L *= 1.0 - smoothstep(0.85, 1.0, r); }
      else { L = vec3(0.0); } }
    /*</GB-FX>*/
    else if (v_k > 119.5 && v_k < 135.5) { // (v418 AB) Abaddon, the Eternal Moonlight (20g2-abaddon-moves.js): its light. v_c its colour
      float tt = u_t, an = atan(u.y, u.x);
      if (v_k < 120.5) { // 120 a crescent's trail: an arc of radius 0.8 in its quad, its head at angle v_q.x, v_q.y its span back (radians), v_q.z its band's thickness (of the radius): a sharp white outer cutting edge, light fading inward across the band and back along it
        float s = mod(v_q.x - an + 0.04, 6.2831853) - 0.04, v = s / max(v_q.y, 0.05), th = max(v_q.z, 0.01) * 0.8 * (1.0 - 0.65 * clamp(v, 0.0, 1.0)), x = (0.8 - r) / th;
        float cut = exp(-max(x, 0.0) * 2.6) * (1.0 - smoothstep(0.85, 1.0, x)) * exp(-max(-x, 0.0) * 22.0), tail = pow(clamp(1.0 - v, 0.0, 1.0), 1.6) * smoothstep(-0.04, 0.02, v), sh = 0.75 + 0.35 * n2(vec2(s * 9.0 - tt * 3.0, x * 2.0));
        L = (col * cut * 0.9 + mix(col, vec3(1.0), 0.75) * exp(-x * x * 40.0) * step(-0.2, x) * 0.9) * tail * sh + vec3(0.9, 0.95, 1.0) * exp(-sq(s / 0.06)) * exp(-x * x * 6.0) * 0.8 * step(-0.04, v);
        L *= 1.0 - smoothstep(0.92, 1.0, r); }
      else if (v_k < 121.5) { // 121 a lunar seal (a unit disc, on the floor or in the sky as its quad lays it): rings, a band of eight moon phases, runes, spokes, a star at its heart; drawn on from the middle out (v_q.x 0..1), turned by v_q.y (radians), v_q.z its strength
        float a2 = an + v_q.y, d = 9.0, sct = 0.785398;
        d = min(d, abs(r - 0.95) / 0.012); d = min(d, abs(r - 0.885) / 0.007); d = min(d, abs(r - 0.62) / 0.008); d = min(d, abs(r - 0.36) / 0.007);
        float ca = mod(a2 + sct * 0.5, sct) - sct * 0.5, k = floor((a2 + sct * 0.5) / sct), ph = (mod(k, 8.0) - 3.5) / 3.5; vec2 cp = vec2(r * cos(ca) - 0.755, r * sin(ca));
        d = min(d, abs(max(length(cp) - 0.07, -(length(cp - vec2(ph * 0.06, 0.012)) - 0.062))) / 0.006);
        float ra = a2 * 5.7296, rn = fract(ra); if (r > 0.885 && r < 0.95 && h1(vec2(floor(ra), 3.0)) > 0.35) d = min(d, abs(rn - 0.5) / 0.09);
        float sp = fract(a2 * 1.9099); if (r > 0.36 && r < 0.62) d = min(d, abs(sp - 0.5) * r * 0.5236 / 0.006);
        d = min(d, abs(r - 0.3 * (0.25 + 0.75 * pow(1.0 - abs(sin(a2 * 4.0)), 6.0))) / 0.008);
        float core = exp(-d * d * 0.5), halo = exp(-d * 0.6), rv = smoothstep(r - 0.1, r + 0.02, v_q.x * 1.1);
        L = (col * halo * 0.35 + mix(col, vec3(1.0), 0.6) * core * 0.9 + col * 0.12 * (1.0 - r)) * rv * v_q.z;
        L *= 1.0 - smoothstep(0.96, 1.0, r); }
      else if (v_k < 122.5) { // 122 the Lunar Carapace's field round the pet (a sphere seen in its quad: uv a unit disc): panels on the sphere turning by v_q.y, their seams lit, each panel pulsing on its own; a fresnel rim; v_q.x a hit's ripple (its age 0..1, 0 none) spreading over the sphere from the direction v_q.z (radians)
        if (r < 1.0) { float z = sqrt(1.0 - r * r); vec3 p = vec3(u.x, -u.y, z); float cy = cos(v_q.y), sy = sin(v_q.y); vec3 q = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);
          float lat = asin(clamp(q.y, -1.0, 1.0)), lon = atan(q.x, q.z), ry = lat / 3.14159 * 7.0 + 3.5, iy = floor(ry), fy = fract(ry);
          float cols = max(3.0, floor(cos((iy + 0.5) / 7.0 * 3.14159 - 1.5708) * 14.0)), rx = (lon / 6.2831853 + 0.5) * cols + 0.5 * mod(iy, 2.0), ix = floor(rx), fx = fract(rx);
          float sm = exp(-sq(min(min(fy, 1.0 - fy), min(fx, 1.0 - fx))) / 0.0016), pc = h1(vec2(ix, iy) + 0.37), pls = 0.5 + 0.5 * sin(tt * (1.5 + pc * 2.0) + pc * 6.28), fr = pow(1.0 - z, 2.2), rim = exp(-sq((r - 0.985) / 0.02));
          vec3 hd = normalize(vec3(cos(v_q.z), -sin(v_q.z) * 0.6, 0.5)); float dh = acos(clamp(dot(p, hd), -1.0, 1.0)), rp = v_q.x > 0.0 ? exp(-sq((dh - v_q.x * 2.2) / 0.16)) * (1.0 - v_q.x) : 0.0;
          L = col * (0.06 + 0.5 * fr + sm * (0.35 + 0.4 * pls) * (0.4 + 0.6 * fr) + pls * 0.05) + mix(col, vec3(1.0), 0.6) * (rim * 0.7 + rp * 1.2 + sm * rp * 1.5); }
        L *= 1.0 - smoothstep(0.97, 1.0, r); }
      else if (v_k < 123.5) { // 123 an eclipse's corona round a black disc of radius v_q.x (uv): a white-blue limb, streamers licking out through 3D noise; v_q.y seed, v_q.z strength
        float h = r - v_q.x; vec2 dr = u / max(r, 0.001); float fl = fbm3(vec3(dr * 2.4, r * 2.0 - tt * 0.6) + v_q.y), fl2 = fbm3(vec3(dr * 7.0, r * 5.0 - tt * 1.4) + v_q.y * 2.0), reach = 0.08 + 0.7 * fl * fl;
        L = (col * smoothstep(-0.01, 0.01, h) * exp(-max(h, 0.0) / max(reach, 0.02) * 2.5) * (0.5 + 0.8 * fl2) + mix(col, vec3(1.0), 0.7) * exp(-h * h / 0.00012) * 1.4) * v_q.z;
        L *= 1.0 - smoothstep(0.85, 1.0, r); }
      else if (v_k < 125.5) { // 125 a lunar shockwave: a shell at radius v_q.x (uv), v_q.y its rim's width, v_q.z strength: a sharp bright rim, a faint sphere inside it brightening toward its limb, streaks round it
        float R0 = max(v_q.x, 0.01), w = max(v_q.y, 0.004), h = r - R0, ns = 0.7 + 0.5 * n2(vec2(an * 9.0, tt * 2.0)), ins = r < R0 ? 0.12 / sqrt(max(0.05, 1.0 - sq(r / R0))) : 0.0;
        L = (mix(col, vec3(1.0), 0.6) * exp(-h * h / (w * w)) * ns + col * exp(-max(-h, 0.0) / (w * 4.0)) * step(h, 0.0) * 0.35 + col * min(ins, 0.6) * 0.5) * v_q.z;
        L *= 1.0 - smoothstep(0.94, 1.0, r); }
      else if (v_k < 126.5) { // 126 an inverted gravity field on the floor (uv a unit disc): rings drifting inward, three log-spiral arms turning (v_q.y their spin), points of light flowing to the middle; v_q.x its opening 0..1, v_q.z strength
        float ring = 0.0; for (int i = 0; i < 5; i++) { float rr = fract(float(i) * 0.2 - tt * 0.35); ring += exp(-sq((r - rr) / 0.012)) * smoothstep(0.0, 0.2, rr) * (1.0 - rr * 0.5); }
        float sw = an + v_q.y * tt + 3.2 * log(r + 0.05), arms = pow(0.5 + 0.5 * cos(3.0 * sw), 8.0) * smoothstep(0.05, 0.3, r), rim = exp(-sq((r - 0.97) / 0.015)) + 0.5 * exp(-sq((r - 0.9) / 0.006)), dots = pow(n2(vec2(sw * 4.0, r * 12.0 + tt * 3.0)), 8.0) * 3.0;
        L = (col * (ring * 0.6 + arms * 0.5 + dots * 0.5 + 0.08 * (1.0 - r)) + mix(col, vec3(1.0), 0.6) * rim) * v_q.z * smoothstep(r - 0.08, r + 0.02, v_q.x * 1.06);
        L *= 1.0 - smoothstep(0.98, 1.0, r); }
      else if (v_k < 128.5) { // 128 a filament of light (uv.x along -1..1, uv.y across): pulses flowing along it at v_q.x, v_q.y seed, its ends fading
        float al = u.x * 0.5 + 0.5, pl = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(al * 14.0 - tt * v_q.x + v_q.y), 4.0);
        L = (col * exp(-u.y * u.y * 6.0) * 0.6 + mix(col, vec3(1.0), 0.7) * exp(-u.y * u.y * 40.0)) * pl * (1.0 - smoothstep(0.7, 1.0, abs(u.x))); }
      else if (v_k < 129.5) { // 129 a crescent shard of moonlight (its quad turned as it tumbles): a disc less an offset disc, white at its edge
        float d = max(r - 0.62, -(length(u - vec2(0.24, 0.1)) - 0.55)); L = mix(col, vec3(1.0), 0.6) * exp(-max(d, 0.0) * 40.0) * smoothstep(-0.3, 0.0, d) * 0.9 + col * exp(-max(d, 0.0) * 8.0) * 0.4; L *= 1.0 - smoothstep(0.9, 1.0, r); }
      else if (v_k < 130.5) { // 130 a tidal wave's crest (a ring at radius v_q.x, on the floor as its quad squashes it): a foaming white front, sapphire water trailing inward over v_q.y, v_q.z strength
        float h = r - v_q.x, f = fbm(vec2(an * 10.0, r * 14.0 - tt * 3.0) + 2.0), fr = exp(-sq(h / 0.022)) * (0.6 + 0.6 * f), tr = step(h, 0.0) * exp(h / max(v_q.y, 0.01)) * (0.4 + 0.6 * f);
        L = (vec3(0.9, 0.96, 1.0) * fr * 1.1 + col * tr * 0.55 + col * exp(-sq(h / 0.06)) * 0.4) * v_q.z; L *= 1.0 - smoothstep(0.94, 1.0, r); }
      else if (v_k < 131.5) { // 131 moonlit mist (a soft cloud thinning to its rim; v_q.x its drift, v_q.y seed, v_q.z density) with a glitter of droplets in it
        float f = fbm(u * 2.2 + vec2(tt * 0.12 * v_q.x, -tt * 0.08) + v_q.y), g = pow(n2(u * 30.0 + v_q.y + tt * 0.5), 14.0) * 4.0;
        L = col * f * (1.0 - smoothstep(0.3, 1.0, r)) * v_q.z * 0.6 + vec3(0.9, 0.95, 1.0) * g * (1.0 - smoothstep(0.5, 1.0, r)) * v_q.z; }
      else { // (v420 AP) 132 the Lunar Heart's light (uv a unit disc; the orb's radius v_q.x of it): a white-hot inner core, a luminous limb on the orb, water-light turning inside it, a soft feathered bloom falling off smoothly to nothing at the quad's rim, faint slow rays; v_q.y its pulse 0..1, v_q.z strength
        float R0 = max(v_q.x, 0.02), q = r / R0, pl = 0.85 + 0.3 * v_q.y, sw = an + tt * 0.6 - 2.5 * q;
        float core = exp(-q * q * 11.0) * 0.85 * pl, limb = exp(-sq((q - 0.93) / 0.07)) * 0.4, inner = (1.0 - smoothstep(0.75, 1.02, q)) * (0.2 + 0.35 * pow(0.5 + 0.5 * sin(sw * 3.0 + fbm(u / R0 * 1.6 + tt * 0.25) * 4.0), 3.0));
        float bloom = 0.36 * exp(-max(q - 0.6, 0.0) * 1.1) * (1.0 - smoothstep(0.3, 1.0, r)) * pl, rays = pow(0.5 + 0.5 * cos(an * 7.0 + tt * 0.3) * cos(an * 3.0 - tt * 0.2), 6.0) * exp(-max(q - 1.0, 0.0) * 1.6) * step(1.0, q) * 0.22;
        L = (mix(col, vec3(1.0), 0.85) * core + mix(col, vec3(1.0), 0.5) * limb + col * inner + col * max(bloom, 0.0) + mix(col, vec3(1.0), 0.3) * rays) * v_q.z;
        L *= 1.0 - smoothstep(0.8, 1.0, r); } }
    /*<GO-FX kinds 168..171 (v423 GO: 20x1-orrubel-gl.js, Orrubel the Seed-Mother)>*/
    else if (v_k > 167.5 && v_k < 171.5) { float an = atan(u.y, u.x);
      if (v_k < 168.5) { // 168 a fan of pollen light on the moss (its source at the quad's centre, uv.x along the fan): v_q.x its half-spread (radians), v_q.y seed, v_q.z the mode: 0..1 a tell gathering (its strength: a soft wash, its sides and rim brighter, motes drifting in), 1 + k the breath pouring (billowing gold streaming out, motes riding it)
        float sp = max(v_q.x, 0.05), br = step(1.0, v_q.z), pr = clamp(v_q.z - br, 0.0, 1.0), ang = 1.0 - smoothstep(sp * 0.8, sp * 1.05, abs(an)), rad = smoothstep(0.03, 0.18, r) * (1.0 - smoothstep(0.84, 1.0, r)), m0 = ang * rad;
        float side = exp(-sq((abs(an) - sp * 0.92) / (sp * 0.09))) * rad, arc = exp(-sq((r - 0.9) / 0.05)) * ang * (1.0 - smoothstep(0.95, 1.0, r));
        float fl = br > 0.5 ? -3.2 : 1.1; vec2 q = vec2(r * 6.0 + t * fl, an / sp * 2.0); float cl = fbm(q), cl2 = fbm(q * 2.3 + 4.1);
        vec2 g = vec2(r * 16.0 + t * fl * 2.6, an / sp * 5.0), gi = floor(g), gf = fract(g) - 0.5; float mote = smoothstep(0.2, 0.0, length(gf - (vec2(h1(gi + 3.1), h1(gi + 7.7)) - 0.5) * 0.55)) * step(0.6, h1(gi));
        if (br < 0.5) L = col * (m0 * (0.12 + 0.3 * pr) * (0.5 + 0.7 * cl) + (side + arc) * (0.25 + 0.5 * pr) + mote * m0 * (0.5 + 0.8 * pr));
        else L = (col * m0 * (0.5 + 1.1 * cl * cl2) * (0.55 + 0.45 * (1.0 - r)) + vec3(1.0, 0.96, 0.82) * mote * m0 * 1.3 + col * side * 0.35) * pr; }
      else if (v_k < 169.5) { // 169 roots breaking the moss (uv a unit disc): seven warped root-veins reaching out from the middle as v_q.x goes 0..1 (a tell), then 1..2 the burst: a white-jade flash dying, the veins cooling; v_q.y seed
        float pg = v_q.x, tl = clamp(pg, 0.0, 1.0), af = clamp(pg - 1.0, 0.0, 1.0), vs = 0.0;
        for (int i = 0; i < 7; i++) { float fi = float(i), a0 = (fi + h1(vec2(fi, v_q.y))) * 0.8976 + 0.4 * sin(r * 5.0 + fi * 1.7 + v_q.y), da = abs(mod(an - a0 + 3.1416, 6.2832) - 3.1416) * r, reach = tl * (0.55 + 0.4 * h1(vec2(fi + 3.0, v_q.y))), w = 0.045 * (1.0 - 0.5 * r) + 0.015;
          vs += exp(-sq(da / w)) * (1.0 - smoothstep(reach - 0.12, reach, r)); }
        float crk = smoothstep(0.08, 0.0, abs(fbm(u * 4.0 + v_q.y) - 0.5)) * (1.0 - smoothstep(tl * 0.5, tl * 0.8, r)) * 0.5, core = exp(-r * r * 9.0), fade = 1.0 - smoothstep(0.82, 1.0, r);
        float vk = pg <= 1.0 ? 0.45 + 0.9 * tl : 1.3 * (1.0 - af), fl2 = pg > 1.0 ? (1.0 - af) * (1.0 - af) : 0.0;
        L = (col * (min(vs, 1.5) * vk + crk * vk + core * vk * 0.4) + mix(col, vec3(1.0), 0.6) * exp(-r * r * (4.0 + 10.0 * af)) * fl2 * 1.4) * fade; }
      else if (v_k < 170.5) { // 170 Petal Slam's ring (uv a unit disc): v_q.x its inner radius (of the outer), v_q.y and v_q.z - 4 its two openings' angles: rose light in the band, petals of light drifting in it, its edges feathered, the openings dark; v_q.z + 10: the strike's crest at 0.86 (its openings dark too)
        float md = step(9.0, v_q.z), g2 = v_q.z - 10.0 * md - 4.0, d1 = abs(mod(an - v_q.y + 3.1416, 6.2832) - 3.1416), d2 = abs(mod(an - g2 + 3.1416, 6.2832) - 3.1416), gp = smoothstep(0.34, 0.5, min(d1, d2));
        if (md < 0.5) { float ri = v_q.x, band = smoothstep(ri - 0.03, ri + 0.08, r) * (1.0 - smoothstep(0.86, 1.0, r));
          vec2 pc = vec2(an * 3.8197 + t * 0.15, r * 9.0 - t * 0.35), pi = floor(pc), pf = fract(pc) - 0.5; float ph = h1(pi + 7.0), ra = ph * 6.2832 + t * (ph - 0.5); vec2 pq = pf - (vec2(h1(pi + 1.3), h1(pi + 5.1)) - 0.5) * 0.4;
          vec2 p2 = vec2(cos(ra) * pq.x + sin(ra) * pq.y, -sin(ra) * pq.x + cos(ra) * pq.y); float pet = smoothstep(0.02, -0.02, length(p2 * vec2(1.0, 2.1)) - 0.28 + 0.2 * p2.x) * step(0.45, ph);
          float cl = fbm(vec2(an * 3.0, r * 5.0 - t * 0.4)), crest = exp(-sq((r - 0.93) / 0.035)) + 0.5 * exp(-sq((r - ri - 0.04) / 0.03));
          L = col * gp * (band * (0.2 + 0.35 * cl) + band * pet * 0.75 + crest * (1.0 - smoothstep(0.97, 1.0, r)) * 0.8); }
        else { float cr = exp(-sq((r - 0.86) / 0.045)), tr = exp(-sq((r - 0.78) / 0.12)) * 0.35, cl = fbm(vec2(an * 5.0, r * 8.0 - t * 2.0));
          L = (mix(col, vec3(1.0), 0.55) * cr * (0.7 + 0.5 * cl) + col * tr * cl) * gp * (1.0 - smoothstep(0.92, 1.0, r)); } }
      else { // 171 a burst of spores (uv a unit disc): v_q.x its age 0..1 (a soft billow swelling toward the rim, its shell of light thinning), v_q.y seed, v_q.z its motes 0..1 (streaking out)
        float ag = clamp(v_q.x, 0.0, 1.0), fr = 0.3 + 0.62 * sqrt(ag), cl = fbm(vec2(an * 2.4, r * 4.0 - ag * 2.0) + v_q.y), e = 1.0 - ag;
        float body = (1.0 - smoothstep(fr * (0.45 + 0.4 * cl), fr, r)) * e, shell = exp(-sq((r - fr * 0.95) / (0.05 + 0.1 * ag))) * e * (0.5 + 0.7 * cl);
        vec2 g = vec2(an * 4.4563, r * 7.0 - ag * 9.0), gi = floor(g), gf = fract(g) - 0.5; float mo = smoothstep(0.18, 0.0, length((gf - (vec2(h1(gi + 2.2), h1(gi + 6.6)) - 0.5) * 0.5) * vec2(1.0, 0.5))) * step(0.55, h1(gi + v_q.y)) * v_q.z * e;
        L = (col * (body * (0.3 + 0.7 * cl) * 0.8 + shell) + vec3(1.0, 0.97, 0.88) * (mo + exp(-r * r * 26.0) * e * e * e)) * (1.0 - smoothstep(0.9, 1.0, r)); } }
    /*</GO-FX>*/
    /*<DA-FX kinds 256..263 (v433 DA: 20y1-sarrukh-gl.js, Sarrukh the Bloom Serpent)>*/
    else if (v_k > 255.5 && v_k < 263.5) { float an = atan(u.y, u.x);
      if (v_k < 256.5) { // 256 Sand Wake's lane (uv.x along, -1 the head .. 1 the far end; uv.y across): the sand along it trembling with cyan resonance: a soft wash, its two borders lit, a bright core, pulses racing toward the far end, grains jittering; v_q.x the tell 0..1, v_q.y seed, v_q.z its half length in half widths
        float asp = max(v_q.z, 1.0), x = u.x * asp, pr = clamp(v_q.x, 0.0, 1.0), ay = abs(u.y), ends = smoothstep(-1.0, -0.94, u.x) * (1.0 - smoothstep(0.88, 1.0, u.x)), side = 1.0 - smoothstep(0.7, 1.0, ay);
        float wash = exp(-u.y * u.y * 1.6) * side, core = exp(-u.y * u.y * 34.0), rails = exp(-sq((ay - 0.8) / 0.07)), run = pow(0.5 + 0.5 * sin(x * 1.6 - t * (6.0 + 8.0 * pr)), 5.0), cl = fbm(vec2(x * 0.7 - t * 0.6, u.y * 2.0) + v_q.y);
        vec2 g = vec2(x * 2.6, u.y * 3.0), gi = floor(g), gf = fract(g) - 0.5, jt = vec2(sin(t * 37.0 + h1(gi) * 20.0), cos(t * 31.0 + h1(gi + 2.0) * 20.0)) * 0.06 * pr;
        float mote = smoothstep(0.17, 0.0, length(gf - (vec2(h1(gi + 1.7), h1(gi + 5.3)) - 0.5) * 0.5 - jt)) * step(0.6, h1(gi + v_q.y));
        L = (col * (wash * (0.07 + 0.22 * pr) * (0.6 + 0.6 * cl) + core * (0.2 + 0.55 * pr) * (0.55 + 0.45 * run) + rails * (0.16 + 0.34 * pr) * side) + mix(col, vec3(1.0), 0.6) * mote * (0.25 + 0.65 * pr) * side) * ends; }
      else if (v_k < 257.5) { // 257 a Breach's mark (uv a unit disc): the sand sinking into a funnel: spiral grooves of ochre light turning inward, faster as it nears, a lit rim, the middle glowing hot; v_q.x the tell 0..1, v_q.y seed
        float pr = clamp(v_q.x, 0.0, 1.0), sp = sin(an * 3.0 + log(r + 0.04) * 5.5 + t * (1.5 + 5.0 * pr) + fbm(u * 2.5 + v_q.y) * 2.0);
        float groove = smoothstep(0.35, 1.0, sp) * smoothstep(0.04, 0.3, r) * (1.0 - smoothstep(0.8, 0.97, r)), rim = exp(-sq((r - 0.9) / 0.045)) * (1.0 - smoothstep(0.96, 1.0, r)), core = exp(-r * r * (9.0 - 4.0 * pr));
        L = col * (groove * (0.12 + 0.42 * pr) + rim * (0.3 + 0.55 * pr) * (0.8 + 0.2 * sin(an * 9.0 - t * 4.0)) + core * pr * pr * 0.8 + (1.0 - smoothstep(0.0, 0.9, r)) * 0.04 * pr) + vec3(1.0, 0.95, 0.85) * core * pr * pr * pr * 0.4; }
      else if (v_k < 258.5) { // 258 a Quake Ring (uv a unit disc, the quad its outer radius): v_q.x its inner radius (of the outer), v_q.y and v_q.z - 4 (- 10 more: rolling) its two openings' angles: a crest of sand-light, grains on it, dark in the openings; rolling, a heavier crest
        float md = step(9.0, v_q.z), g2 = v_q.z - 10.0 * md - 4.0, d1 = abs(mod(an - v_q.y + 3.1416, 6.2832) - 3.1416), d2 = abs(mod(an - g2 + 3.1416, 6.2832) - 3.1416), gp = smoothstep(0.34, 0.52, min(d1, d2));
        float ri = clamp(v_q.x, 0.0, 0.95), band = smoothstep(ri - 0.03, ri + 0.06, r) * (1.0 - smoothstep(0.9, 1.0, r)), cl = fbm(vec2(an * 5.0, r * 7.0 - t * (1.0 + 2.0 * md)) + v_q.y);
        float crest = exp(-sq((r - 0.88) / (0.05 + 0.02 * md))) * (1.0 - smoothstep(0.96, 1.0, r)), inner = exp(-sq((r - ri - 0.04) / 0.035));
        vec2 g = vec2(an * 9.549, r * 14.0 - t * 2.0 * md), gi = floor(g), gf = fract(g) - 0.5; float mo = smoothstep(0.2, 0.0, length(gf - (vec2(h1(gi + 3.3), h1(gi + 8.1)) - 0.5) * 0.5)) * step(0.62, h1(gi + v_q.y)) * band;
        L = (col * (band * (0.08 + 0.2 * cl) + crest * (0.55 + 0.45 * cl) * (1.0 + 0.6 * md) + inner * 0.25 * (1.0 - md)) + mix(col, vec3(1.0), 0.6) * mo * 0.6) * gp; }
      else if (v_k < 259.5) { // 259 the sand cracking open over something rising (uv a unit disc): bone-white light in warped cracks reaching out from the middle as v_q.x goes 0..1, the middle swelling; v_q.y seed
        float pr = clamp(v_q.x, 0.0, 1.0), vs = 0.0;
        for (int i = 0; i < 6; i++) { float fi = float(i), a0 = (fi + h1(vec2(fi, v_q.y))) * 1.0472 + 0.5 * sin(r * 4.0 + fi * 1.9 + v_q.y), da = abs(mod(an - a0 + 3.1416, 6.2832) - 3.1416) * r, reach = 0.2 + pr * (0.55 + 0.3 * h1(vec2(fi + 4.0, v_q.y))), w = 0.04 * (1.0 - 0.5 * r) + 0.012;
          vs += exp(-sq(da / w)) * (1.0 - smoothstep(reach - 0.12, reach, r)); }
        float crk = smoothstep(0.07, 0.0, abs(fbm(u * 3.6 + v_q.y) - 0.5)) * (1.0 - smoothstep(0.3 + 0.5 * pr, 0.45 + 0.5 * pr, r)), core = exp(-r * r * (7.0 - 3.0 * pr)), rim = exp(-sq((r - 0.93) / 0.05)) * (1.0 - smoothstep(0.97, 1.0, r));
        L = col * (min(vs, 1.4) * (0.35 + 0.8 * pr) + crk * 0.45 * pr + core * (0.12 + 0.55 * pr * pr) + rim * (0.18 + 0.32 * pr)) * (1.0 - smoothstep(0.85, 1.0, r)); }
      else if (v_k < 260.5) { // 260 a spat fan of grit (its source at the quad's centre, uv.x along the fan): streaks of sunlit grit flying out, a flash at the mouth; v_q.x the half spread (radians), v_q.y seed, v_q.z its age 0..1
        float sp = max(v_q.x, 0.05), ag = clamp(v_q.z, 0.0, 1.0), e = 1.0 - ag, ang = 1.0 - smoothstep(sp * 0.85, sp * 1.1, abs(an)), k = an / sp * 7.0, ki = floor(k), kf = fract(k) - 0.5;
        float ln = 0.35 + 0.6 * h1(vec2(ki, v_q.y)), head = 0.15 + 0.85 * ag * (0.7 + 0.3 * h1(vec2(ki + 9.0, v_q.y))), st = exp(-sq(kf / 0.12)) * smoothstep(head - ln * 0.5, head, r) * (1.0 - smoothstep(head, head + 0.04, r));
        L = (col * (st * ang * e * 0.9 + ang * exp(-r * 2.2) * e * 0.3) + vec3(1.0, 0.95, 0.85) * exp(-r * r * 30.0) * e * e) * (1.0 - smoothstep(0.92, 1.0, r)); }
      else if (v_k < 261.5) { // 261 resonance (uv a unit disc): standing waves of cyan light in rings, two sources beating; v_q.x its age 0..1 (a front swelling out), v_q.y seed, v_q.z a hum (1: no front, a steady breathing)
        float hum = step(0.5, v_q.z), ag = clamp(v_q.x, 0.0, 1.0), fr = mix(0.15 + 0.85 * sqrt(ag), 0.95, hum), e = mix(1.0 - ag, 0.6 + 0.4 * sin(t * 3.0), hum);
        vec2 o2 = vec2(0.18 * cos(t * 0.7 + v_q.y), 0.18 * sin(t * 0.9)); float w = 0.5 + 0.5 * sin(r * 30.0 - t * 7.0) * sin(length(u - o2) * 26.0 - t * 5.0);
        float inside = 1.0 - smoothstep(fr - 0.25, fr, r), front = exp(-sq((r - fr) / 0.04)) * (1.0 - hum);
        L = (col * (w * w * w * inside * 0.55 + inside * 0.08) + mix(col, vec3(1.0), 0.7) * front * 0.9) * e * (1.0 - smoothstep(0.92, 1.0, r)); }
      else if (v_k < 262.5) { // 262 sand thrown up by an eruption (uv a unit disc): streaks of lit grains flying out, a shell of glowing dust, a white heart; v_q.x its age 0..1, v_q.y seed, v_q.z its grains 0..1
        float ag = clamp(v_q.x, 0.0, 1.0), e = 1.0 - ag, fr = 0.25 + 0.7 * sqrt(ag), k = an * 4.775 + v_q.y, ki = floor(k), kf = fract(k) - 0.5, ln = 0.2 + 0.4 * h1(vec2(ki, v_q.y + 1.0)), hd = fr * (0.75 + 0.3 * h1(vec2(ki + 5.0, v_q.y)));
        float st = exp(-sq(kf / 0.1)) * smoothstep(hd - ln, hd, r) * (1.0 - smoothstep(hd, hd + 0.03, r)) * step(0.35, h1(vec2(ki + 2.0, v_q.y))) * v_q.z;
        float cl = fbm(vec2(an * 2.0, r * 4.0 - ag * 2.0) + v_q.y), shell = exp(-sq((r - fr * 0.9) / (0.06 + 0.12 * ag))) * (0.5 + 0.7 * cl), body = (1.0 - smoothstep(fr * 0.4, fr, r)) * (0.3 + 0.7 * cl);
        L = (col * (st * 1.1 + shell * 0.55 + body * 0.25) * e + vec3(1.0, 0.96, 0.86) * exp(-r * r * 24.0) * e * e * e) * (1.0 - smoothstep(0.9, 1.0, r)); }
      else { // 263 the bloom's light (uv a unit disc): a flower of light, five lobes turning, their edges brighter, a white heart; v_q.x how open 0..1, v_q.y its turn, v_q.z its flicker 0..1
        float op = clamp(v_q.x, 0.0, 1.0), lb = 0.5 + 0.5 * cos(an * 5.0 + v_q.y), rr = r / (0.35 + 0.6 * op * (0.55 + 0.45 * pow(lb, 0.7))), fl = mix(1.0, 0.55 + 0.45 * abs(sin(t * 13.0) * sin(t * 5.3 + 1.0)), clamp(v_q.z, 0.0, 1.0));
        L = (col * (exp(-rr * rr * 2.6) * 0.55 + exp(-sq((rr - 0.85) / 0.06)) * op * 0.45) + vec3(1.0) * exp(-r * r * 40.0) * 0.8) * fl * (1.0 - smoothstep(0.9, 1.0, r)); } }
    /*</DA-FX>*/
    /*<BL-FX kinds 192..207 (v426 BL: 20g3-belial-moves.js, 02f4-belial-model.js, Belial the World Pillar)>*/
    else if (v_k > 191.5 && v_k < 207.5) { float tt = u_t, an = atan(u.y, u.x);
      if (v_k < 192.5) { // 192 a gravitational ring (uv a unit disc, on the floor or in the air as its quad lays it): a gold band at radius v_q.x, runes running round it at v_q.y, rails either side, a soft halo; v_q.z strength
        float R0 = max(v_q.x, 0.05), w = 0.035 + 0.02 * R0, h = (r - R0) / w;
        float crd = (an + tt * v_q.y) * 7.6394 * max(1.0, R0 * 1.4), cell = floor(crd), dd = fract(crd) - 0.5, hh = h1(vec2(cell, 7.0));
        float stem = smoothstep(0.12, 0.05, abs(dd - (hh - 0.5) * 0.25)) * step(abs(h), 0.6), brn = smoothstep(0.14, 0.06, abs(h * 0.5 - dd * (hh > 0.5 ? 1.2 : -1.2))) * step(abs(dd), 0.35) * step(abs(h), 0.6), rune = max(stem, brn) * step(0.25, hh);
        float band = exp(-h * h * 0.9), rails = exp(-sq((abs(h) - 1.35) / 0.18)), halo = exp(-abs(r - R0) * 9.0) * 0.35, pl = pow(0.5 + 0.5 * sin(an * 3.0 - tt * 2.4 + v_q.y), 4.0);
        L = (col * (band * 0.45 + rails * 0.55 + halo) + mix(col, vec3(1.0, 0.95, 0.85), 0.6) * rune * band * (0.7 + 0.8 * pl)) * v_q.z; L *= 1.0 - smoothstep(0.95, 1.0, r); }
      else if (v_k < 193.5) { // 193 the Taurus sigil on the floor (a unit disc squashed by its quad): rings, a band of runes, twelve spokes, an eight-point star, the sign at its heart; drawn on from the middle as v_q.x goes 0..1 (past 1 brighter), v_q.y its turn, v_q.z strength
        float rv = smoothstep(r - 0.05, r + 0.02, v_q.x * 1.05), a2 = an + v_q.y;
        float ring = exp(-sq((r - 0.97) / 0.008)) + exp(-sq((r - 0.9) / 0.006)) * 0.8 + exp(-sq((r - 0.62) / 0.007)) * 0.9 + exp(-sq((r - 0.3) / 0.006)) * 0.8;
        float crd = a2 * 9.549, cell = floor(crd), dd = fract(crd) - 0.5, hh = h1(vec2(cell, 3.0)), rb = (r - 0.935) / 0.03;
        float rune = max(smoothstep(0.12, 0.05, abs(dd)) * step(abs(rb), 0.75), smoothstep(0.16, 0.06, abs(rb * 0.4 - dd * (hh > 0.5 ? 1.0 : -1.0))) * step(abs(dd), 0.35) * step(abs(rb), 0.8)) * step(0.3, hh);
        float spk = smoothstep(0.015, 0.0, abs(fract(a2 * 1.9099 + 0.5) - 0.5) * r * 3.3) * step(0.62, r) * step(r, 0.9);
        vec2 q = vec2(cos(a2), sin(a2)) * r; float s1 = abs(max(abs(q.x), abs(q.y)) - 0.44), q2x = (q.x + q.y) * 0.7071, q2y = (q.x - q.y) * 0.7071, s2 = abs(max(abs(q2x), abs(q2y)) - 0.44), star = (exp(-s1 * s1 / 0.00004) + exp(-s2 * s2 / 0.00004)) * step(r, 0.63);
        float cir = abs(length(u - vec2(0.0, 0.07)) - 0.11), cre = abs(length(u - vec2(0.0, -0.16)) - 0.16) + step(u.y, -0.16) * 9.0, gly = exp(-sq(min(cir, cre) / 0.012));
        L = (col * (ring * 0.8 + rune * 0.9 + spk * 0.5 + star * 0.6 + exp(-r * r * 30.0) * 0.4) + mix(col, vec3(1.0), 0.6) * gly * smoothstep(0.55, 0.9, v_q.x) * 1.3) * rv * v_q.z * (1.0 + 0.6 * max(v_q.x - 1.0, 0.0));
        L += col * exp(-sq((r - v_q.x * 1.02) / 0.03)) * step(v_q.x, 1.0) * 0.8 * v_q.z; L *= 1.0 - smoothstep(0.97, 1.0, r); }
      else if (v_k < 194.5) { // 194 a compression field on the floor (a unit disc): rings flowing inward faster as v_q.x (0..1) rises, streaks drawn to the middle, a bright rim, a dense heart; v_q.z strength
        float k2 = clamp(v_q.x, 0.0, 1.0), rings = 0.0; for (int i = 0; i < 4; i++) { float rr = fract(float(i) * 0.25 - tt * (0.25 + 0.9 * k2)); rings += exp(-sq((r - rr) / (0.01 + 0.012 * rr))) * smoothstep(0.0, 0.15, rr) * (0.4 + 0.6 * rr); }
        float st2 = pow(n2(vec2(an * 12.0, r * 3.0 + tt * (1.0 + 3.0 * k2))), 6.0) * smoothstep(0.1, 0.5, r), rim = exp(-sq((r - 0.96) / 0.015)), core = exp(-r * r * (18.0 - 10.0 * k2));
        L = (col * (rings * 0.7 + st2 * 0.8 + rim * 0.6 + 0.06 * (1.0 - r)) + mix(col, vec3(1.0), 0.6) * core * (0.3 + 0.7 * k2)) * v_q.z; L *= 1.0 - smoothstep(0.97, 1.0, r); }
      else if (v_k < 195.5) { // 195 a gravity well (a unit disc): log-spiral arms winding in (v_q.y their spin), motes spiralling to the middle, the ring of bent light at radius v_q.x, arcs beside it; v_q.z strength
        float sw = an + v_q.y * tt + 2.8 * log(r + 0.04), arms = pow(0.5 + 0.5 * cos(4.0 * sw), 10.0) * smoothstep(0.08, 0.35, r) * (1.0 - r), R0 = max(v_q.x, 0.05);
        float ein = exp(-sq((r - R0) / 0.012)) * (0.7 + 0.3 * sin(an * 6.0 + tt * 3.0)), arcs = exp(-sq((r - R0 * 1.25) / 0.02)) * pow(0.5 + 0.5 * sin(an * 2.0 - tt), 8.0) * 0.6;
        float mo = pow(n2(vec2(sw * 5.0, r * 10.0 + tt * 4.0)), 10.0) * 3.0 * smoothstep(0.1, 0.4, r) * (1.0 - r);
        L = (col * (arms * 0.6 + mo) + mix(col, vec3(1.0), 0.7) * (ein + arcs)) * v_q.z; L *= 1.0 - smoothstep(0.95, 1.0, r); }
      else if (v_k < 196.5) { // 196 a pressure shockwave across the floor (a unit disc): its front at radius v_q.x, a bright gold crest, a dark-gold trough behind, a second ripple, grit; v_q.y seed, v_q.z strength
        float R0 = v_q.x, h = r - R0, nn = fbm(vec2(an * 8.0 + v_q.y, r * 10.0 - tt)), crest = exp(-sq(h / 0.02)) * (0.6 + 0.6 * nn), behind = step(h, 0.0) * exp(h / 0.12) * 0.35 * (0.5 + nn), rip = exp(-sq((h + 0.12) / 0.015)) * 0.5;
        L = (mix(col, vec3(1.0, 0.95, 0.8), 0.55) * crest + col * (behind + rip)) * v_q.z * (1.0 - smoothstep(0.92, 1.0, R0)); L *= 1.0 - smoothstep(0.96, 1.0, r); }
      else if (v_k < 197.5) { // 197 the Citadel's barrier, a dome in its quad (a unit disc): courses of gilded masonry panels turning by v_q.y, each pulsing, a fresnel rim; a blow's ripple from angle fract(v_q.z) x 2pi, its age floor(v_q.z) / 10 (0 none); v_q.x the layer (0 outer, 1 inner)
        float zz = sqrt(max(0.0, 1.0 - r * r)), lat = asin(clamp(-u.y, -1.0, 1.0)), lon = atan(u.x, max(zz, 0.001)) + v_q.y;
        float rows = lat * 7.0, ri = floor(rows), rf = fract(rows), cols = lon * 9.6 + 0.5 * mod(ri, 2.0), ci = floor(cols), cf = fract(cols);
        float seam = max(smoothstep(0.06, 0.0, min(rf, 1.0 - rf)), smoothstep(0.05, 0.0, min(cf, 1.0 - cf))), pan = 0.25 + 0.35 * pow(0.5 + 0.5 * sin(tt * 1.7 + h1(vec2(ri, ci)) * 20.0), 3.0);
        float fr = pow(1.0 - zz, 2.5), rim = exp(-sq((r - 0.97) / 0.03)), hitA = fract(v_q.z) * 6.2832, age = floor(v_q.z) / 10.0, hd = length(u - vec2(cos(hitA), sin(hitA)) * 0.8), wave = age > 0.0 ? exp(-sq((hd - age * 1.4) / 0.08)) * (1.0 - age) * 1.4 : 0.0;
        L = col * (seam * 0.55 + pan * 0.12 + fr * 0.6) * (v_q.x > 0.5 ? 0.6 : 1.0) + mix(col, vec3(1.0), 0.6) * (rim * 0.6 + wave); L *= 1.0 - smoothstep(0.96, 1.0, r); }
      else if (v_k < 198.5) { // 198 a column of concentrated gravity (uv.x across, uv.y -1 its top .. 1 its foot): a white-gold core, rings of force climbing it, currents round it, its foot flaring; v_q.x the core's width, v_q.y seed, v_q.z the rings' speed
        float x = u.x, y = u.y, w = max(v_q.x, 0.05) * (1.0 + 0.6 * smoothstep(0.6, 1.0, y)), core = exp(-sq(x / w) * 2.0), body = exp(-sq(x / (w * 2.6)));
        float rg = pow(0.5 + 0.5 * sin((y + tt * v_q.z) * 22.0), 8.0) * exp(-sq(x / (w * 2.2))) * 0.8, cur = fbm(vec2(x * 3.0 + v_q.y, y * 4.0 + tt * v_q.z * 1.5)), ends = (1.0 - smoothstep(0.75, 1.0, -y)) * (1.0 - smoothstep(0.92, 1.0, y));
        L = (mix(col, vec3(1.0), 0.7) * core + col * (body * (0.35 + 0.5 * cur) + rg)) * ends; }
      else if (v_k < 199.5) { // 199 a cloud of glittering gold dust (a unit disc): motes twinkling and drifting up (v_q.x its age 0..1: it spreads and thins), a faint haze; v_q.y seed, v_q.z density
        float ag = clamp(v_q.x, 0.0, 1.0), m2 = 0.0; for (int i = 0; i < 3; i++) { float fi = float(i), s = 6.0 + fi * 5.0; vec2 q = u * s + vec2(v_q.y * (fi + 1.0), tt * (0.4 + fi * 0.3) + ag * 2.0); vec2 gi = floor(q), gf = fract(q) - 0.5; float hh = h1(gi + fi * 13.0); m2 += step(1.0 - v_q.z * 0.6, hh) * exp(-dot(gf, gf) * 70.0) * (0.5 + 0.5 * sin(tt * (4.0 + hh * 8.0) + hh * 30.0)); }
        float hz = fbm(u * 2.0 + v_q.y + tt * 0.1) * (1.0 - smoothstep(0.2, 1.0, r));
        L = (col * hz * 0.25 * (1.0 - ag) + mix(col, vec3(1.0), 0.5) * m2 * 1.2) * (1.0 - ag * ag) * (1.0 - smoothstep(0.6, 1.0, r)); }
      else if (v_k < 201.5) { // 201 the Core of Dominion's light (a unit disc; the planet's radius v_q.x of it): a dense white-gold heart, a tight amber limb, a ring of bent light just outside, a controlled bloom, orbital arcs; v_q.y the pulse, v_q.z strength
        float R0 = max(v_q.x, 0.02), q = r / R0, pl = 0.85 + 0.3 * v_q.y;
        float core = exp(-q * q * 9.0) * 0.8 * pl, limb = exp(-sq((q - 0.95) / 0.06)) * 0.45, ein = exp(-sq((q - 1.45) / 0.05)) * (0.4 + 0.2 * sin(an * 5.0 + tt * 2.0)), bloom = 0.32 * exp(-max(q - 0.8, 0.0) * 1.3) * (1.0 - smoothstep(0.3, 1.0, r)) * pl;
        float arcs = exp(-sq((q - 1.9 - 0.15 * sin(an * 2.0 + tt)) / 0.03)) * pow(0.5 + 0.5 * sin(an * 3.0 - tt * 1.5), 6.0) * 0.5;
        L = (mix(col, vec3(1.0, 0.97, 0.9), 0.85) * core + mix(col, vec3(1.0), 0.45) * (limb + ein) + col * (bloom + arcs)) * v_q.z; L *= 1.0 - smoothstep(0.8, 1.0, r); }
      /* v430 BP: Belial's polish */
      else if (v_k < 202.5) { // 202 a gravitational lens (a unit disc): space bent round a ring at radius v_q.x: a bright inner fringe, a warm outer fringe, fine ripples shimmering through the band, faint radial strain; v_q.y seed, v_q.z strength
        float R0 = max(v_q.x, 0.04), h = r - R0; if (abs(h) < 0.32) {   /* (only its band is shaded: the quad is mostly empty) */
        float nn = n2(vec2(an * 3.0 + v_q.y, r * 5.0 - tt * 0.6)) * 0.7 + n2(vec2(an * 7.0 - v_q.y, r * 11.0 + tt * 0.4)) * 0.3, band = exp(-sq(h / (0.07 + 0.05 * R0)));
        float rip = 0.5 + 0.5 * sin((r - tt * 0.3) * 70.0 + nn * 7.0), f1 = exp(-sq((h + 0.012) / 0.012)), f2 = exp(-sq((h - 0.026) / 0.018)), strain = pow(0.5 + 0.5 * cos(an * 14.0 + nn * 5.0), 12.0) * band * 0.5;
        L = (mix(col, vec3(1.0), 0.65) * f1 * 0.75 + col * vec3(1.0, 0.72, 0.42) * f2 * 0.55 + col * (rip * band * 0.28 + strain)) * v_q.z * (1.0 - smoothstep(0.22, 0.32, abs(h))); L *= 1.0 - smoothstep(0.92, 1.0, r); } }
      else if (v_k < 203.5) { // 203 a bow of pressure ahead of a charge (uv.x -1 behind .. 1 ahead along its quad's u, uv.y across): three shells of compressed air and gravity curving back from the front, streaks raking back past them; v_q.x the speed (0..1), v_q.y seed, v_q.z strength
        float x = u.x, y = u.y, s3 = 0.0; for (int i = 0; i < 3; i++) { float fi = float(i), px = 0.62 - fi * 0.3 - (1.05 + fi * 0.45) * y * y, d = x - px; s3 += exp(-sq(d / (0.03 + 0.025 * fi))) * (1.0 - fi * 0.3) * (1.0 - smoothstep(0.55, 0.95, abs(y))); }
        float stk = pow(n2(vec2(y * 16.0 + v_q.y, x * 1.6 + tt * (2.0 + 9.0 * v_q.x))), 5.0) * smoothstep(0.75, -0.2, x + 0.6 * y * y) * (1.0 - smoothstep(0.4, 0.9, abs(y))) * 1.6, hot = exp(-sq((x - 0.62 + 1.05 * y * y) / 0.06)) * exp(-y * y * 6.0);
        L = (mix(col, vec3(1.0), 0.35) * (s3 * 0.55 + hot * 0.6) + col * stk * (0.4 + 0.6 * v_q.x)) * v_q.z * (1.0 - smoothstep(0.8, 1.0, abs(x))) * (1.0 - smoothstep(0.85, 1.0, abs(y))); }
      else if (v_k < 204.5) { // 204 a compression pulse driven down (uv.x across, uv.y -1 its top .. 1 its foot): a funnel narrowing to the foot, rings of force running DOWN it, a white-hot band at v_q.z (0 top .. 1 foot; < 0 none), the foot flaring; v_q.x the funnel's width, v_q.y seed
        float x = u.x, yy = (u.y + 1.0) * 0.5, w = max(v_q.x, 0.04) * mix(1.7, 0.55, yy), body = exp(-sq(x / w)), core = exp(-sq(x / (w * 0.32)));
        float rg = pow(0.5 + 0.5 * sin(yy * 20.0 - tt * 11.0 + v_q.y), 9.0) * exp(-sq(x / (w * 1.3))), pul = v_q.z >= 0.0 ? exp(-sq((yy - v_q.z) / 0.07)) * exp(-sq(x / (w * 1.6))) : 0.0, cur = n2(vec2(x * 4.0 + v_q.y, yy * 3.0 - tt * 2.5));
        float ends = smoothstep(0.0, 0.2, yy) * (1.0 - smoothstep(0.88, 1.0, yy)), foot = exp(-sq((yy - 0.9) / 0.05)) * exp(-sq(x / (w * 3.0))) * 0.6;
        L = (mix(col, vec3(1.0), 0.65) * (core * 0.45 + pul * 1.5) + col * (body * (0.18 + 0.3 * cur) + rg * 0.65 + foot)) * ends; }
      else if (v_k < 205.5) { // 205 a seismic upheaval on the floor (a unit disc): the ground's slabs heaving at the front v_q.x (0..1): a jagged lit crest, fissures between the slabs behind it, grit; v_q.y seed, v_q.z strength
        float R0 = v_q.x, h = r - R0; if (h > -0.34 && h < 0.12) {   /* (only near its front) */ float ns = 9.0 + floor(h1(vec2(v_q.y, 1.0)) * 6.0), sg = (an / 6.2832 + 0.5) * ns + h1(vec2(v_q.y, 3.0)), si = floor(sg), sf = fract(sg), jag = (h1(vec2(si, v_q.y)) - 0.5) * 0.07 * (0.4 + R0);
        float crest = exp(-sq((h - jag) / 0.022)), edge = exp(-sq((h - jag + 0.085) / 0.018)) * 0.45, fis = smoothstep(0.07, 0.0, min(sf, 1.0 - sf)) * exp(-sq((h + 0.07) / 0.08)) * step(h, jag);
        float grit = pow(n2(vec2(an * 36.0, r * 36.0) + v_q.y), 8.0) * exp(-sq(h / 0.12)) * 2.2, slab = (0.12 + 0.1 * h1(vec2(si, v_q.y + 5.0))) * smoothstep(-0.2, 0.0, h - jag) * step(h, jag);
        L = (mix(col, vec3(1.0, 0.95, 0.82), 0.6) * crest + col * (fis * 0.9 + edge + grit + slab)) * v_q.z * (1.0 - smoothstep(0.88, 1.0, R0)) * (1.0 - smoothstep(0.22, 0.34, -h)) * (1.0 - smoothstep(0.08, 0.12, h)); L *= 1.0 - smoothstep(0.95, 1.0, r); } }
      else if (v_k < 206.5) { // 206 the Citadel's rune lattice (a sphere in its quad: uv a unit disc): hexagonal cells of light across the dome, a rune ring in each pulsing in turn, light running down the cell walls toward its foot (the energy drawn into the core), a fresnel rim; a blow's ripple as 197 (v_q.z: floor its age x 10, fract its angle / 2pi); v_q.x the charge (0..1 brighter, faster), v_q.y its turn
        float zz = sqrt(max(0.0, 1.0 - r * r)); vec2 p = vec2(atan(u.x, max(zz, 0.001)) + v_q.y, asin(clamp(u.y, -1.0, 1.0))) * vec2(3.2, 3.6); vec2 hs = vec2(1.0, 1.7320508), ha = mod(p, hs) - hs * 0.5, hb = mod(p - hs * 0.5, hs) - hs * 0.5, gv = dot(ha, ha) < dot(hb, hb) ? ha : hb, id = p - gv;
        float hd = max(dot(abs(gv), vec2(0.5, 0.8660254)), abs(gv.x)), wall = exp(-sq((hd - 0.5) / 0.035)), k2 = clamp(v_q.x, 0.0, 1.0), ph = h1(id + 3.3);
        float rune = exp(-sq((length(gv) - 0.24) / 0.025)) * pow(0.5 + 0.5 * sin(tt * (1.5 + 2.0 * k2) + ph * 20.0), 3.0), flow = pow(0.5 + 0.5 * sin(id.y * 1.3 - p.y * 0.0 + tt * (3.0 + 5.0 * k2) + ph * 2.0), 6.0) * wall;
        float hitA = fract(v_q.z) * 6.2832, age = floor(v_q.z) / 10.0, hdd = length(u - vec2(cos(hitA), sin(hitA)) * 0.8), wave = age > 0.0 ? exp(-sq((hdd - age * 1.4) / 0.08)) * (1.0 - age) * 1.4 : 0.0, fr = pow(1.0 - zz, 2.0);
        L = (col * (wall * (0.22 + 0.25 * k2) + rune * (0.35 + 0.5 * k2) + fr * 0.25) + mix(col, vec3(1.0), 0.6) * (flow * (0.3 + 0.6 * k2) + wave)) * (0.55 + 0.45 * zz + fr); L *= 1.0 - smoothstep(0.94, 1.0, r); }
      else L = col * exp(-r * r * 4.0) * 0.5; }
    /*</BL-FX>*/
    /*<SM-FX kinds 296..311 (v435 SM: 20g4-samael-moves.js, 02f5-samael-model.js, Samael the First Cataclysm)>*/
    else if (v_k > 295.5 && v_k < 311.5) { float tt = u_t, an = atan(u.y, u.x); vec3 sCR = vec3(0.85, 0.06, 0.03), sOR = vec3(1.0, 0.42, 0.07), sWH = vec3(1.0, 0.93, 0.82);
      if (v_k < 296.5) { // 296 a crescent of plasma (uv.x -1 behind .. 1 ahead, the way it flies; uv.y across): its outer edge a sharp white-hot line, crimson inward, fading to nothing toward the arc's centre; flowing energy, wisps trailing; v_q.x its age 0..1, v_q.y seed, v_q.z strength
        vec2 q = u - vec2(-0.85, 0.0); float d = length(q), a = atan(q.y, q.x), h = d - 1.62, span = 1.0 - smoothstep(0.55, 0.92, abs(a)), w = 0.42 * (1.0 - smoothstep(0.0, 0.92, abs(a))) + 0.03;
        float fl = fbm(vec2(a * 6.0 - tt * 4.0 + v_q.y, d * 5.0)), edgeL = exp(-sq(h / 0.018)) * span, inner = step(h, 0.0) * pow(smoothstep(-w, 0.0, h), 2.2) * span, wisp = step(h, -w * 0.6) * exp((h + w) * 6.0) * pow(fl, 3.0) * span * 1.4;
        float k = 0.25 + 1.4 * pow(smoothstep(-w, 0.0, h), 4.0) + 0.3 * fl; vec3 hc = k < 1.0 ? mix(sCR, sOR, k) : mix(sOR, sWH, min(1.0, k - 1.0));
        L = (sWH * edgeL * 1.3 + hc * inner * (0.55 + 0.5 * fl) + sCR * wisp * 0.6) * v_q.z * (1.0 - smoothstep(0.75, 1.0, v_q.x)); L *= (1.0 - smoothstep(0.92, 1.0, abs(u.x))) * (1.0 - smoothstep(0.9, 1.0, abs(u.y))); }
      else if (v_k < 297.5) { // 297 a hemispherical shockwave (uv a unit disc; its foot the disc's middle line): the dome's bright silhouette (radius v_q.x), a faint fresnel shell over it, heat ripples, its foot a squashed ring on the floor; v_q.y seed, v_q.z strength
        float R0 = max(v_q.x, 0.04), up = step(u.y, 0.0), rd = length(vec2(u.x, u.y * (up > 0.5 ? 1.0 : 1.0 / 0.55))), h = rd - R0, nn = fbm(vec2(an * 5.0 + v_q.y, rd * 7.0 - tt * 2.0));
        float sil = exp(-sq(h / (0.018 + 0.03 * R0))) * (0.75 + 0.5 * nn), shell = up * step(rd, R0) * pow(clamp(1.0 / sqrt(max(0.02, 1.0 - sq(rd / R0))) - 1.0, 0.0, 3.0), 1.0) * 0.12, rip = up * step(rd, R0) * pow(0.5 + 0.5 * sin(rd * 60.0 - tt * 10.0 + nn * 4.0), 6.0) * 0.12;
        L = (mix(sOR, sWH, 0.55) * sil + mix(sCR, sOR, 0.6) * (shell + rip)) * v_q.z * (1.0 - smoothstep(0.85, 1.0, R0)); L *= 1.0 - smoothstep(0.95, 1.0, r); }
      else if (v_k < 298.5) { // 298 the infernal Aries sigil on the floor (a unit disc squashed by its quad): rings, a band of runes, twelve blades, a spiral of two horns at its heart, flames licking off its rim; drawn on as v_q.x goes 0..1 (past 1 hotter), v_q.y its turn, v_q.z strength
        float rv = smoothstep(r - 0.05, r + 0.02, v_q.x * 1.05), a2 = an + v_q.y, ring = exp(-sq((r - 0.96) / 0.009)) + exp(-sq((r - 0.88) / 0.007)) * 0.8 + exp(-sq((r - 0.6) / 0.008)) * 0.9 + exp(-sq((r - 0.34) / 0.007)) * 0.7;
        float crd = a2 * 9.549, cell = floor(crd), dd = fract(crd) - 0.5, hh = h1(vec2(cell, 13.0)), rb = (r - 0.92) / 0.03, rune = max(smoothstep(0.12, 0.05, abs(dd)) * step(abs(rb), 0.75), smoothstep(0.16, 0.06, abs(rb * 0.4 - dd * (hh > 0.5 ? 1.0 : -1.0))) * step(abs(dd), 0.35) * step(abs(rb), 0.8)) * step(0.3, hh);
        float bl = fract(a2 * 1.9099 + 0.5) - 0.5, blade = smoothstep(0.02, 0.0, abs(bl - (r - 0.6) * 0.35) * r * 3.0) * step(0.6, r) * step(r, 0.88);
        vec2 g = u * 3.2; float h1c = abs(length(g - vec2(-0.42, -0.1)) - 0.42) + step(0.1, g.y) * 9.0, h2c = abs(length(g - vec2(0.42, -0.1)) - 0.42) + step(0.1, g.y) * 9.0, stem = abs(g.x) + step(0.1, -g.y + 0.0) * 0.0 + step(g.y, -0.1) * 9.0 + step(0.9, g.y) * 9.0, gly = exp(-sq(min(min(h1c, h2c), stem) / 0.05));
        float flm = pow(fbm(vec2(a2 * 10.0, r * 4.0 - tt * 2.5)), 2.0) * smoothstep(0.9, 0.97, r) * (1.0 - smoothstep(0.97, 1.0, r)) * 2.0, hk = 0.45 + 0.5 * max(v_q.x - 1.0, 0.0) + 0.3 * flm;
        vec3 hc = hk < 1.0 ? mix(sCR, sOR, hk) : mix(sOR, sWH, min(1.0, hk - 1.0));
        L = (hc * (ring * 0.85 + rune * 0.9 + blade * 0.6 + flm + exp(-r * r * 20.0) * 0.35) + mix(sOR, sWH, 0.5) * gly * smoothstep(0.5, 0.9, v_q.x) * 1.2) * rv * v_q.z;
        L += sOR * exp(-sq((r - v_q.x * 1.02) / 0.03)) * step(v_q.x, 1.0) * 0.8 * v_q.z; L *= 1.0 - smoothstep(0.97, 1.0, r); }
      else if (v_k < 299.5) { // 299 the Heart of Ruin's light (a unit disc; the star's radius v_q.x of it): a white-hot heart, a crimson limb, the star-sigil's long rays turning, prominences, a controlled bloom; v_q.y heat 0..1 (white-hot), v_q.z strength
        float R0 = max(v_q.x, 0.02), q = r / R0, ht = clamp(v_q.y, 0.0, 1.0), a2 = an + tt * 0.15;
        float core = exp(-q * q * (6.0 - 3.0 * ht)), limb = exp(-sq((q - 1.0) / 0.08)) * 0.5, ray = pow(abs(cos(a2 * 4.0)), 60.0) * exp(-max(q - 1.0, 0.0) * (1.6 - 0.6 * ht)) * step(1.0, q) + pow(abs(cos(a2 * 4.0 + 0.785)), 90.0) * exp(-max(q - 1.0, 0.0) * 3.5) * step(1.0, q) * 0.6;
        float prom = pow(fbm(vec2(an * 3.0 + tt * 0.6, q * 3.0 - tt)), 3.0) * exp(-sq((q - 1.3) / 0.25)) * 1.6, bloom = 0.3 * exp(-max(q - 0.9, 0.0) * 1.2) * (1.0 - smoothstep(0.3, 1.0, r));
        vec3 hc = mix(sOR, sWH, 0.55 + 0.45 * ht);
        L = (hc * core * (0.9 + 0.4 * ht) + mix(sCR, sOR, 0.5 + 0.5 * ht) * (limb + bloom + prom * (0.6 + 0.6 * ht)) + mix(sOR, sWH, ht) * ray * (0.55 + 0.5 * ht)) * v_q.z; L *= 1.0 - smoothstep(0.82, 1.0, r); }
      else if (v_k < 300.5) { // 300 an arc of plasma between two points (uv.x -1 .. 1 along, uv.y across): a filament writhing between them, a thinner one round it, flickering; v_q.x its writhe (0..1), v_q.y seed, v_q.z strength
        float x = u.x, env2 = 1.0 - x * x, o1 = (fbm(vec2(x * 3.0 + v_q.y, tt * 3.0)) - 0.5) * 1.4 * v_q.x * env2, o2 = (fbm(vec2(x * 5.0 - v_q.y, tt * 4.3 + 3.0)) - 0.5) * 1.8 * v_q.x * env2;
        float f1 = exp(-sq((u.y - o1) / 0.05)), f2 = exp(-sq((u.y - o2) / 0.03)) * 0.6, gl2 = exp(-sq((u.y - o1) / 0.3)) * 0.25, fk = 0.75 + 0.25 * sin(tt * 37.0 + v_q.y);
        L = (mix(sOR, sWH, 0.6) * f1 + sOR * f2 + sCR * gl2) * v_q.z * fk * (1.0 - smoothstep(0.85, 1.0, abs(x))); }
      else if (v_k < 301.5) { // 301 a field of embers (a unit disc): thousands of motes drifting up and out, twinkling, crimson to white (in one quad: the shader instances them); v_q.x its age 0..1 (it spreads and thins), v_q.y seed, v_q.z density
        float ag = clamp(v_q.x, 0.0, 1.0), m2 = 0.0; vec3 ec = vec3(0.0); for (int i = 0; i < 3; i++) { float fi = float(i), s = 7.0 + fi * 6.0; vec2 p = u * s * (1.0 - 0.35 * ag) + vec2(v_q.y * (fi + 1.0), tt * (0.6 + fi * 0.35) + ag * 3.0); vec2 gi = floor(p), gf = fract(p) - 0.5; float hh = h1(gi + fi * 17.0), ml = step(1.0 - v_q.z * 0.55, hh) * exp(-dot(gf - (vec2(h1(gi + 3.0), h1(gi + 7.0)) - 0.5) * 0.6, gf - (vec2(h1(gi + 3.0), h1(gi + 7.0)) - 0.5) * 0.6) * 90.0) * (0.55 + 0.45 * sin(tt * (5.0 + hh * 9.0) + hh * 30.0));
          ec += (hh > 0.93 ? sWH : hh > 0.75 ? sOR : sCR) * ml; }
        L = ec * 1.4 * (1.0 - ag * ag) * (1.0 - smoothstep(0.55, 1.0, r)); }
      else if (v_k < 302.5) { // 302 a fireball (a unit disc): a white-hot heart, turbulent cells boiling outward with structure kept (domain-warped), a darker crimson skin at its limb; cooling as v_q.x (its age) goes 0..1; v_q.y seed, v_q.z strength
        float ag = clamp(v_q.x, 0.0, 1.0); vec2 w = vec2(fbm(u * 2.5 + v_q.y + tt * 0.3), fbm(u * 2.5 - v_q.y + 4.0 - tt * 0.3)); float cel = fbm(u * 3.5 + w * 1.8 + vec2(0.0, tt * 0.6)), rr = r / (0.55 + 0.4 * ag);
        float body = smoothstep(1.0, 0.65 + 0.2 * cel, rr), k = clamp((1.0 - rr * 0.75) * 1.6 + cel * 0.8 - ag * 1.4, 0.0, 2.2), skin = exp(-sq((rr - 0.85) / 0.12)) * 0.4;
        vec3 hc = k < 1.0 ? mix(sCR * 0.5, sOR, k) : mix(sOR, sWH, min(1.0, k - 1.0));
        L = (hc * body * (0.6 + 0.5 * cel) + sCR * skin * (1.0 - ag)) * v_q.z * (1.0 - ag * 0.6); L *= 1.0 - smoothstep(0.9, 1.0, r); }
      else if (v_k < 303.5) { // 303 a pillar of fire (uv.x across, uv.y -1 its top .. 1 its foot): a white-hot core, a turbulent body rushing up, tongues at its ragged top, its foot flaring; v_q.x the core's width, v_q.y seed, v_q.z its heat
        float x = u.x, y = u.y, yy = (y + 1.0) * 0.5, w = max(v_q.x, 0.05) * (1.0 + 0.9 * smoothstep(0.75, 1.0, yy)) * (0.75 + 0.25 * yy), tb2 = fbm(vec2(x * 3.0 + v_q.y, y * 2.5 + tt * 3.5)), xo = (tb2 - 0.5) * 0.25;
        float core = exp(-sq((x - xo * 0.5) / (w * 0.4))), body = exp(-sq((x - xo) / (w * 1.2))) * (0.55 + 0.6 * tb2), top = smoothstep(0.0, 0.35, yy + (tb2 - 0.5) * 0.3), foot = 1.0 - smoothstep(0.9, 1.0, yy);
        float k = clamp(v_q.z * (0.4 + core * 1.3 + 0.3 * tb2), 0.0, 2.3); vec3 hc = k < 1.0 ? mix(sCR, sOR, k) : mix(sOR, sWH, min(1.0, k - 1.0));
        L = hc * (core * 0.9 + body * 0.6) * top * foot * min(1.0, v_q.z); }
      else if (v_k < 304.5) { // 304 a meteor's trail (uv.x -1 its tail .. 1 its head, uv.y across): a plasma streak widening to its head, turbulence raked back along it, the head white-hot; v_q.x speed, v_q.y seed, v_q.z strength
        float x = u.x, s = (x + 1.0) * 0.5, w = 0.08 + 0.55 * pow(s, 1.6), tb2 = fbm(vec2(x * 4.0 - tt * (6.0 + 10.0 * v_q.x) + v_q.y, u.y * 3.0)), core = exp(-sq(u.y / (w * 0.35))), body = exp(-sq(u.y / w)) * (0.4 + 0.7 * tb2);
        float k = clamp(0.3 + 1.6 * s * s + 0.4 * core, 0.0, 2.3); vec3 hc = k < 1.0 ? mix(sCR, sOR, k) : mix(sOR, sWH, min(1.0, k - 1.0));
        L = hc * (core * 0.7 + body * 0.55) * smoothstep(-1.0, -0.4, x) * (1.0 - smoothstep(0.88, 1.0, x)) * v_q.z; }
      else if (v_k < 305.5) { // 305 a burning corona on the floor (a unit disc): a ring of flame at radius v_q.x, tongues licking out from it, an inner heat; v_q.y seed, v_q.z strength
        float R0 = max(v_q.x, 0.1), h = r - R0, fl = fbm(vec2(an * 7.0 + v_q.y, r * 3.0 - tt * 3.0)), tng = pow(fl, 2.0) * smoothstep(-0.05, 0.0, h) * exp(-max(h, 0.0) / (0.06 + 0.12 * fl)), band = exp(-sq(h / 0.03)) * (0.6 + 0.6 * fl), inner = step(r, R0) * smoothstep(0.0, R0, r) * 0.18 * fl;
        L = (mix(sOR, sWH, 0.3) * band + mix(sCR, sOR, fl) * tng * 1.4 + sCR * inner) * v_q.z; L *= 1.0 - smoothstep(0.95, 1.0, r); }
      else if (v_k < 306.5) { // 306 an infernal portal (a unit disc): arms of fire spiralling into a dark heart, a rune-lit rim; v_q.x how far open (0..1), v_q.y spin, v_q.z strength
        float op = clamp(v_q.x, 0.0, 1.0), R0 = 0.88 * op + 0.02, sw = an + v_q.y * tt + 3.0 * log(r + 0.05), arms = pow(0.5 + 0.5 * cos(3.0 * sw + fbm(u * 3.0 + tt * 0.5) * 2.0), 6.0) * smoothstep(0.12, 0.45, r / R0) * step(r, R0);
        float rim = exp(-sq((r - R0) / 0.025)), crd = (an - tt * 0.4) * 7.0, rn = smoothstep(0.15, 0.05, abs(fract(crd) - 0.5)) * exp(-sq((r - R0 * 0.93) / 0.012)) * step(0.4, h1(vec2(floor(crd), 5.0)));
        L = (mix(sCR, sOR, 0.5) * arms * (1.0 - r / max(R0, 0.01)) * 1.3 + mix(sOR, sWH, 0.5) * (rim + rn * 0.8)) * v_q.z; L *= 1.0 - smoothstep(0.95, 1.0, r); }
      else if (v_k < 307.5) { // 307 a shock front tearing the sky (a unit disc): radial streaks thrown out behind a front at v_q.x, the clouds' torn edges lit; v_q.y seed, v_q.z strength
        float R0 = v_q.x, h = r - R0, st2 = pow(n2(vec2(an * 40.0 + v_q.y, 0.0)), 4.0) * step(h, 0.0) * exp(h * 3.0) * smoothstep(0.05, 0.4, r), front = exp(-sq(h / 0.03)) * (0.6 + 0.5 * fbm(vec2(an * 8.0, tt)));
        L = (mix(sOR, sWH, 0.4) * front + mix(sCR, sOR, 0.5) * st2 * 1.3) * v_q.z * (1.0 - smoothstep(0.85, 1.0, R0)); L *= 1.0 - smoothstep(0.95, 1.0, r); }
      else if (v_k < 308.5) { // 308 a cross of plasma detonating (a unit disc): two crescents crossing as an X, blazing then thrown wide, a burst at the crossing; v_q.x its age 0..1, v_q.y seed, v_q.z strength
        float ag = clamp(v_q.x, 0.0, 1.0), d1 = abs(u.x + u.y) * 0.7071, d2 = abs(u.x - u.y) * 0.7071, ln = 0.04 + 0.12 * ag, reach = 0.35 + 0.65 * sqrt(ag);
        float arm = (exp(-sq(d1 / ln)) + exp(-sq(d2 / ln))) * (1.0 - smoothstep(reach * 0.75, reach, r)), burst = exp(-r * r / (0.02 + 0.2 * ag)), fl = fbm(u * 4.0 + v_q.y + tt);
        L = (mix(sOR, sWH, 0.7 - 0.5 * ag) * arm * (0.7 + 0.5 * fl) + mix(sOR, sWH, 1.0 - ag) * burst * 1.4) * v_q.z * (1.0 - ag * ag); L *= 1.0 - smoothstep(0.92, 1.0, r); }
      else if (v_k < 309.5) { // 309 the ground fractured (a unit disc on the floor): fissures radiating and ringing, molten in them, spreading to v_q.x and cooling as v_q.z (heat) falls; v_q.y seed
        float sp = smoothstep(r - 0.06, r + 0.02, v_q.x), sd = v_q.y, rad = abs(fract(an * 1.9099 + (fbm(vec2(r * 3.0, sd)) - 0.5) * 0.6 + sd) - 0.5) * r * 6.0, rg = abs(fract(r * 4.0 + fbm(vec2(an * 3.0, sd + 1.0)) * 0.6) - 0.5);
        float fis = max(exp(-sq(rad / 0.05)) * step(0.12, r), exp(-sq(rg / 0.035)) * step(0.5, h1(vec2(floor(r * 4.0), floor(an * 2.0) + sd)))), hk = clamp(v_q.z, 0.0, 1.6), glw = exp(-sq(rad / 0.18)) * 0.25 * step(0.12, r);
        vec3 hc = hk < 1.0 ? mix(sCR * 0.6, sOR, hk) : mix(sOR, sWH, min(1.0, hk - 1.0));
        L = hc * (fis + glw) * sp * min(1.0, hk + 0.15); L *= 1.0 - smoothstep(0.92, 1.0, r); }
      else if (v_k < 310.5) { // 310 a plasma jet (uv.x across, uv.y -1 its tip .. 1 its nozzle): a plume flaring out of the nozzle, shock diamonds down its core, ragged turbulent edges; v_q.x the width, v_q.y seed, v_q.z strength
        float yy = (1.0 - u.y) * 0.5, w = max(v_q.x, 0.05) * (0.45 + 0.9 * yy), tb2 = fbm(vec2(u.x * 4.0 + v_q.y, yy * 5.0 - tt * 8.0)), body = exp(-sq(u.x / (w * (0.8 + 0.4 * tb2)))), core = exp(-sq(u.x / (w * 0.25))), dia = pow(0.5 + 0.5 * cos(yy * 30.0 - tt * 4.0), 4.0) * core * (1.0 - yy);
        float k = clamp(0.35 + 1.3 * core * (1.0 - yy) + 0.6 * dia, 0.0, 2.3); vec3 hc = k < 1.0 ? mix(sCR, sOR, k) : mix(sOR, sWH, min(1.0, k - 1.0));
        L = hc * (body * (0.5 + 0.4 * tb2) + dia * 0.8) * (1.0 - smoothstep(0.6, 1.0, yy)) * smoothstep(0.0, 0.06, 1.0 - u.y) * v_q.z; }
      else { // 311 a ring of crimson energy across the floor (a unit disc): its front at v_q.x, ember spikes thrown out of it, a trailing glow; v_q.y seed, v_q.z strength
        float R0 = v_q.x, h = r - R0, nn = fbm(vec2(an * 9.0 + v_q.y, tt * 1.5)), crest = exp(-sq(h / 0.022)) * (0.7 + 0.5 * nn), spk = pow(n2(vec2(an * 30.0 + v_q.y, 0.0)), 6.0) * smoothstep(0.0, 0.02, h) * exp(-h / 0.08) * 2.0, trail = step(h, 0.0) * exp(h / 0.1) * 0.3;
        L = (mix(sOR, sWH, 0.45) * crest + mix(sCR, sOR, 0.6) * spk + sCR * trail) * v_q.z * (1.0 - smoothstep(0.88, 1.0, R0)); L *= 1.0 - smoothstep(0.96, 1.0, r); } }
    /*</SM-FX>*/
    /*<AS-FX kinds 320..335 (v436 AS: 20g5-asmodeus-moves.js, 02f6-asmodeus-model.js, Asmodeus the Fester)>*/
    else if (v_k > 319.5 && v_k < 335.5) { float tt = u_t, an = atan(u.y, u.x), sec = 0.8975979; vec3 aCR = vec3(0.9, 0.04, 0.14), aRU = vec3(1.0, 0.12, 0.3), aPK = vec3(1.0, 0.55, 0.7), aVI = vec3(0.55, 0.12, 0.95), aWH = vec3(1.0, 0.9, 0.95);
      if (v_k < 320.5) { // 320 the Scorpio sigil on the floor (a unit disc squashed by its quad): rings, a heptagram, seven ruby filaments, a band of runes, the sign at its heart; drawn on as v_q.x goes 0..1 (past 1 hotter), v_q.y its turn, v_q.z strength
        float a2 = an + v_q.y, rv = smoothstep(r - 0.05, r + 0.02, v_q.x * 1.05), am = mod(a2 + sec * 0.5, sec) - sec * 0.5, pd = r * cos(am);
        float ring = exp(-sq((r - 0.96) / 0.009)) + exp(-sq((r - 0.88) / 0.006)) * 0.7 + exp(-sq((r - 0.62) / 0.008)) * 0.8 + exp(-sq((r - 0.36) / 0.006)) * 0.6;
        float star = exp(-sq((pd - 0.196) / 0.007)) * step(r, 0.89), spk = exp(-sq(r * sin(am) / 0.006)) * step(0.36, r) * step(r, 0.88);
        float crd = a2 * 6.6845, dd = fract(crd) - 0.5, rb = (r - 0.92) / 0.03, hh = h1(vec2(floor(crd), 21.0)), rune = max(smoothstep(0.12, 0.05, abs(dd)) * step(abs(rb), 0.7), smoothstep(0.16, 0.06, abs(rb * 0.4 - dd * (hh > 0.5 ? 1.0 : -1.0))) * step(abs(dd), 0.35) * step(abs(rb), 0.8)) * step(0.3, hh);
        float gly = exp(-sq(asGly(vec2(u.x, -u.y) / 0.25) * 0.25 / 0.012)) * smoothstep(0.45, 0.85, v_q.x), fil = pow(0.5 + 0.5 * sin(r * 30.0 - tt * 5.0), 6.0) * spk, hk = 0.5 + 0.45 * max(v_q.x - 1.0, 0.0);
        L = (mix(aCR, aRU, hk) * (ring * 0.85 + star * 0.8 + rune * 0.8 + spk * 0.5 + exp(-r * r * 18.0) * 0.3) + aPK * (fil * 0.8 + gly * 1.2) + aVI * exp(-sq((r - 0.75) / 0.12)) * 0.12) * rv * v_q.z;
        L += aPK * exp(-sq((r - v_q.x * 1.02) / 0.03)) * step(v_q.x, 1.0) * 0.7 * v_q.z; L *= 1.0 - smoothstep(0.97, 1.0, r); }
      else if (v_k < 321.5) { // 321 a burst of venom crystal (a unit disc): a hot core, sharp ruby shards flung out as rays, a ring of droplets, violet sparks; v_q.x its age 0..1, v_q.y seed, v_q.z strength
        float ag = clamp(v_q.x, 0.0, 1.0), sd = v_q.y, rays = pow(n2(vec2(an * 9.0 + sd, sd)), 6.0) * 3.0, ray = rays * exp(-max(r - 0.05, 0.0) / (0.12 + 0.75 * ag)) * smoothstep(0.0, 0.08, r);
        float drop = exp(-sq((r - (0.25 + 0.65 * ag)) / 0.04)) * pow(n2(vec2(an * 22.0 + sd * 3.0, 4.0)), 4.0) * 2.0, core = exp(-r * r / (0.01 + 0.06 * ag)), fl = n2(u * 9.0 + sd + tt);
        L = (aPK * core * 1.6 * (1.0 - ag) + mix(aRU, aPK, 0.4) * ray * (1.0 - ag * 0.7) + aCR * drop * (1.0 - ag) + aVI * fl * exp(-r * r * 4.0) * 0.25 * (1.0 - ag)) * v_q.z; L *= 1.0 - smoothstep(0.9, 1.0, r); }
      else if (v_k < 322.5) { // 322 a stinger's trail (uv.x -1 behind .. 1 ahead): a curved blade of crimson light, its cutting edge a sharp hot line, opacity falling inward, venom flowing in it, violet filaments, crystal glints, streaks; v_q.x age 0..1, v_q.y seed, v_q.z strength
        vec2 q = u - vec2(-0.85, 0.0); float d = length(q), a = atan(q.y, q.x), h = d - 1.62, span = 1.0 - smoothstep(0.55, 0.92, abs(a)), w = 0.36 * (1.0 - smoothstep(0.0, 0.92, abs(a))) + 0.03;
        float fl = fbm(vec2(a * 6.0 - tt * 4.0 + v_q.y, d * 5.0)), edgeL = exp(-sq(h / 0.016)) * span, inner = step(h, 0.0) * pow(smoothstep(-w, 0.0, h), 2.4) * span, fil = exp(-sq((h + w * 0.55 + 0.04 * sin(a * 9.0 + tt * 6.0)) / 0.01)) * span;
        float gl2 = step(0.94, h1(floor(vec2(a * 40.0, h * 30.0)) + v_q.y)) * step(h, 0.0) * step(-w, h) * span, strk = pow(n2(vec2(d * 40.0, a * 3.0 - tt * 9.0)), 6.0) * inner;
        L = (aWH * edgeL * 1.2 + mix(aCR, aRU, fl) * inner * (0.5 + 0.6 * fl) + aVI * fil * 0.7 + aPK * (gl2 * 1.2 + strk * 0.6)) * v_q.z * (1.0 - smoothstep(0.7, 1.0, v_q.x)); L *= (1.0 - smoothstep(0.92, 1.0, abs(u.x))) * (1.0 - smoothstep(0.9, 1.0, abs(u.y))); }
      else if (v_k < 323.5) { // 323 a Venom Debt mark (a unit disc over a monster): a fine ring, one rune lit for each stack (v_q.x 0..7) turning, a heptagram from four, at seven the complete scorpion seal; v_q.y phase, v_q.z strength (a flash on a new stack)
        float n = v_q.x, a2 = mod(an - tt * 0.8 + v_q.y + 6.2831853, 6.2831853), k = floor(a2 / sec), am = mod(a2, sec) - sec * 0.5, lit = step(k + 0.5, n);
        float ring = exp(-sq((r - 0.74) / 0.025)) * (0.35 + 0.1 * n), rune = exp(-(sq(r - 0.74) + sq(am * 0.74)) / 0.004) * lit, rn2 = exp(-(sq(r - 0.86) + sq(am * 0.86 * 3.0)) / 0.002) * lit * step(2.5, n);
        float pd = r * cos(mod(a2 + sec * 0.5, sec) - sec * 0.5), star = exp(-sq((pd - 0.165) / 0.012)) * step(r, 0.76) * step(3.5, n), seal = step(6.5, n), gly = exp(-sq(asGly(vec2(u.x, -u.y) / 0.36) * 0.36 / 0.035)) * seal;
        L = (aRU * ring + aPK * (rune * 1.2 + rn2 * 0.8) + aCR * star * 0.8 + mix(aRU, aWH, 0.35) * gly * (1.1 + 0.3 * sin(tt * 6.0)) + aRU * exp(-r * r * 6.0) * 0.25 * seal) * v_q.z; L *= 1.0 - smoothstep(0.92, 1.0, r); }
      else if (v_k < 324.5) { // 324 the Crimson Labyrinth on the floor (a unit disc): a heptagonal web of ruby wire (rings, spokes, the cross-threads between them), runes round its rim, energy running inward along it, more turning layers at level 7; v_q.x drawn on 0..1, v_q.y its time + 100 x its layers, v_q.z strength
        float lay = floor(v_q.y / 100.0), ph = v_q.y - lay * 100.0, p = clamp(v_q.x, 0.0, 1.0), a2 = an + 0.3, am = mod(a2 + sec * 0.5, sec) - sec * 0.5, pd = r * cos(am) / 0.901;
        float rings = 0.0; for (int i = 0; i < 5; i++) { float rr = 0.95 - float(i) * 0.18; rings += exp(-sq((pd - rr) / 0.008)); }
        float spk = exp(-sq(r * sin(am) / 0.007)) * step(0.06, r) * step(pd, 0.96), xt = exp(-sq((fract(pd * 5.55 + am / sec * 1.2) - 0.5) * 0.18 / 0.006)) * step(0.1, pd) * step(pd, 0.94);
        float lay2 = 0.0; if (lay > 0.5) { float a3 = an - ph * 0.35, am3 = mod(a3 + sec * 0.5, sec) - sec * 0.5, pd3 = r * cos(am3) / 0.901; lay2 = (exp(-sq((pd3 - 0.68) / 0.007)) + exp(-sq((pd3 - 0.34) / 0.007)) + exp(-sq(r * sin(am3) / 0.006)) * step(pd3, 0.7) * step(0.3, pd3)) * step(1.5, lay + 0.6); }
        float crd = an * 7.0, dd = fract(crd) - 0.5, hh = h1(vec2(floor(crd), 33.0)), rune = smoothstep(0.14, 0.05, abs(dd)) * exp(-sq((r - 0.99) / 0.012)) * step(0.35, hh);
        float pul = pow(0.5 + 0.5 * sin(pd * 22.0 + ph * 5.0), 8.0), out1 = smoothstep(0.0, 0.35, p) * (rings * 0.9 + spk * 0.6), con = smoothstep(0.3, 1.0, p) * (xt * 0.7 + rune), glw = exp(-r * r * 2.5) * 0.12 * p;
        L = (mix(aCR, aRU, 0.5) * (out1 + con + lay2 * 0.8 * p) + aPK * (rings + spk) * pul * 0.6 * p + aVI * glw + aVI * lay2 * 0.3) * v_q.z; L *= 1.0 - smoothstep(0.97, 1.0, r); }
      else if (v_k < 325.5) { // 325 the Venom Crucible's light (a unit disc; the heart's radius v_q.x of it): a ruby heart, a pink limb, seven long rays turning, violet filaments round it, a controlled bloom; v_q.y the bloom 0..1, v_q.z strength
        float R0 = max(v_q.x, 0.02), q = r / R0, bl = clamp(v_q.y, 0.0, 1.0), a2 = an + tt * 0.12, core = exp(-q * q * 3.2), limb = exp(-sq((q - 1.0) / 0.1)) * 0.45;
        float ray = pow(abs(cos(a2 * 3.5)), 70.0) * exp(-max(q - 1.0, 0.0) * (1.4 - 0.5 * bl)) * step(1.0, q), fil = pow(fbm(vec2(an * 3.0 - tt * 0.5, q * 2.5 - tt * 0.8)), 3.0) * exp(-sq((q - 1.5) / 0.4)) * 1.6, bloom = 0.28 * exp(-max(q - 0.9, 0.0) * 1.1) * (1.0 - smoothstep(0.3, 1.0, r));
        L = (mix(aRU, aPK, 0.4 + 0.3 * bl) * core * (0.9 + 0.3 * bl) + aPK * limb + aRU * (bloom + ray * (0.5 + 0.5 * bl)) + aVI * fil * (0.6 + 0.6 * bl)) * v_q.z; L *= 1.0 - smoothstep(0.82, 1.0, r); }
      else if (v_k < 326.5) { // 326 a ring of crystal blades across the floor (a unit disc): its front at v_q.x, ruby blades fanning out of it, venom trailing behind, violet light; v_q.y seed, v_q.z strength
        float R0 = v_q.x, h = r - R0, nn = fbm(vec2(an * 9.0 + v_q.y, tt * 1.5)), crest = exp(-sq(h / 0.02)) * (0.7 + 0.5 * nn), bc = an * 14.0 + v_q.y, bf = fract(bc) - 0.5, bh = h1(vec2(floor(bc), v_q.y));
        float bld = step(0.0, h) * step(h, 0.16 * bh + 0.03) * smoothstep(0.42 * (1.0 - h / (0.16 * bh + 0.03)), 0.0, abs(bf)) * step(0.25, bh), trail = step(h, 0.0) * exp(h / 0.09) * (0.3 + 0.4 * nn);
        L = (aPK * crest + mix(aRU, aPK, 0.3) * bld * 1.3 + aCR * trail + aVI * trail * 0.3 * nn) * v_q.z * (1.0 - smoothstep(0.88, 1.0, R0)); L *= 1.0 - smoothstep(0.96, 1.0, r); }
      else if (v_k < 327.5) { // 327 black-violet motes swirling (a unit disc): the dark of a vanishing, its light only at the motes' rims; v_q.x age 0..1, v_q.y seed, v_q.z strength
        float ag = clamp(v_q.x, 0.0, 1.0), m2 = 0.0; for (int i = 0; i < 2; i++) { float fi = float(i); vec2 p = vec2(an * (5.0 + fi * 3.0) / 6.2831853 * 6.0 + tt * (1.5 + fi) + v_q.y, r * (9.0 + fi * 5.0) - tt * 2.0 * (1.0 - ag)); vec2 gi = floor(p), gf = fract(p) - 0.5; float hh = h1(gi + fi * 11.0); m2 += step(0.55, hh) * exp(-dot(gf, gf) * 40.0) * (0.5 + 0.5 * sin(tt * 9.0 + hh * 20.0)); }
        L = (mix(aVI, aRU, 0.35) * m2 * 0.9 + aVI * exp(-sq((r - 0.3 - 0.5 * ag) / 0.15)) * 0.25) * v_q.z * (1.0 - ag * ag); L *= 1.0 - smoothstep(0.75, 1.0, r); }
      else if (v_k < 328.5) { // 328 a crystal shattering (a unit disc): shards flung outward on streaks, flashing as they turn, a pale burst at its heart; v_q.x age 0..1, v_q.y seed, v_q.z strength
        float ag = clamp(v_q.x, 0.0, 1.0), cel = an * 26.0 / 6.2831853 * 2.0, ci = floor(cel), cf = fract(cel) - 0.5, hh = h1(vec2(ci, v_q.y)), rr = (0.15 + 0.85 * sqrt(ag)) * (0.4 + 0.6 * hh), d = r - rr;
        float sh = exp(-sq(cf / (0.12 + 0.1 * hh))) * exp(-sq(d / (0.035 + 0.02 * hh))) * step(0.25, hh), stk = exp(-sq(cf / 0.05)) * step(d, 0.0) * exp(d / (0.08 + 0.2 * ag)) * step(0.25, hh), fl = 0.6 + 0.4 * sin(tt * 20.0 + hh * 40.0);
        L = (mix(aRU, aWH, 0.3 * fl) * sh * 1.5 + aCR * stk * 0.6 + aPK * exp(-r * r / (0.005 + 0.05 * ag)) * (1.0 - ag)) * v_q.z * (1.0 - ag * ag); L *= 1.0 - smoothstep(0.92, 1.0, r); }
      else if (v_k < 329.5) { // 329 a pillar of crimson-violet energy (uv.x across, uv.y -1 its top .. 1 its foot): a hot core, crystalline striations rushing up, violet sheath, its foot flaring; v_q.x the core's width, v_q.y seed, v_q.z strength
        float x = u.x, yy = (u.y + 1.0) * 0.5, w = max(v_q.x, 0.05) * (1.0 + 0.8 * smoothstep(0.75, 1.0, yy)) * (0.75 + 0.25 * yy), tb2 = fbm(vec2(x * 3.0 + v_q.y, u.y * 2.5 + tt * 4.0)), xo = (tb2 - 0.5) * 0.18;
        float core = exp(-sq((x - xo * 0.5) / (w * 0.35))), body = exp(-sq((x - xo) / (w * 1.15))) * (0.55 + 0.6 * tb2), str = pow(abs(sin(x * 40.0 + tb2 * 6.0)), 12.0) * body, top = smoothstep(0.0, 0.3, yy + (tb2 - 0.5) * 0.3), foot = 1.0 - smoothstep(0.9, 1.0, yy);
        L = (mix(aPK, aWH, 0.4) * core * 0.9 + aRU * body * 0.6 + aPK * str * 0.4 + aVI * exp(-sq((x - xo) / (w * 2.2))) * 0.35) * top * foot * v_q.z; }
      else if (v_k < 330.5) { // 330 an alchemical rune circle (a unit disc): twin rings, a heptagram, seven small sigils round it, the inner ring of runes; drawn on by v_q.x, turned by v_q.y, v_q.z strength
        float a2 = an + v_q.y, am = mod(a2 + sec * 0.5, sec) - sec * 0.5, pd = r * cos(am), rv = smoothstep(a2 - 0.2, a2, v_q.x * 6.2831853 - 3.14159) + step(1.0, v_q.x);
        float ring = exp(-sq((r - 0.94) / 0.012)) + exp(-sq((r - 0.86) / 0.008)) * 0.7 + exp(-sq((r - 0.45) / 0.008)) * 0.6, star = exp(-sq((pd - 0.86 * 0.2225) / 0.008)) * step(r, 0.87);
        vec2 sc = vec2(cos(a2 - am), sin(a2 - am)) * 0.66; float sg = exp(-sq((length(u - vec2(sc.x, sc.y) * 0.0 - vec2(cos(an - am), sin(an - am)) * 0.66) - 0.08) / 0.01)), crd = a2 * 9.0, dd = fract(crd) - 0.5, hh = h1(vec2(floor(crd), 51.0)), rune = smoothstep(0.12, 0.05, abs(dd)) * exp(-sq((r - 0.9) / 0.018)) * step(0.3, hh);
        L = (mix(aCR, aRU, 0.6) * (ring + star * 0.8 + rune) + aPK * sg * 0.8 + aVI * exp(-sq((r - 0.7) / 0.2)) * 0.1) * clamp(rv, 0.0, 1.0) * v_q.z; L *= 1.0 - smoothstep(0.97, 1.0, r); }
      else if (v_k < 331.5) { // 331 a corruption field on the floor (a unit disc): a crimson-violet stain spreading to v_q.x, its edge crawling, fractures of venom light through it; v_q.y seed, v_q.z strength
        float R0 = max(v_q.x, 0.05), nz = fbm(u * 3.0 + v_q.y), e = r / R0 + (nz - 0.5) * 0.35, inside = smoothstep(1.0, 0.8, e), rim = exp(-sq((e - 0.9) / 0.06));
        float c1 = abs(fract(an * 1.6 + fbm(vec2(r * 4.0, v_q.y)) * 0.8) - 0.5) * r * 6.0, c2 = abs(fract(r * 5.0 + fbm(vec2(an * 2.0, v_q.y + 3.0)) * 0.7) - 0.5), fis = max(exp(-sq(c1 / 0.04)) * step(0.1, r), exp(-sq(c2 / 0.03)) * step(0.55, h1(vec2(floor(r * 5.0), floor(an * 2.0)))));
        L = (aCR * inside * 0.18 * (0.6 + 0.6 * nz) + aVI * inside * 0.12 * (1.0 - nz) + aRU * rim * 0.5 + aPK * fis * inside * (0.6 + 0.4 * sin(tt * 3.0 + r * 10.0))) * v_q.z; L *= 1.0 - smoothstep(0.95, 1.0, r); }
      else if (v_k < 332.5) { // 332 a ruby filament between two points (uv.x -1 .. 1 along, uv.y across): a fine wire of light, a little writhe, pulses running along it; v_q.x the writhe, v_q.y seed, v_q.z strength
        float x = u.x, env2 = 1.0 - x * x, o1 = (fbm(vec2(x * 2.5 + v_q.y, tt * 2.0)) - 0.5) * v_q.x * env2, f1 = exp(-sq((u.y - o1) / 0.07)), gl2 = exp(-sq((u.y - o1) / 0.35)) * 0.25, pul = pow(0.5 + 0.5 * sin(x * 9.0 - tt * 7.0 + v_q.y), 6.0);
        L = (mix(aRU, aPK, 0.3 + 0.5 * pul) * f1 + aVI * gl2 + aWH * f1 * pul * 0.5) * v_q.z * (1.0 - smoothstep(0.88, 1.0, abs(x))); }
      else if (v_k < 333.5) { // 333 the spectral Scorpio sign (a unit disc): the great sign in light, a halo of rings round it; v_q.x its reveal 0..1, v_q.y seed, v_q.z strength
        float rv = clamp(v_q.x, 0.0, 1.0), d = asGly(vec2(u.x, -u.y) / 0.62) * 0.62, gly = exp(-sq(d / 0.02)) + exp(-sq(d / 0.07)) * 0.35, ring = exp(-sq((r - 0.9) / 0.012)) + exp(-sq((r - 0.82) / 0.008)) * 0.6, fl = fbm(u * 4.0 + tt * 0.6 + v_q.y);
        L = (mix(aRU, aWH, 0.35) * gly * (0.8 + 0.4 * fl) + aRU * ring * 0.7 + aVI * exp(-r * r * 2.0) * 0.2 * fl) * rv * v_q.z; L *= 1.0 - smoothstep(0.95, 1.0, r); }
      else if (v_k < 334.5) { // 334 a dome of violet shock (uv a unit disc; its foot the middle line): its bright silhouette at radius v_q.x, a faint shell, ripples, the foot a squashed ring; v_q.y seed, v_q.z strength
        float R0 = max(v_q.x, 0.04), up = step(u.y, 0.0), rd = length(vec2(u.x, u.y * (up > 0.5 ? 1.0 : 1.0 / 0.55))), h = rd - R0, nn = fbm(vec2(an * 5.0 + v_q.y, rd * 7.0 - tt * 2.0));
        float sil = exp(-sq(h / (0.018 + 0.03 * R0))) * (0.75 + 0.5 * nn), shell = up * step(rd, R0) * clamp(1.0 / sqrt(max(0.02, 1.0 - sq(rd / R0))) - 1.0, 0.0, 3.0) * 0.1, rip = up * step(rd, R0) * pow(0.5 + 0.5 * sin(rd * 55.0 - tt * 10.0 + nn * 4.0), 6.0) * 0.1;
        L = (mix(aVI, aPK, 0.45) * sil + mix(aVI, aRU, 0.4) * (shell + rip)) * v_q.z * (1.0 - smoothstep(0.85, 1.0, R0)); L *= 1.0 - smoothstep(0.95, 1.0, r); }
      else { // 335 a field of black-crimson crystal grains rising (a unit disc): motes drifting up and thinning, crimson to pink; v_q.x age 0..1, v_q.y seed, v_q.z density
        float ag = clamp(v_q.x, 0.0, 1.0); vec3 ec = vec3(0.0); for (int i = 0; i < 3; i++) { float fi = float(i), s = 7.0 + fi * 5.0; vec2 p = u * s + vec2(v_q.y * (fi + 1.0), tt * (0.7 + fi * 0.4) + ag * 4.0); vec2 gi = floor(p), gf = fract(p) - 0.5, of = (vec2(h1(gi + 3.0), h1(gi + 7.0)) - 0.5) * 0.6; float hh = h1(gi + fi * 17.0), ml = step(1.0 - v_q.z * 0.6, hh) * exp(-dot(gf - of, gf - of) * 110.0) * (0.55 + 0.45 * sin(tt * (5.0 + hh * 9.0) + hh * 30.0));
          ec += (hh > 0.93 ? aWH : hh > 0.7 ? aPK : aRU) * ml; }
        L = ec * 1.3 * (1.0 - ag * ag) * (1.0 - smoothstep(0.55, 1.0, r)); } }
    /*</AS-FX>*/
    /*<RZA-FX kinds 450..465 (v464 RZ-A: 20g6-raziel-moves.js, Raziel the Twin Revelation). Fire and ice never share a picture: fire is turbulent, rising, white-hot at its heart and ragged at its edge, with embers; ice is
      straight and sharp, crystalline and refractive, spiralling shards, glints and mist>*/
    else if (v_k > 449.5 && v_k < 465.5) { float tt = u_t, an = atan(u.y, u.x), sd = v_q.y; vec3 ICE = vec3(0.42, 0.84, 1.0), PALE = vec3(0.84, 0.97, 1.0), DEEP = vec3(0.12, 0.42, 1.0), EMB = vec3(1.0, 0.58, 0.16);
      if (v_k < 450.5) { // 450 Lux's breath (uv.x -1 the mouth .. 1 its far end, uv.y across): a turbulent stream of fire widening as it goes and curling toward screen-up (col.r 0.5 + 0.5 x the up-ness of +uv.y), white-hot at the throat, orange then crimson at its ragged edges, plasma filaments, licks breaking off, embers; v_q.x its bend, v_q.y seed, v_q.z strength, col.g its heat
        float x = u.x, s = x * 0.5 + 0.5, upS = col.r * 2.0 - 1.0, heat = 0.7 + col.g * 0.6, fl = tt * 2.4;
        float yc = v_q.x * (1.0 - x * x) - upS * 0.14 * s * s, w = 0.07 + 0.36 * pow(s, 0.8), yy = (u.y - yc) / w;
        float wq = rzF3(vec2(s * 4.0 - fl, yy * 0.6) + sd), n = rzF3(vec2(s * 7.0 - fl * 1.7, yy * 1.4 + wq * 1.8) + sd * 3.0);
        float d = abs(yy + (wq - 0.5) * 0.9), body = 1.0 - smoothstep(0.3, 1.05, d + (n - 0.5) * 0.75), core = exp(-sq(d / (0.32 - 0.16 * s))) * (1.0 - smoothstep(0.15, 0.85, s));
        float tk = body * (0.5 + 0.62 * n) * (1.0 - 0.42 * s) + core * 0.65;
        float fil = exp(-sq((fract(yy * 0.9 + n * 1.6 - s * 3.0 + tt * 0.8) - 0.5) / 0.05)) * body * smoothstep(0.1, 0.4, s) * 0.32;
        float lick = smoothstep(0.55, 0.85, n) * smoothstep(0.75, 1.2, d) * (1.0 - smoothstep(1.2, 1.9, d)) * step(0.0, yy * upS) * smoothstep(0.2, 0.5, s);
        vec2 ep = vec2(s * 20.0 - tt * 5.5, yy * 2.2 + tt * 2.0 * upS), ef = fract(ep) - 0.5; float eh = h1(floor(ep) + sd);
        float emb = step(0.87, eh) * exp(-dot(ef, ef) * 55.0) * smoothstep(0.25, 0.6, s) * (0.55 + 0.45 * sin(tt * 17.0 + eh * 50.0)) * (1.0 - smoothstep(1.2, 2.2, d));
        float ends = smoothstep(-1.0, -0.86, x) * (1.0 - smoothstep(0.5, 1.0, x + (n - 0.5) * 0.45));
        L = (ramp(tk * heat) * 1.05 + vec3(1.0, 0.5, 0.18) * (fil + lick * 0.4) + vec3(1.0, 0.78, 0.4) * emb * 1.5) * ends * v_q.z; L *= 1.0 - smoothstep(0.84, 1.0, abs(u.y)); }
      else if (v_k < 451.5) { // 451 Umbra's breath (as 450): a concentrated blizzard: a hard narrow lance of white-cyan, long straight wind streaks racing along it, three helices of crystal shards spiralling round it (turning: brighter as they face the camera), cold mist rolling off its sides, snow, twinkling glints; v_q.x bend, v_q.y seed, v_q.z strength
        float x = u.x, s = x * 0.5 + 0.5, yc = v_q.x * (1.0 - x * x), w = 0.06 + 0.32 * s, yy = (u.y - yc) / w, ad = abs(yy);
        float core = (1.0 - smoothstep(0.07, 0.15, ad * (1.0 + 0.6 * s))) * (1.0 - smoothstep(0.55, 1.0, s)), sheath = exp(-sq(yy / 0.45));
        float stk = pow(n2(vec2(s * 3.0 - tt * 9.0, yy * 9.0 + sd)), 5.0) * 2.5 * (1.0 - smoothstep(0.6, 1.1, ad)), sh = 0.0;
        for (int i = 0; i < 3; i++) { float fi = float(i), ph = s * 16.0 - tt * 7.0 + fi * 2.094, hy = sin(ph) * 0.62, dpt = cos(ph), cell = s * 30.0 - tt * 11.0 + fi * 0.37, cf = fract(cell) - 0.5, ch = h1(vec2(floor(cell), fi + sd));
          float dm = abs(cf * 2.4) + abs((yy - hy) * 3.2) * (0.5 + 0.4 * abs(dpt)); sh += step(0.35, ch) * (1.0 - smoothstep(0.16, 0.3, dm)) * (0.4 + 0.6 * max(dpt, 0.0)); }
        float mist = rzF3(vec2(s * 2.5 - tt * 1.1, yy * 0.8 + sd)) * exp(-sq(yy / 1.3)) * smoothstep(0.1, 0.6, s);
        vec2 sp = vec2(s * 40.0 - tt * 14.0, yy * 6.0), sf = fract(sp) - 0.5; float snow = step(0.8, h1(floor(sp) + sd * 3.0)) * exp(-dot(sf, sf) * 50.0) * (1.0 - smoothstep(0.8, 1.4, ad));
        float gl = pow(n2(vec2(s * 60.0, yy * 20.0) + floor(tt * 12.0)), 18.0) * 6.0 * sheath, ends = smoothstep(-1.0, -0.9, x) * (1.0 - smoothstep(0.7, 1.0, x));
        L = (vec3(0.95, 1.0, 1.0) * core * 1.1 + ICE * sheath * 0.35 * (1.0 - 0.4 * s) + PALE * stk * 0.45 + mix(PALE, vec3(1.0), 0.5) * sh * 0.9 + DEEP * mist * 0.4 + PALE * snow * 0.9 + vec3(1.0) * gl) * ends * v_q.z; L *= 1.0 - smoothstep(0.84, 1.0, abs(u.y)); }
      else if (v_k < 452.5) { // 452 the Infernal Heaven on the floor (a unit disc, squashed by its quad): molten fractures glowing and flowing between scorched plates, heat welling at its heart, a ring of fiery glyphs turning, its rim burning; drawn out to v_q.x 0..1, v_q.y seed, v_q.z strength, col.r an eruption's pulse
        float rv = 1.0 - smoothstep(v_q.x - 0.08, v_q.x + 0.01, r + (rzF3(u * 3.0 + sd) - 0.5) * 0.12);
        vec2 vo = rzVor(u * 4.5 + vec2(sd, -tt * 0.06), sd); float flow = rzF3(u * 3.5 + vec2(tt * 0.25, -tt * 0.45) + sd);
        float crack = exp(-vo.y / (0.045 + 0.03 * flow)) * (0.55 + 0.9 * flow), plate = smoothstep(0.1, 0.6, vo.y) * 0.1 * flow;
        float well = exp(-r * r * 3.0) * (0.26 + 0.1 * sin(tt * 2.6)) * (0.6 + 0.6 * flow) + col.r * exp(-r * r * 6.0) * 0.6;
        float a2 = an + tt * 0.3 + sd, cc = a2 * 4.4563, cf = fract(cc) - 0.5, ch = h1(vec2(floor(cc), 5.0 + sd)), rb = (r - 0.84) / 0.06;
        float rune = rzRune(vec2(cf * 1.1, rb * 0.42), ch) * step(abs(rb), 1.0) * step(0.2, ch), ring = exp(-sq((r - 0.93) / 0.012)) + exp(-sq((r - 0.76) / 0.007)) * 0.8 + exp(-sq((r - 0.4) / 0.006)) * 0.45;
        float rimF = smoothstep(0.55, 0.9, rzF3(vec2(an * 9.0, r * 6.0 - tt * 2.6) + sd)) * exp(-sq((r - 0.94) / 0.04)), spk = pow(n2(u * 34.0 + floor(tt * 9.0)), 16.0) * 5.0 * crack;
        L = (ramp(clamp(crack * 1.05 + well, 0.0, 1.15)) * 1.35 + ramp(0.62) * plate + vec3(1.0, 0.62, 0.22) * (rune * 1.1 + ring * 0.75) + ramp(0.8) * rimF * 0.9 + EMB * spk) * rv * v_q.z; L *= 1.0 - smoothstep(0.95, 1.0, r); }
      else if (v_k < 453.5) { // 453 the Frozen Heaven on the floor (a unit disc, squashed): frost growing out from its heart in six-fold dendrites, small frost stars seeded round, crystal plates with fine bright seams, a ring of crystalline glyphs turning the other way, ice spikes round its rim, glints; drawn out to v_q.x 0..1, v_q.y seed, v_q.z strength
        float gr = v_q.x, rv = 1.0 - smoothstep(gr - 0.04, gr + 0.005, r), big = rzFlake(u, 1.1, sd * 0.3);
        vec2 gq = u * 3.2 + sd, gi = floor(gq); float gh = h1(gi + 3.0), small = rzFlake((fract(gq) - 0.5) * 2.2, 1.0, gh * 6.0) * step(0.45, gh);
        vec2 vo = rzVor(u * 6.0 + sd * 2.0, sd + 9.0); float seam = exp(-vo.y / 0.012), plate = 0.04 + 0.14 * vo.x * vo.x;
        float a2 = -an + tt * 0.22 + sd, cc = a2 * 3.8197, cf = fract(cc) - 0.5, ch = h1(vec2(floor(cc), 11.0 + sd)), rb = (r - 0.8) / 0.06;
        float rune = rzRune(vec2(cf * 1.1, rb * 0.42), ch) * step(abs(rb), 1.0) * step(0.2, ch), ring = exp(-sq((r - 0.9) / 0.007)) + exp(-sq((r - 0.72) / 0.005)) * 0.8 + exp(-sq((r - 0.4) / 0.004)) * 0.5;
        float sa = an * 5.7296, sf = fract(sa) - 0.5, shh = h1(vec2(floor(sa), 2.0 + sd)), spike = step(0.9, r) * step(r, 0.9 + (0.03 + 0.06 * shh) * (1.0 - abs(sf) * 2.2)) * step(0.3, shh);
        float glint = pow(n2(u * 40.0 + floor(tt * 7.0 + sd)), 20.0) * 7.0, mist = rzF3(u * 2.0 + vec2(tt * 0.1, tt * 0.05) + sd) * 0.08, front = exp(-sq((r - gr) / 0.02)) * step(gr, 0.99);
        L = (PALE * (big * 0.85 + small * 0.6) * (0.7 + 0.3 * sin(tt * 1.5 + r * 8.0)) + ICE * seam * 0.55 + DEEP * plate + (ICE * 0.05 + DEEP * 0.07) * (1.0 - smoothstep(0.85, 0.95, r)) + PALE * (rune + ring * 0.8) + vec3(0.9, 0.98, 1.0) * spike * 0.9 + vec3(1.0) * glint * (0.3 + big) + ICE * mist + vec3(0.8, 0.95, 1.0) * front * 0.8) * rv * v_q.z;
        L *= 1.0 - smoothstep(0.98, 1.0, r); }
      else if (v_k < 454.5) { // 454 a plasma sun (a unit disc; the globe's radius 0.6 of it): a turning sphere of turbulent fusion (3D noise on the globe, so it really rolls), granulation boiling, limb darkening, prominences arching off the limb, a corona; v_q.x its spin, v_q.y seed, v_q.z strength (past 1 swelling hotter)
        float R0 = 0.6, q = r / R0, hk = 1.0 + 0.3 * max(v_q.z - 1.0, 0.0);
        if (q < 1.0) { vec3 nm = vec3(u / R0, sqrt(max(0.0, 1.0 - q * q))); float sp = tt * v_q.x + sd, cs = cos(sp), sn = sin(sp); vec3 P = vec3(nm.x * cs + nm.z * sn, nm.y, -nm.x * sn + nm.z * cs);
          float g1 = fbm3(P * 2.6 + vec3(0.0, tt * 0.35, sd)), g2 = n3(P * 9.0 + vec3(tt * 0.9, 0.0, sd)), cel = rzVor(P.xy * 3.0 + P.z * 1.7 + tt * 0.1, sd).y;
          L = ramp(((0.3 + 0.85 * g1 + 0.28 * g2) * pow(nm.z, 0.45) + 0.06 - 0.16 * exp(-cel / 0.05)) * hk) * 0.95; }
        float o = max(q - 1.0, 0.0), pr = rzF3(vec2(an * 2.6 + sd, o * 3.5 - tt * 0.7)), arc = pow(max(0.0, sin(an * 5.0 + sd * 3.0 + tt * 0.35)), 18.0);
        float prom = step(1.0, q) * (pow(pr, 2.2) * exp(-o / (0.12 + 0.18 * arc)) * 1.6 + arc * exp(-sq((o - 0.08 - 0.06 * pr) / 0.03)) * 0.8);
        L += ramp(0.55 + 0.6 * prom) * prom + step(1.0, q) * (vec3(1.0, 0.45, 0.1) * exp(-o / 0.1) * 0.55 + vec3(1.0, 0.7, 0.3) * exp(-o / 0.35) * 0.18);
        L *= min(v_q.z, 1.0); L *= 1.0 - smoothstep(0.85, 1.0, r); }
      else if (v_k < 455.5) { // 455 a planet of ice (a unit disc; the globe's radius 0.6): a turning sphere of faceted crystal, each facet lit on its own, a fresnel rim, fractures running through it, bands of layered crystal, a deep blue heart, a tilted ring of ice round it, sharp rays; v_q.x spin, v_q.y seed, v_q.z strength (past 1 cracking)
        float R0 = 0.6, q = r / R0, crk = max(v_q.z - 1.0, 0.0); vec3 Lt = normalize(vec3(-0.45, -0.6, 0.65));
        if (q < 1.0) { vec3 nm = vec3(u / R0, sqrt(max(0.0, 1.0 - q * q))); float sp = tt * v_q.x + sd, cs = cos(sp), sn = sin(sp); vec3 P = vec3(nm.x * cs + nm.z * sn, nm.y, -nm.x * sn + nm.z * cs);
          vec3 cI = floor(P * 3.2 + 0.5), fp = fract(P * 3.2 + 0.5) - 0.5, F = normalize(cI + (vec3(h3(cI + sd), h3(cI + sd + 3.1), h3(cI + sd + 7.7)) - 0.5) * 0.9 + 0.001), Fn = vec3(F.x * cs - F.z * sn, F.y, F.x * sn + F.z * cs);
          float df = max(dot(Fn, Lt), 0.0), spc = pow(max(reflect(-Lt, Fn).z, 0.0), 24.0), fr = pow(1.0 - nm.z, 2.5), eg = exp(-(0.5 - max(abs(fp.x), max(abs(fp.y), abs(fp.z)))) / 0.03);
          float frc = exp(-abs(n3(P * 5.0 + sd) - 0.5) / 0.015) * (0.5 + crk * 2.0), band = exp(-sq((fract(P.y * 3.0 + n3(P * 2.0) * 0.6) - 0.5) / 0.06)) * 0.35;
          L = mix(DEEP * 0.3, ICE * 0.75, 0.15 + 0.7 * df) * (0.45 + 0.3 * nm.z) + PALE * fr * 0.75 + vec3(1.0) * spc * 1.1 + PALE * eg * 0.45 + vec3(0.9, 0.98, 1.0) * frc * 0.55 + ICE * band * 0.8; }
        vec2 rq = vec2(u.x * 0.9394 + u.y * 0.3429, -u.x * 0.3429 + u.y * 0.9394); float re = length(vec2(rq.x, rq.y / 0.28));
        float ring = exp(-sq((re - 0.86) / 0.035)) * (0.4 + 0.6 * pow(n2(vec2(atan(rq.y / 0.28, rq.x) * 18.0 - tt * 2.0, sd)), 3.0)) * (q < 1.0 && rq.y < 0.0 ? 0.0 : 1.0);
        float halo = exp(-max(q - 1.0, 0.0) / 0.1) * step(1.0, q) * 0.45, rays = pow(abs(cos(an * 6.0 + tt * 0.2)), 60.0) * exp(-max(q - 1.0, 0.0) / 0.25) * step(1.0, q) * 0.6;
        L += PALE * ring * 0.8 + ICE * halo + PALE * rays; L *= min(v_q.z, 1.0); L *= 1.0 - smoothstep(0.88, 1.0, r); }
      else if (v_k < 456.5) { // 456 a Thermal Shock (a unit disc): a sharp white flash, a thick turbulent ring of fire rolling out slower and a thin ring of crystal racing out faster with blades along it, molten droplets flung on streaks, ice shards spinning out, a pale condensation halo; v_q.x age 0..1, v_q.y seed, v_q.z strength
        float ag = clamp(v_q.x, 0.0, 1.0), fade = 1.0 - ag, flash = exp(-r * r / (0.003 + 0.06 * ag)) * fade * fade * 2.2;
        float Rf = 0.12 + 0.68 * (1.0 - pow(fade, 2.0)), Ri = 0.16 + 0.8 * (1.0 - pow(fade, 3.6)), nf = rzF3(vec2(an * 3.5 + sd, r * 5.0 - tt * 2.5));
        float fr = exp(-sq((r - Rf + (nf - 0.5) * 0.1) / (0.045 + 0.06 * ag))) * fade, ir = exp(-sq((r - Ri) / 0.01)) * fade;
        float ba = an * 2.8648 + sd, bf = fract(ba) - 0.5, bh = h1(vec2(floor(ba), sd)), bl = (0.05 + 0.08 * bh) * fade, blade = step(Ri, r) * step(r, Ri + bl * (1.0 - abs(bf) * 2.4)) * step(0.35, bh);
        float da = an * 2.069 + sd * 1.7, dfr = fract(da) - 0.5, dh = h1(vec2(floor(da), sd + 3.0)), dr = Rf * (0.7 + 0.5 * dh);
        float drop = exp(-sq(dfr / 0.07)) * exp(-sq((r - dr) / 0.05)) * step(0.4, dh) * fade, dstk = exp(-sq(dfr / 0.04)) * step(r, dr) * exp((r - dr) / 0.12) * step(0.4, dh) * fade * 0.5;
        float sa = an * 1.4324 + sd * 2.3, sfr = fract(sa) - 0.5, shh = h1(vec2(floor(sa), sd + 7.0)), srr = Ri * (0.55 + 0.45 * shh), spn = sin(tt * 9.0 + shh * 20.0);
        float sdm = abs(sfr * r * 0.6981) / (0.02 + 0.02 * abs(spn)) + abs(r - srr) / 0.06, shard = (1.0 - smoothstep(0.7, 1.0, sdm)) * step(0.45, shh) * fade, halo = exp(-sq((r - Ri * 1.04) / 0.08)) * 0.18 * fade;
        L = (vec3(1.0) * flash + ramp(0.55 + 0.55 * nf) * fr * 1.3 + vec3(0.6, 0.92, 1.0) * ir * 1.2 + PALE * blade * 0.9 + ramp(0.9) * (drop * 1.2 + dstk) + vec3(0.88, 0.98, 1.0) * shard * 1.1 + vec3(0.9, 0.95, 1.0) * halo) * v_q.z;
        L *= 1.0 - smoothstep(0.94, 1.0, r); }
      else if (v_k < 457.5) { // 457 a Gemini seal (a unit disc): twin rings, a band of runes, spokes, the Gemini sign at its heart; col.r 0 Lux's (gold, flame licking off its rim) / 1 Umbra's (platinum-cyan, crystal spikes round its rim); drawn on as v_q.x goes 0..1 (past 1 brighter), v_q.y its turn, v_q.z strength
        float ice = step(0.5, col.r), a2 = an + v_q.y, dr = clamp(v_q.x, 0.0, 1.0), fa = fract((a2 + 3.14159265) / 6.2831853), rv = 1.0 - smoothstep(dr * 1.06 - 0.04, dr * 1.06, fa), hot = 1.0 + 0.5 * max(v_q.x - 1.0, 0.0), gs = smoothstep(0.3, 0.7, dr);
        float ring = exp(-sq((r - 0.9) / 0.012)) + exp(-sq((r - 0.82) / 0.007)) * 0.75 + exp(-sq((r - 0.5) / 0.007)) * 0.6 + exp(-sq((r - 0.3) / 0.006)) * 0.5;
        float cc = a2 * 3.1831, cf = fract(cc) - 0.5, ch = h1(vec2(floor(cc), 41.0 + ice)), rb = (r - 0.66) / 0.1, rune = rzRune(vec2(cf, rb * 0.42), ch) * step(abs(rb), 1.2) * step(0.2, ch);
        float spA = mod(a2 + 0.2618, 0.5236) - 0.2618, spoke = exp(-sq(r * sin(spA) / 0.006)) * step(0.3, r) * step(r, 0.5), gd = rzGem(u / 0.26) * 0.26, gem = exp(-sq(gd / 0.012)) * gs, gemH = exp(-sq(gd / 0.05)) * 0.35 * gs;
        float flame = (1.0 - ice) * smoothstep(0.45, 0.85, rzF3(vec2(an * 10.0, (r - 0.9) * 8.0 - tt * 3.0) + 3.0)) * smoothstep(0.88, 0.92, r) * (1.0 - smoothstep(0.92, 1.0, r + (rzF3(vec2(an * 6.0, tt)) - 0.5) * 0.06));
        float sa = an * 3.8197, sf = fract(sa) - 0.5, shh = h1(vec2(floor(sa), 9.0)), spk = ice * step(0.91, r) * step(r, 0.91 + (0.03 + 0.05 * shh) * (1.0 - abs(sf) * 2.2));
        vec3 cA = mix(vec3(1.0, 0.7, 0.28), vec3(0.62, 0.9, 1.0), ice), cB = mix(vec3(1.0, 0.45, 0.12), PALE, ice);
        L = (cA * (ring + rune * 0.9 + spoke * 0.6) * 0.9 * rv + mix(vec3(1.0, 0.9, 0.7), vec3(0.9, 1.0, 1.0), ice) * gem * 1.2 + cB * gemH + (ramp(0.85) * flame * 0.9 + PALE * spk * 0.9) * rv + cA * exp(-r * r * 6.0) * 0.12 * gs) * hot * v_q.z;
        L *= 1.0 - smoothstep(0.97, 1.0, r); }
      else if (v_k < 458.5) { // 458 embers rising (a unit disc): sparks of molten light drifting up the screen on swaying paths, flickering, white-hot cooling to red as they rise; v_q.x age 0..1, v_q.y seed, v_q.z density
        float ag = clamp(v_q.x, 0.0, 1.0); vec3 ec = vec3(0.0);
        for (int i = 0; i < 3; i++) { float fi = float(i), s = 6.0 + fi * 4.0; vec2 p = u * s + vec2(sin(u.y * 3.0 + tt * (1.3 + fi) + sd) * 0.6, tt * (1.6 + fi * 0.7) + sd * (fi + 1.0)), gi = floor(p), gf = fract(p) - 0.5, of = (vec2(h1(gi + 3.0), h1(gi + 7.0)) - 0.5) * 0.6;
          float hh = h1(gi + fi * 17.0 + sd), m = step(1.0 - v_q.z * 0.5, hh) * exp(-dot(gf - of, gf - of) * (90.0 + fi * 40.0)) * (0.5 + 0.5 * sin(tt * (9.0 + hh * 12.0) + hh * 40.0)); ec += ramp(1.1 - clamp(-u.y * 0.5 + 0.5 + hh * 0.3, 0.0, 1.0) * 0.65) * m; }
        L = ec * 1.4 * (1.0 - ag * ag) * (1.0 - smoothstep(0.55, 1.0, r)); }
      else if (v_k < 459.5) { // 459 frost in the air (a unit disc): ice motes spiralling slowly round its middle and drifting down, six-pointed glints flashing as they turn, fine snow; v_q.x age 0..1, v_q.y seed, v_q.z density, col.r the swirl (0.5 none)
        float ag = clamp(v_q.x, 0.0, 1.0), sw = (col.r - 0.5) * 4.0; vec3 ec = vec3(0.0);
        for (int i = 0; i < 3; i++) { float fi = float(i), s = 5.0 + fi * 4.0, a3 = an + sw * tt * (0.3 + 0.15 * fi) / (0.3 + r); vec2 p = vec2(cos(a3), sin(a3)) * r * s + vec2(sd * (fi + 2.0), -tt * (0.35 + 0.2 * fi)), gi = floor(p), gf = fract(p) - 0.5, of = (vec2(h1(gi + 5.0), h1(gi + 9.0)) - 0.5) * 0.5;
          float hh = h1(gi + fi * 13.0 + sd); vec2 dd = gf - of; float rr = length(dd), aa = atan(dd.y, dd.x) + tt * (1.0 + hh * 2.0), star = pow(abs(cos(aa * 3.0)), 12.0) * exp(-rr * 22.0) * 1.6 + exp(-rr * rr * 260.0);
          ec += mix(ICE, PALE, hh) * star * step(1.0 - v_q.z * 0.55, hh) * (0.6 + 0.4 * sin(tt * (4.0 + hh * 9.0) + hh * 30.0)); }
        L = ec * 1.2 * (1.0 - ag * ag) * (1.0 - smoothstep(0.55, 1.0, r)); }
      else if (v_k < 460.5) { // 460 a ring of fire racing over the floor (a unit disc, squashed): a turbulent rolling front at v_q.x, flame licking up off it, scorched glowing ground and cracks behind; v_q.y seed, v_q.z strength
        float R0 = v_q.x, h = r - R0, n = rzF3(vec2(an * 7.0 + sd, h * 9.0 - tt * 3.0)), crest = exp(-sq((h + (n - 0.5) * 0.06) / (0.03 + 0.03 * n)));
        float trail = step(h, 0.0) * exp(h / 0.12) * (0.35 + 0.5 * n), cracks = step(h, 0.0) * exp(-rzVor(u * 6.0 + sd, sd).y / 0.04) * exp(h / 0.25) * 0.5;
        L = (ramp(0.5 + 0.7 * crest * (0.6 + 0.6 * n)) * crest * 1.3 + ramp(0.45 + 0.4 * n) * trail * 0.7 + ramp(0.7) * cracks) * v_q.z * (1.0 - smoothstep(0.85, 1.0, R0)); L *= 1.0 - smoothstep(0.96, 1.0, r); }
      else if (v_k < 461.5) { // 461 a ring of frost racing over the floor (a unit disc, squashed): a thin hard front at v_q.x, blades of ice jutting from it, crystal seams freezing behind it, glints; v_q.y seed, v_q.z strength
        float R0 = v_q.x, h = r - R0, crest = exp(-sq(h / 0.012)), ba = an * 4.7746 + sd, bf = fract(ba) - 0.5, bh = h1(vec2(floor(ba), sd)), bl = 0.03 + 0.09 * bh;
        float blade = step(-0.01, h) * step(h, bl * (1.0 - abs(bf) * 2.3)) * step(0.3, bh) * (1.0 - h / bl * 0.6);
        vec2 vo = rzVor(u * 7.0 + sd, sd + 2.0); float seam = step(h, 0.0) * exp(-vo.y / 0.012) * exp(h / 0.16), frost = step(h, 0.0) * exp(h / 0.07) * 0.25, glint = pow(n2(u * 46.0 + floor(tt * 8.0) + sd), 18.0) * 6.0 * step(h, 0.0) * exp(h / 0.2);
        L = (vec3(0.92, 1.0, 1.0) * crest * 1.2 + PALE * blade * 0.95 + ICE * seam * 0.6 + DEEP * frost + vec3(1.0) * glint) * v_q.z * (1.0 - smoothstep(0.85, 1.0, R0)); L *= 1.0 - smoothstep(0.96, 1.0, r); }
      else if (v_k < 462.5) { // 462 the sun's trail (uv.x -1 its old end .. 1 at the sun, uv.y across): a molten ribbon of plasma narrowing and cooling back along it, rolling turbulence, embers shed from it; v_q.y seed, v_q.z strength
        float s = u.x * 0.5 + 0.5, w = 0.12 + 0.55 * s * s, n = rzF3(vec2(u.x * 3.0 - tt * 3.0, u.y / w * 1.2) + sd), d = abs(u.y / w + (n - 0.5) * 0.8), k = (1.0 - smoothstep(0.2, 1.0, d)) * s * (0.4 + 0.7 * n) * (0.4 + 0.6 * s);
        vec2 ep = vec2(u.x * 14.0 - tt * 2.0, u.y * 6.0), ef = fract(ep) - 0.5; float emb = step(0.88, h1(floor(ep) + sd)) * exp(-dot(ef, ef) * 60.0) * (1.0 - smoothstep(0.6, 1.0, s));
        L = (ramp(k * 1.25) + EMB * emb * 0.9) * v_q.z * smoothstep(-1.0, -0.6, u.x) * (1.0 - smoothstep(0.85, 1.0, u.x)); L *= 1.0 - smoothstep(0.85, 1.0, abs(u.y)); }
      else if (v_k < 463.5) { // 463 the ice planet's trail (as 462): a ribbon of freezing mist, crystal fragments hanging in it and glinting, a fine bright spine; v_q.y seed, v_q.z strength
        float s = u.x * 0.5 + 0.5, w = 0.1 + 0.5 * s, mist = rzF3(vec2(u.x * 2.0 - tt * 0.6, u.y / w) + sd) * exp(-sq(u.y / w)) * s, spine = exp(-sq(u.y / (0.02 + 0.04 * s))) * s * s;
        vec2 fp = vec2(u.x * 11.0, u.y / w * 3.0 + sd), ff = fract(fp) - 0.5; float fh = h1(floor(fp) + sd), dm = abs(ff.x) * 2.0 + abs(ff.y) * (1.0 + 0.6 * sin(tt * 5.0 + fh * 20.0)), frag = step(0.72, fh) * (1.0 - smoothstep(0.25, 0.4, dm)) * (0.4 + 0.6 * (1.0 - s)) * step(abs(u.y), w);
        L = (ICE * mist * 0.5 + PALE * spine * 0.6 + PALE * frag * 0.9 + vec3(1.0) * frag * pow(0.5 + 0.5 * sin(tt * 7.0 + fh * 30.0), 8.0)) * v_q.z * smoothstep(-1.0, -0.7, u.x) * (1.0 - smoothstep(0.85, 1.0, u.x)); L *= 1.0 - smoothstep(0.85, 1.0, abs(u.y)); }
      else if (v_k < 464.5) { // 464 a head gathering its breath (a unit disc at the mouth): col.r 0 Lux: a flickering white-hot throat, licks of flame drawn inward, sparks; 1 Umbra: a turning six-fold crystal mandala round a cyan point, frost motes drawn in; v_q.x the charge 0..1, v_q.y seed, v_q.z strength
        float chg = clamp(v_q.x, 0.0, 1.0);
        if (col.r < 0.5) { float n = rzF3(vec2(an * 4.0 + sd, r * 5.0 + tt * 4.0)), core = exp(-r * r / (0.01 + 0.05 * chg)) * (1.2 + 0.3 * sin(tt * 30.0)), lk = smoothstep(0.5, 0.9, n) * exp(-r / (0.15 + 0.25 * chg)) * smoothstep(0.05, 0.2, r);
          L = (ramp(0.75 + 0.45 * core) * core + ramp(0.55 + 0.4 * n) * lk * 0.9 + EMB * pow(0.5 + 0.5 * sin(r * 30.0 + tt * 14.0 + n * 4.0), 6.0) * exp(-r * 3.0) * chg * 0.4) * (0.3 + 0.7 * chg); }
        else { float a3 = an + tt * (0.8 + chg), s = 1.0471976, af = abs(mod(a3 + s * 0.5, s) - s * 0.5), core = exp(-r * r / (0.006 + 0.03 * chg)) * 1.3;
          float arm = exp(-sq(r * sin(af) / 0.01)) * step(r, 0.25 + 0.5 * chg) * smoothstep(0.03, 0.1, r), rg = exp(-sq((r - 0.3 - 0.35 * chg) / 0.01)) * 0.6, br = exp(-sq(abs(r * sin(af) - 0.05) / 0.008)) * step(r * cos(af), 0.45 * chg + 0.1) * step(0.15, r) * 0.6;
          L = (vec3(0.9, 1.0, 1.0) * core + PALE * (arm + br) * 0.9 + ICE * rg + ICE * pow(0.5 + 0.5 * sin(r * 26.0 - tt * 10.0), 10.0) * pow(abs(cos(a3 * 3.0)), 8.0) * exp(-r * 2.5) * 0.5) * (0.3 + 0.7 * chg); }
        L *= v_q.z; L *= 1.0 - smoothstep(0.85, 1.0, r); }
      else { // 465 the white bridge between the cores (uv.x -1 .. 1 along, uv.y across): a white core, a strand of fire and a strand of frost braided round it, pulses racing both ways; v_q.x the braid's turns, v_q.y seed, v_q.z strength
        float x = u.x, env = 1.0 - x * x, ph = x * 3.1416 * max(v_q.x, 0.5) - tt * 6.0, yf = sin(ph) * 0.35 * env, yi = -yf, df = cos(ph);
        float cw = exp(-sq(u.y / (0.06 + 0.03 * sin(x * 9.0 - tt * 11.0)))) * env, sf = exp(-sq((u.y - yf) / 0.07)) * (0.55 + 0.45 * df), si = exp(-sq((u.y - yi) / 0.05)) * (0.55 - 0.45 * df);
        float pu = pow(0.5 + 0.5 * sin(x * 12.0 - tt * 16.0), 10.0) + pow(0.5 + 0.5 * sin(x * 12.0 + tt * 13.0), 10.0);
        L = (vec3(1.0) * cw * (0.8 + 0.6 * pu) + ramp(0.85) * sf + mix(ICE, PALE, 0.5) * si * 1.1 + vec3(1.0) * exp(-sq(u.y / 0.4)) * 0.08 * env) * v_q.z * (1.0 - smoothstep(0.88, 1.0, abs(x))); L *= 1.0 - smoothstep(0.85, 1.0, abs(u.y)); } }
    /*</RZA-FX>*/
    /*<SG-FX kind 336 (v445 AG: 20s-rift-gate-scorpio.js, the Amber Vigil's watch-stones)>*/
    else if (v_k > 335.5 && v_k < 336.5) { // 336 one sector of a watch-stone's gaze on the floor (uv.x -1 at the stone .. 1 at its reach, uv.y across, the quad's half width tan(h) 1.6 + 0.02 reaches): a gaze is laid as N such sectors side by side, each cut where its two rays meet cover (its shadow edge drawn between them), neighbouring sectors' seams blended so they add to exactly one; v_q.x 100 + the sector's index + 5 x its half angle h, v_q.y N + 0.998 x the lit share of its left ray, v_q.z its right ray's; v_c its colour, alpha its strength
      float q0 = v_q.x - 100.0, si = floor(q0 + 0.0001), h = max((q0 - si) / 5.0, 0.0005), nN = floor(v_q.y + 0.0001), dL = clamp((v_q.y - nN) / 0.998, 0.0, 1.0), dR = clamp(v_q.z, 0.0, 1.0), kw = tan(h) * 1.6 + 0.02, tt = u_t;
      vec2 p = vec2((u.x + 1.0) * 0.5, u.y * kw); float rr = length(p), aw = atan(p.y, max(p.x, 0.0001)), ep = min(h * 0.5, 0.012);
      float wgt = clamp(0.5 + (h - abs(aw)) / (2.0 * ep), 0.0, 1.0), dv = mix(dL, dR, clamp((aw + h) / (2.0 * h), 0.0, 1.0)), ph = (si + 0.5 - nN * 0.5) * 2.0 * h + aw, s = ph / max(nN * h, 0.001);
      float lit = smoothstep(dv + 0.012, dv - 0.03, rr) * smoothstep(1.0, 0.94, rr), side = smoothstep(1.0, 0.8, abs(s)), near = smoothstep(0.02, 0.1, rr);
      float fall = 0.3 + 0.5 * pow(1.0 - clamp(rr, 0.0, 1.0), 1.4) + 0.3 * exp(-rr * 9.0), scan = pow(0.5 + 0.5 * sin(rr * 30.0 - tt * 3.4), 8.0) * 0.26 * smoothstep(0.05, 0.25, rr);
      float dust = pow(n2(vec2(rr * 16.0 - tt * 0.6, ph * 40.0 + tt * 0.25)), 6.0) * 1.4, rim = exp(-sq((rr - dv) / 0.018)) * step(dv, 0.985) * 0.55 + exp(-sq((rr - 0.97) / 0.02)) * step(0.985, dv) * 0.4, sl = exp(-sq((abs(s) - 0.985) / 0.025)) * 0.45 * lit;
      L = col * ((fall + scan + dust * 0.45) * side * lit + (rim * side * smoothstep(0.0, 0.05, dv - rr + 0.04) + sl) * near) * wgt; }
    /*</SG-FX>*/
    /*<TM-FX lights 376..378 (v451 TM: 20k9m-thunder-tiamat.js, Tiamat)>*/
    else if (v_k > 375.5 && v_k < 378.5) { float tt = u_t;
      if (v_k < 377.5) { // 376 the ground's branching discharge over one floor tile (uv across it; v_q.xy its centre from the impact, tiles; v_q.z its missing-neighbour mask x 64 + the pattern's front, tiles; v_c.r the pattern's radius / 8, v_c.g its seed): white lines with a blue glow, the front's tips brighter, a soft blue-violet light on the floor; 377 the same tile under an aftershock pulse (v_q.z's remainder the pulse's front): the branches flare in a band at the front, a thin ring of light rides it
        float mk = floor(v_q.z / 64.0 + 0.0001), Rs = v_q.z - mk * 64.0, RR = v_c.r * 8.0, sd = v_c.g * 17.0; vec2 p = v_q.xy + u * 0.5; float e = mdEdge(u, mk, 1.0), d = length(p); vec2 Bq = tmBr(p, RR, sd, tt);
        if (v_k < 376.5) { float fr = smoothstep(Rs + 0.08, Rs - 0.45, d), tip = exp(-sq((d - Rs) / 0.32)) * (1.0 - smoothstep(RR - 0.2, RR + 0.2, Rs));
          L = (vec3(0.92, 0.96, 1.0) * Bq.x * (0.75 + 0.9 * tip) + vec3(0.32, 0.48, 1.0) * Bq.y * (0.5 + 0.5 * tip) + vec3(0.16, 0.13, 0.46) * exp(-d / max(0.5, RR) * 1.7) * 0.5) * fr * e; }
        else { float band = exp(-sq((d - Rs) / 0.55)), ring = exp(-sq((d - Rs) / 0.09)) * (1.0 - smoothstep(RR, RR + 0.3, d)), behind = smoothstep(Rs + 0.2, Rs - 0.8, d) * 0.22;
          L = (vec3(1.0) * Bq.x * (band * 1.5 + behind) + vec3(0.45, 0.55, 1.0) * Bq.y * (band + behind) * 0.8 + vec3(0.62, 0.45, 1.0) * ring * 0.5 + vec3(0.2, 0.24, 0.7) * band * 0.22) * e * (1.0 - smoothstep(RR - 0.2, RR + 0.4, d)); } }
      else { // 378 the impact's discharge (a disc on the screen, uv radius 1 its quad): a white core collapsing, a shell of electricity racing out, filaments streaming to it; v_q.x its age 0..1, v_q.y seed
        float ag = clamp(v_q.x, 0.0, 1.0), sd = v_q.y * 9.0, an = atan(u.y, u.x), R0 = 0.22 + 0.7 * (1.0 - sq(1.0 - ag)), sh = exp(-sq((r - R0) / (0.05 + 0.08 * ag))) * (1.0 - ag);
        float x = an / 6.2831853 * 18.0 + sd, ci = floor(x + 0.5), cm = mod(ci, 18.0), wg = n2(vec2(r * 6.0, cm * 3.1 + sd)) - 0.5, fil = exp(-sq((x - ci - wg * 0.5) * 0.349 * r / 0.012)) * step(0.3, h1(vec2(cm, sd))) * smoothstep(R0 + 0.05, R0 - 0.12, r) * (1.0 - ag * 0.8);
        float core = exp(-r * r / max(0.004, sq(0.3 * (1.0 - ag))));
        L = (vec3(1.0) * (core * 1.1 + fil * 0.9) + vec3(0.5, 0.68, 1.0) * sh * 0.9 + vec3(0.55, 0.35, 1.0) * sh * 0.45 + vec3(0.3, 0.42, 1.0) * exp(-r * r * 3.0) * 0.3) * (1.0 - ag * 0.6) * (1.0 - smoothstep(0.86, 1.0, r)); } }
    /*</TM-FX>*/
    /*<SF-FX kinds 352..355 (v450 SF: 20k6k-fire-snakeflame.js, Snake Flame); 353, 355 reworked, 356, 358 added (v452 SF2)>*/
    else if (v_k > 351.5 && v_k < 358.5) { float tt = u_t, an = atan(u.y, u.x);   /* (v452 SF2: 352..358; 357 kept free) */
      if (v_k < 352.5) { // 352 the ring of embers on the floor (a unit disc squashed by its quad): a band of turbulent fire turning, embers riding round it in two counter-turning rings, a molten pit opening inside it; v_q.x how open (0..1, past 1 the surge), v_q.y its turn (radians), v_q.z its heat
        float op = clamp(v_q.x, 0.0, 1.6), Rr = 0.7 * min(1.0, op) + 0.06, sp = v_q.y, hz = clamp(v_q.z, 0.0, 2.0), band = exp(-sq((r - Rr) / (0.06 + 0.05 * min(1.0, op))));
        float fb = fbm(vec2(cos(an + sp), sin(an + sp)) * 2.2 + vec2(r * 5.0 - tt * 1.4, tt * 0.3)), em = 0.0;
        for (int i = 0; i < 2; i++) { float fi = float(i), a2 = (an + (fi > 0.5 ? -sp * 1.4 : sp)) / 6.2831853 * (fi > 0.5 ? 30.0 : 44.0); a2 = mod(a2, fi > 0.5 ? 30.0 : 44.0);
          float ci = floor(a2), fa = fract(a2) - 0.5, rj = Rr * (fi > 0.5 ? 0.82 : 1.0) + (h1(vec2(ci, 3.1 + fi)) - 0.5) * 0.12, sz = 0.014 + 0.016 * h1(vec2(ci, 7.7 + fi));
          em += exp(-(sq(fa * 6.2831853 / (fi > 0.5 ? 30.0 : 44.0) * r) + sq(r - rj)) / sq(sz)) * (0.55 + 0.45 * sin(tt * 9.0 + ci * 2.3)) * step(0.25, h1(vec2(ci, 1.3 + fi))); }
        float pit = exp(-r * r / max(0.02, sq(Rr) * 0.45)) * min(1.0, op), arm = pow(0.5 + 0.5 * cos(3.0 * an + 7.0 * log(r + 0.06) - tt * 5.0), 4.0) * smoothstep(Rr * 0.95, Rr * 0.3, r) * min(1.0, op);
        float temp = band * (0.55 + 0.6 * fb) * (0.7 + 0.35 * hz) + pit * (0.55 + 0.4 * hz) + arm * 0.35 * hz;
        L = ramp(temp) * (band * (0.5 + 0.7 * fb) + pit * 0.75 + arm * 0.5) + vec3(1.0, 0.82, 0.45) * em * 1.3 * min(1.0, op * 2.0);
        L *= 1.0 - smoothstep(0.9, 1.0, r); }
      else if (v_k < 353.5) { // (v452 SF2) 353 the fire the serpent leaves on the floor, one cell of it (the quad 0.8 tiles each way about the cell, uv in tiles / 0.8): cells 0.8 tiles apart sum to one (a tent each way), so the field is one seamless sheet that ends where the cells do (walls, gaps); tongues of flame streaming along its path, breaking into glowing patches, veins and embers as it cools; v_q.xy the cell's offset from the cast's origin (tiles), v_q.z the path's direction there (radians); v_c.r its strength / 2 (1 burning, to 1.5 the flare as it catches, down to 0 as it fades)
        vec2 p = vec2(v_q.x, v_q.y) + u * 0.8, dq = abs(u); float wgt = max(0.0, 1.0 - dq.x) * max(0.0, 1.0 - dq.y), st = v_c.r * 2.0, s1 = min(st, 1.0), cool = 1.0 - s1;
        vec2 dr = vec2(cos(v_q.z), sin(v_q.z)), q = vec2(dot(p, dr), dot(p, vec2(-dr.y, dr.x)));   // (along its path, across it)
        vec2 fq = vec2(q.x * 0.8 - tt * 2.4, q.y * 1.7) + 3.3; float f1 = 0.55 * n2(fq) + 0.28 * n2(fq * 2.03 + vec2(1.7, 9.2)) + 0.14 * n2(fq * 4.12 + vec2(5.2, 2.9)), f2 = n2(vec2(q.x * 2.6 - tt * 4.1, q.y * 3.1 + tt * 0.5) + 7.1), vein = pow(1.0 - abs(f1 * 2.0 - 1.0), 5.0);
        float cov = smoothstep(0.18 + 0.55 * cool, 0.46 + 0.55 * cool, 0.62 * f1 + 0.38 * f2 + 0.12), tw = step(0.965, h1(floor(p * 4.0) + floor(tt * 4.0) * 0.37)) * cool * s1 * 4.0;
        float temp = (0.24 + 0.3 * f1 + 0.4 * vein) * (0.6 + 0.45 * s1) + 0.25 * max(st - 1.0, 0.0);   /* (mostly crimson and orange: its hot tongues and veins yellow; never a white wash) */
        L = (ramp(temp) * cov * (0.18 + 0.5 * f2 + 0.35 * vein) * (0.3 + 0.7 * s1) + vec3(1.0, 0.45, 0.12) * vein * cool * s1 * 0.35 + vec3(1.0, 0.8, 0.45) * tw * 0.35) * wgt; }
      else if (v_k < 354.5) { // 354 the engulfing fireball (a unit disc; its body 0.78 of it): a sphere of boiling fire, domain-warped, the serpent's coils as two spiral bands wound round it and unwinding as it grows, a white-hot heart, a ragged limb of flames; at the third tier a ring of prominences round it; v_q.x its age 0..1 (it grows and cools), v_q.y seed, v_q.z the tier 0..2
        float ag = clamp(v_q.x, 0.0, 1.0), sd = v_q.y * 13.0, tr = clamp(v_q.z, 0.0, 2.0), rn = r / 0.78, limb = sqrt(max(0.0, 1.0 - rn * rn)); vec2 sp = u / 0.78;
        vec2 w = sp * 2.2 + vec2(fbm(sp * 1.7 + sd + tt * 0.4), fbm(sp * 1.9 - sd - tt * 0.5)) * 1.3; float f = fbm(w + vec2(0.0, -tt * 0.8)), f2 = fbm(w * 2.3 + 7.0);
        float band = pow(0.5 + 0.5 * cos(2.0 * an + 3.2 * log(r + 0.08) * (1.0 - ag) - tt * 2.6), 3.0) * smoothstep(1.0, 0.25, rn), body = smoothstep(1.08 + 0.14 * f, 0.88, rn);
        float tongue = (1.0 - smoothstep(0.0, 0.3 + 0.28 * f2, rn - 0.97)) * smoothstep(0.42, 0.78, fbm(vec2(cos(an), sin(an)) * 3.0 + vec2(-tt * 1.3, rn * 2.0) + sd)) * step(0.95, rn);
        float temp = (0.34 + 0.36 * limb + 0.32 * f - 0.2 * rn) * (1.0 - 0.7 * ag) + band * 0.34 * (1.0 - ag) * (0.6 + 0.2 * tr), heart = exp(-rn * rn * 7.0) * (1.0 - ag) * (1.0 - ag);
        L = ramp(temp) * max(body * (0.75 + 0.45 * f), tongue * 0.85) + vec3(1.0, 0.9, 0.7) * heart * 0.55;
        if (tr > 1.5) { float pr = exp(-sq((rn - 1.18 - 0.05 * sin(an * 5.0 + tt * 2.0)) / 0.05)) * (0.4 + 0.6 * fbm(vec2(cos(an), sin(an)) * 4.0 + tt * 0.9)), ray = pow(0.5 + 0.5 * cos(an * 9.0 + tt * 0.7), 6.0) * smoothstep(1.0, 1.15, rn) * (1.0 - smoothstep(1.15, 1.27, rn));
          L += ramp(0.75 + 0.3 * pr) * (pr * 0.8 + ray * 0.35) * (1.0 - ag * 0.7); }
        L *= 1.0 - smoothstep(0.9, 1.0, r); }
      else if (v_k < 355.5) { // (v452 SF2) 355 the blast across the floor, one cell of it (as 353: cells 0.8 tiles apart summing to one, so it ends exactly where its footprint does, at the radius and the walls): a shock front racing out to the radius, cracks radiating from the impact, the ground behind it torn and burning, cooling to glowing cracks; v_q.xy the cell's offset from the impact (tiles), v_q.z the radius (tiles); v_c.r the front (x 1.1 of the radius), v_c.g its heat (x 1.5)
        vec2 p = vec2(v_q.x, v_q.y) + u * 0.8, dq = abs(u); float wgt = max(0.0, 1.0 - dq.x) * max(0.0, 1.0 - dq.y), RX = max(v_q.z, 0.5), rr = length(p) / RX, fr = v_c.r * 1.1, ht = v_c.g * 1.5; vec2 ca = p / max(length(p), 0.001);
        vec2 nq = ca * 3.0 + vec2(rr * 4.0, 0.0) + 1.7; float nz = 0.6 * n2(nq) + 0.35 * n2(nq * 2.03 + vec2(1.7, 9.2)), front   /* (cheap noise: it lies on four cells at once) */ = exp(-sq((rr - fr * (0.95 + 0.06 * nz)) / (0.035 + 0.05 * fr))) * (1.0 - smoothstep(1.0, 1.08, fr)), behind = smoothstep(fr + 0.02, fr - 0.25, rr);
        float crk = pow(1.0 - abs(fbm(ca * 2.6 + vec2(rr * 1.3, 0.0) + 5.3) * 2.0 - 1.0), 12.0) * smoothstep(0.05, 0.25, rr), web = pow(1.0 - abs(n2(p * 1.6 + 9.1) * 2.0 - 1.0), 9.0);
        float temp = front * (0.62 + 0.25 * min(ht, 1.0)) + behind * ht * (0.06 + 0.12 * n2(p * 1.7 - tt * 0.3) + 0.55 * crk + 0.25 * web), core = exp(-rr * rr * 18.0) * min(1.0, ht);   /* (the torn ground dark between its glowing cracks) */
        L = (ramp(temp) * (front * (0.7 + 0.35 * nz) + behind * (0.05 + 0.8 * crk + 0.3 * web) * min(1.0, ht)) + ramp(0.75) * core * 0.4) * wgt; }
      else if (v_k < 356.5) { // (v452 SF2) 356 the fire rising off the serpent's skin, one stretch of it (a quad along the body: uv.x -1 .. 1 from the point before to the point after, tents summing to one along the body; uv.y across, the silhouette at the fraction rb): a heat glow hugging the silhouette, brightest at its edge, a thin hot veil over the plates (they stay readable), tongues of flame licking off its back and flanks, taller on the side facing up, flickering; v_q.x 50 + 50 x the up-ness of +uv.y (whole) + 0.99 rb, v_q.y the place along the body (tiles), v_q.z its heat x 20 (whole) + the stretch's half length (tiles, < 1)
        float rb = fract(v_q.x) / 0.99, upk = (floor(v_q.x) - 50.0) / 50.0, ht = floor(v_q.z) / 20.0, sA = v_q.y + u.x * fract(v_q.z), ay = abs(u.y), d = ay - rb, wgt = 1.0 - abs(u.x);
        float side = u.y >= 0.0 ? upk : -upk, reach = max(0.05, 1.0 - rb) * mix(0.38, 1.0, clamp(0.5 + 0.7 * side, 0.0, 1.0)), h = d / reach;
        vec2 fp = vec2(sA * 1.6 + side * 3.0, d * 3.2 - tt * 3.4) + 5.1; float f = 0.55 * n2(fp) + 0.28 * n2(fp * 2.03 + vec2(1.7, 9.2)) + 0.14 * n2(fp * 4.12 + vec2(5.2, 2.9)), f2   /* (three octaves: it covers much of the screen) */ = n2(vec2(sA * 4.3 + 3.0, d * 8.0 - tt * 6.1));
        float tongue = smoothstep(-0.05, 0.02, d) * (1.0 - smoothstep(0.0, 1.0, h + (0.52 - f) * 1.1)) * (0.55 + 0.6 * f2);
        float rim = exp(-sq(d / (0.035 + 0.03 * rb))) * smoothstep(-0.12, 0.0, d), veil = (1.0 - smoothstep(-0.02, 0.01, d)) * 0.16 * pow(ay / max(rb, 0.01), 6.0) * (0.6 + 0.6 * f2);   /* (inside the silhouette only a thin hot edge: the plates stay dark and readable) */
        float temp = clamp(0.56 - 0.5 * max(h, 0.0) + 0.3 * (f2 - 0.5) + 0.08 * ht, 0.0, 1.0), fk = 0.82 + 0.18 * sin(tt * 21.0 + sA * 2.7);   /* (orange tongues, yellow only at their roots and when it is white-hot) */
        L = ramp(temp) * (tongue * 1.05 + rim * 0.45 + veil * 0.35) * (0.45 + 0.15 * ht) * wgt * fk * (1.0 - smoothstep(0.86, 1.0, ay)); }
      else { // (v452 SF2) 358 the mushroom of fire rising from the impact (a quad standing on the floor, 1 wide to 1.5 high: uv.x across, uv.y -1 its top .. 1 its foot): a turbulent stem rushing up out of a flaring foot, a rolling cap of fire boiling outward at its top (rising and spreading with age), cooling from white-hot through orange to crimson as it breaks into wisps; at the third tier a collar of flame round the stem; v_q.x its age 0..1, v_q.y seed, v_q.z the tier 0..2
        float ag = clamp(v_q.x, 0.0, 1.0), sd = v_q.y * 9.0, tr = v_q.z; vec2 P = vec2(u.x, (1.0 - u.y) * 1.5);   // (isotropic: x -1..1, y 0 the foot .. 3 the top)
        float ea = 1.0 - sq(1.0 - ag), cyc = mix(0.55, 2.25, ea), crx = mix(0.3, 0.7, ea), cry = mix(0.24, 0.46, ea);
        vec2 w = P + 0.26 * vec2(fbm(P * 1.6 + vec2(sd, -tt * 1.1)) - 0.5, fbm(P * 1.6 + vec2(4.0 - sd, -tt * 1.4)) - 0.5);
        vec2 cq = (w - vec2(0.0, cyc)) / vec2(crx, cry); float dc = length(cq), f = fbm(w * 2.4 + vec2(0.0, -tt * 1.6) + sd), f2 = n2(w * 6.0 + vec2(sd, -tt * 3.0));
        float roll = 0.65 + 0.35 * sin(atan(cq.y, abs(cq.x) + 0.001) * 2.0 - tt * 5.0 + dc * 3.0), cap = smoothstep(1.05 + 0.25 * f, 0.6, dc) * roll;
        float sw = mix(0.2, 0.13, smoothstep(0.0, cyc, w.y)) + 0.35 * exp(-w.y * 4.0), stem = smoothstep(sw * 1.25, sw * 0.4, abs(w.x + 0.06 * sin(w.y * 4.0 + tt * 3.0))) * (1.0 - smoothstep(cyc - 0.1, cyc + 0.2, w.y)) * (0.55 + 0.6 * fbm(vec2(w.x * 3.0, w.y * 1.8 - tt * 3.6) + sd));
        float foot = exp(-w.y * 5.0) * smoothstep(1.0, 0.3, abs(w.x)) * (0.5 + 0.5 * f2) * (1.0 - ag);
        float col2 = tr > 1.5 ? exp(-sq((length(vec2(w.x / 0.62, (w.y - cyc * 0.55) / 0.12)) - 1.0) / 0.22)) * (0.25 + 0.35 * f) * (1.0 - ag) : 0.0;
        float dns = max(max(cap, stem * (1.0 - 0.4 * ag)), max(foot, col2)) * smoothstep(ag * 0.75 - 0.05, ag * 0.75 + 0.3, f + 0.12);
        float temp = (0.36 + 0.4 * f + 0.18 * (1.0 - min(dc, 1.0))) * (1.05 - 0.75 * ag) + 0.25 * exp(-dc * dc * 3.0) * (1.0 - ag) * (1.0 - ag);   /* (white-hot only in its first moments) */
        L = ramp(temp) * dns * (0.45 + 0.45 * f2) * (1.0 - smoothstep(0.82, 1.0, abs(u.x))) * (1.0 - smoothstep(0.88, 1.0, -u.y)) * smoothstep(0.0, 0.18, P.y); } }
    /*</SF-FX>*/
    /*<MD-FX lights 361, 363, 364, 366, 367 (v450 MD: 20k7r-water-mobydick.js, Moby Dick)>*/
    else if (v_k > 360.5 && v_k < 367.5) { float tt = u_t;
      if (v_k < 361.5) { // 361 the ocean's light over a tile (the same quad and packing as 360): the stars mirrored in it, twinkling and smeared by shallow ripples, thin moving ripple highlights, a faint sky sheen, foam along the spreading front
        float sz = 1.0 + v_c.r, mk = floor(v_q.z / 64.0 + 0.0001), Rs = v_q.z - mk * 64.0; vec2 p = v_q.xy + u * 0.5 * sz; float e = mdEdge(u, mk, sz), dn = length(p) + 0.5 * (n2(p * 1.3 + 4.0) - 0.5), fr = smoothstep(Rs + 0.15, Rs - 1.0, dn);
        vec2 rp = p + 0.05 * vec2(sin(p.y * 3.1 + tt * 1.3), sin(p.x * 2.7 - tt * 1.1)), g = rp * 2.1, gi = floor(g), gf = fract(g) - 0.5, so = (vec2(h1(gi + 3.1), h1(gi + 7.7)) - 0.5) * 0.6; float hh = h1(gi + 11.0);
        float stv = step(0.7, hh) * (exp(-dot(gf - so, gf - so) * (90.0 + 160.0 * h1(gi + 1.7))) + 0.12 * exp(-dot(gf - so, gf - so) * 12.0)) * (0.55 + 0.45 * sin(tt * (1.2 + 2.0 * hh) + hh * 40.0));
        float rip = n2(p * 2.2 + vec2(tt * 0.32, 0.0)) * 0.5 + n2(p * 3.0 - vec2(0.0, tt * 0.26)) * 0.5, rl = exp(-sq((rip - 0.5) / 0.05)) * 0.2 * (0.35 + 0.65 * n2(p * 0.7 + vec2(-tt * 0.2, tt * 0.15)));   /* (v455 MD2: softer, broken into moving patches) */
        float front = exp(-sq((dn - Rs + 0.3) / 0.2)) * step(0.3, Rs) * (1.0 - smoothstep(13.0, 15.0, Rs));
        /* v455 MD2: the shiny aqua surface, Shiny Aqua Illusion's layers (20k7d) over the starry water: its aqua caustic light (the web of G.pool, strongest in the middle), its
           two sheens of wavy turquoise / aqua / white streaks turning slowly opposite ways, its slow concentric currents spreading out, turquoise light on the moving ripples,
           a luminous shimmering edge along the walls; the stars kept to a restrained field (v_c.g the water's reach / 16) */
        float MDr = max(v_c.g * 16.0, 2.0), rr = length(p) / MDr, cs = caus(p * 0.8 + vec2(-250.0, 40.0), tt * 0.45), fall = exp(-rr * rr * 1.4) * (1.0 - smoothstep(0.85, 1.1, rr));
        float c1 = cos(tt * 0.07), s1 = sin(tt * 0.07), c2 = cos(1.3 - tt * 0.05), s2 = sin(1.3 - tt * 0.05), shm = 1.0 - smoothstep(0.5, 1.05, rr);
        vec3 sh = mdSheen(vec2(c1 * p.x - s1 * p.y, s1 * p.x + c1 * p.y), 0.0) * 0.42 + mdSheen(vec2(c2 * p.x - s2 * p.y, s2 * p.x + c2 * p.y) * 1.18, 7.3) * 0.3;
        vec3 Ls = (vec3(0.25, 0.82, 0.88) * sh.x * 0.16 + vec3(0.37, 0.91, 1.0) * sh.y * 0.32 + vec3(0.91, 0.98, 1.0) * sh.z * 0.5) * shm;
        float cur = 0.0; for (int k = 0; k < 4; k++) { float uk = fract(tt * 0.09 + float(k) * 0.25), rk = MDr * (0.12 + 0.86 * uk), ka = sin(uk * 3.14159) * (1.0 - uk * 0.6), dd = length(p) - rk; cur += ka * (exp(-sq(dd / 0.06)) * 0.16 + exp(-sq(dd / 0.22)) * 0.07); }
        float eL = mdEdgeF(u, mk, sz, 0.95), lum = (1.0 - eL) * smoothstep(0.0, 0.25, e) * (0.55 + 0.45 * sin(tt * 1.6 + p.x * 2.1 + p.y * 1.3));
        L = (vec3(0.6, 0.82, 1.0) * stv * 0.85 + vec3(0.25, 0.85, 0.9) * rl * 0.55 + vec3(0.06, 0.12, 0.3) * (0.06 + 0.05 * n2(p * 0.4 - tt * 0.03)) + (mix(vec3(0.44, 0.66, 1.0), vec3(1.0), 0.4) * min(cs, 1.0) * 0.1 + vec3(0.44, 0.66, 1.0) * 0.03) * fall + Ls * 1.1 + mix(vec3(0.37, 0.91, 1.0), vec3(0.25, 0.82, 0.88), 0.5) * cur + vec3(0.37, 0.91, 1.0) * lum * 0.14) * e * fr + vec3(0.55, 0.88, 1.0) * front * 0.6 * e; }
      else if (v_k < 363.5) { // 363 the whale's glow under the water (the same quad as 362): its outline lit faintly from inside, a few stars in it; v_q.x 0..1 how near the surface
        float wlo = v_q.z < 0.0005 ? 0.0 : floor(v_q.z + 0.0001) / 999.0, whi = v_q.z < 0.0005 ? 1.0 : fract(v_q.z + 0.0001), cutE = (wlo > 0.003 ? smoothstep(1.0, 0.72, u.x) : 1.0) * (whi < 0.99 ? smoothstep(-1.0, -0.72, u.x) : 1.0);   // (v455 MD2: the window, as 362)
        float a0 = mix(wlo, whi, (1.0 - u.x) * 0.5), sw = sin(a0 * 5.0 - v_q.y) * 0.05 * a0, y = abs(u.y - sw), w = a0 < 0.02 ? 0.0 : 0.34 * smoothstep(0.0, 0.07, a0 - 0.02) * (1.0 - 0.18 * smoothstep(0.3, 0.45, a0)) * (1.0 - smoothstep(0.45, 0.8, a0) * 0.82) + 0.02;
        float rim = exp(-sq((y - w) / (0.03 + 0.05 * (1.0 - v_q.x)))) * step(a0, 0.82) * smoothstep(0.0, 0.05, a0), ins = smoothstep(0.02, -0.04, y - w) * step(a0, 0.82);
        vec2 g = vec2(a0 * 14.0, u.y * 4.0 + 3.0), gi = floor(g), gf = fract(g) - 0.5; float sp = step(0.75, h1(gi)) * exp(-dot(gf, gf) * 60.0);
        float fill = smoothstep(0.06, -0.12, y - w) * step(a0, 0.82) + smoothstep(0.08, -0.1, max(y - 0.5 * clamp((a0 - 0.76) / 0.17, 0.0, 1.0), a0 - 0.97 + 0.5 * y * y)) * step(0.76, a0) * 0.8;
        L = col * (rim * 0.3 + fill * (0.3 + 0.12 * n2(vec2(a0 * 9.0 - tt * 0.8, u.y * 3.0))) + ins * sp * 0.9) * (1.0 - smoothstep(0.85, 1.0, abs(u.x))) * cutE;
        if (v_q.z > 0.0005) L = col * (rim * 0.75 + fill * (0.42 + 0.2 * n2(vec2(a0 * 9.0 - tt * 0.8, u.y * 3.0))) + ins * sp * 1.1) * (1.0 - smoothstep(0.85, 1.0, abs(u.x))) * cutE; }   /* (v455 MD2: the windowed silhouette glows brighter: a luminous spirit under the dark water, over the surface's light) */
      else if (v_k < 364.5) { // 364 a tidal ring's band over a tile (the same packing as 360, v_q.z's remainder the ring's radius): its white front breaking along the ring, a turquoise glow trailing inside it, glitter
        float mk = floor(v_q.z / 64.0 + 0.0001), R0 = v_q.z - mk * 64.0; vec2 p = v_q.xy + u * 0.5; float e = mdEdge(u, mk, 1.0), d = length(p), an = atan(p.y, p.x), x = d - R0 + 0.12 * (n2(vec2(an * R0 * 1.4, tt * 0.9)) - 0.5);
        float foam = exp(-sq((x + 0.04) / 0.075)) * (0.55 + 0.6 * n2(vec2(an * R0 * 3.0 + tt * 0.5, d * 6.0))), trail = exp(min(x, 0.0) / 0.55) * step(x, 0.0) * 0.32, ahead = exp(-max(x, 0.0) / 0.12) * step(0.0, x) * 0.25;
        vec2 g = p * 5.0, gi = floor(g), gf = fract(g) - 0.5; float gl = step(0.86, h1(gi + 5.0)) * exp(-dot(gf, gf) * 70.0) * smoothstep(-0.7, -0.05, x) * (1.0 - smoothstep(0.0, 0.1, x)) * (0.5 + 0.5 * sin(tt * 9.0 + h1(gi) * 30.0));
        L = (vec3(0.88, 0.97, 1.0) * foam + vec3(0.15, 0.7, 0.95) * (trail + ahead) + vec3(1.0) * gl) * e; }
      else if (v_k < 366.5) { // 366 a crest's light (the same quad and packing as 365): the foam on its lip, breaking, glitter thrown off it, a rim of light along the face
        float L0 = v_q.x + (u.x + 1.0) * 0.5 * v_q.z, fl = floor(v_q.y + 0.001), y = (1.0 - u.y) * 0.5, hc = 0.62 + 0.18 * n2(vec2(L0 * 1.3, tt * 0.6)) + 0.08 * sin(L0 * 2.3 + tt * 2.0);
        float ends = (mdB(fl, 1.0) > 0.5 ? smoothstep(-1.0, -0.2, u.x) : 1.0) * (mdB(fl, 2.0) > 0.5 ? smoothstep(1.0, 0.2, u.x) : 1.0);
        float foam = exp(-sq((y - hc) / 0.07)) * (0.5 + 0.7 * n2(vec2(L0 * 7.0 - tt * 1.5, y * 9.0))), face = exp(-sq((y - hc * 0.55) / 0.22)) * 0.12;
        vec2 g = vec2(L0 * 6.0, y * 7.0 - tt * 2.0), gi = floor(g), gf = fract(g) - 0.5; float gl = step(0.88, h1(gi + 2.0)) * exp(-dot(gf, gf) * 60.0) * step(hc - 0.05, y) * (1.0 - smoothstep(hc + 0.15, 1.0, y));
        L = (vec3(0.92, 0.98, 1.0) * foam + vec3(0.2, 0.7, 0.95) * face + vec3(1.0) * gl * 0.9) * ends * (1.0 - smoothstep(0.92, 1.0, y)); }
      else { // 367 the water parting where it breaches, or round its slam (a disc on the floor, uv radius 1 the quad's): a ring of white water at v_q.x of the radius (0..1) with streaks bursting out from it, a swelling glow inside (v_q.z 0 the bulge before the breach .. 1 the parting); v_q.y seed
        float an = atan(u.y, u.x), R0 = max(v_q.x, 0.02), x = r - R0, st = n2(vec2(an * 9.0 + v_q.y, r * 3.0 - tt * 1.5)), ring = exp(-sq(x / (0.05 + 0.05 * st))) * (0.6 + 0.6 * st);
        float swell = exp(-sq(r / max(R0, 0.15)) * 1.6) * (1.0 - v_q.z * 0.6) * 0.5, streak = pow(n2(vec2(an * 16.0 + v_q.y * 3.0, 1.0)), 4.0) * smoothstep(0.0, 0.1, x) * exp(-x / 0.18) * v_q.z * 1.4;
        L = (vec3(0.85, 0.97, 1.0) * ring + vec3(0.25, 0.65, 0.95) * swell + vec3(0.7, 0.92, 1.0) * streak) * (1.0 - smoothstep(0.85, 1.0, r)); } }
    /*</MD-FX>*/
    /*<MD2-FX lights 394, 395 (v455 MD2: 20k7r-water-mobydick.js, Moby Dick reworked; 392, 393, 396..399 reserved)>*/
    else if (v_k > 393.5 && v_k < 395.5) { float tt = u_t;
      if (v_k < 394.5) { // 394 a wake on the water (uv.x along: 1 its source, the whale's head, .. -1 far behind; uv.y across): a V of foam lines spreading behind it, transverse crests between them, churn in its middle; v_q.x strength, v_q.y phase
        float b = (1.0 - u.x) * 0.5, ay = abs(u.y), arm = b * 1.15, nz = n2(vec2(b * 14.0 - tt * 2.0 + v_q.y, u.y * 3.0));
        float arms = exp(-sq((ay - arm) / (0.05 + 0.12 * b))) * (0.6 + 0.6 * nz), trans = smoothstep(0.55, 1.0, sin(b * 34.0 - tt * 7.0) * 0.5 + 0.5) * step(ay, arm) * (1.0 - ay / max(arm, 0.01)) * 0.35;
        float churn = exp(-sq(u.y / (0.06 + 0.1 * b))) * exp(-b * 3.0) * (0.5 + 0.5 * n2(vec2(b * 20.0 - tt * 4.0, u.y * 8.0)));
        float fade = smoothstep(0.0, 0.06, b) * (1.0 - smoothstep(0.5, 1.0, b)) * (1.0 - smoothstep(0.85, 1.0, ay));
        L = (vec3(0.62, 0.95, 1.0) * arms * 0.6 + vec3(0.3, 0.85, 0.95) * trans * 0.5 + vec3(0.9, 1.0, 1.0) * churn * 0.5) * fade * v_q.x; }
      else { // 395 a fan of spray rising off the water (a quad standing on it: uv.x across, uv.y -1 its top .. 1 the water): a translucent aqua sheet widening upward, streaks radiating from its foot, a bright lip breaking into droplets; v_q.x its age (0..1: it rises, thins, falls), v_q.y seed, v_q.z its opening (0 a narrow column .. 1 a broad fan)
        float h = (1.0 - u.y) * 0.5, ag = v_q.x, op = mix(0.22, 1.0, clamp(v_q.z, 0.0, 1.0)), hw = op * (0.35 + 0.65 * h) * (0.75 + 0.25 * ag), ax = abs(u.x) / max(hw, 0.05);
        float an = u.x / max(h + 0.25, 0.1), stk = pow(n2(vec2(an * 9.0 + v_q.y, h * 1.5 - tt * 0.5)), 2.0), Ht = (0.55 + 0.4 * n2(vec2(u.x * 4.0 + v_q.y, 3.0))) * (1.0 - 0.45 * ag * ag);
        float sheet = (1.0 - smoothstep(0.75, 1.0, ax)) * (1.0 - smoothstep(Ht - 0.12, Ht, h)) * smoothstep(0.0, 0.06, h), thin = 0.35 + 0.65 * (1.0 - ag);
        vec2 g = vec2(u.x * 9.0, h * 12.0 - ag * 3.0) + v_q.y, gi = floor(g), gf = fract(g) - 0.5 - (vec2(h1(gi + 1.3), h1(gi + 2.9)) - 0.5) * 0.6;
        float dr = step(0.7, h1(gi + 4.1)) * exp(-dot(gf, gf) * 40.0) * smoothstep(Ht - 0.25, Ht, h) * (1.0 - smoothstep(Ht + 0.3, Ht + 0.45, h)) * (1.0 - smoothstep(0.9, 1.15, ax)), lip = exp(-sq((h - Ht) / 0.04)) * (1.0 - smoothstep(0.7, 1.0, ax));
        L = (vec3(0.2, 0.72, 0.95) * sheet * (0.25 + 0.5 * stk) + vec3(0.85, 0.98, 1.0) * sheet * pow(stk, 3.0) * 0.6 + vec3(0.6, 0.95, 1.0) * lip * 0.45) * thin + vec3(1.0) * dr * 0.9; } }
    /*</MD2-FX>*/
    /*<GE-FX lights 369, 370, 372, 373, 375, 384, 385, 388..391 (v451 GE, v455 GE2, v456 GE3: 20k5ye-wind-goldeneagle.js, the Golden Eagle)>*/
    else if ((v_k > 368.5 && v_k < 375.5) || (v_k > 383.5 && v_k < 385.5) /* v455 GE2 */ || (v_k > 387.5 && v_k < 391.5) /* v456 GE3 */) { float tt = u_t; vec3 JD = vec3(0.14, 0.86, 0.6), MN = vec3(0.62, 1.0, 0.86), CG = vec3(1.0, 0.8, 0.42);
      if (v_k > 383.5 && v_k < 384.5) { // (v455 GE2) 384 a ribbon of wind (375's packing; v_q.y's sign: which side is its outer edge): across its width the outer cutting edge sharp and bright, the body fading gradually to the inner trailing edge; dashes flowing along it
        float x = u.x, hm = v_q.x, wq = max(abs(v_q.y), 0.01), sg = v_q.y < 0.0 ? -1.0 : 1.0, a0 = floor(v_q.z) / 100.0, a1 = fract(v_q.z) / 0.99, aa = mix(a0, a1, (x + 1.0) * 0.5) * (1.0 - smoothstep(0.8, 1.0, abs(x)));
        float yc = hm * (1.0 - x * x) - hm * 0.5, e = ((u.y - yc) / wq * sg + 1.0) * 0.5, body = smoothstep(0.0, 0.3, e) * pow(clamp(e, 0.0, 1.0), 1.6) * (1.0 - smoothstep(0.95, 1.01, e)), edL = exp(-sq((e - 0.93) / 0.045)) * (1.0 - smoothstep(0.97, 1.03, e));
        float halo = exp(-sq((e - 0.9) / 0.3)) * 0.1 * (1.0 - smoothstep(0.85, 1.0, abs(u.y))), dash = 0.6 + 0.4 * smoothstep(0.3, 0.8, n2(vec2(x * 4.0 - tt * 5.0, a0 * 13.0 + e * 2.0)));
        L = (col * (body * 0.75 + halo) * dash + mix(col, vec3(1.0), 0.6) * edL * 1.25) * aa; }
      else if (v_k > 387.5) { // (v456 GE3) 388..391
        if (v_k < 388.5) { // 388 a twisting column of wind at a crescent's tip (uv.x across, uv.y 1 the floor .. -1 its top): a funnel widening as it rises, strands spiralling up round it (the near half of each turn bright: it turns), one gold; a pale core; v_q.x seed, v_q.y 1 the final
          float y = (1.0 - u.y) * 0.5, fn = v_q.y, rad = 0.14 + 0.56 * pow(y, 0.9); vec3 Lt = vec3(0.0);
          for (int i = 0; i < 4; i++) { float fi = float(i); if (fi > 2.5 + fn) break; float ph = y * (9.0 + fi * 1.2) - tt * (9.0 + 1.5 * fi) + fi * 1.571 + v_q.x, dep = cos(ph), d = (u.x - sin(ph) * rad) / (0.06 + 0.035 * dep + 0.05 * y);
            Lt += (fi > 0.5 && fi < 1.5 ? mix(CG * 0.7, vec3(1.0, 0.95, 0.82), smoothstep(-0.4, 0.9, dep)) : mix(JD, mix(MN, vec3(1.0), 0.4), smoothstep(-0.4, 0.9, dep))) * exp(-d * d) * (0.15 + 0.85 * smoothstep(-0.5, 0.7, dep)); }
          float core = exp(-sq(u.x / (rad * 0.9))) * 0.13 * (0.7 + 0.5 * n2(vec2(u.x * 3.0, y * 6.0 - tt * 5.0))), env = smoothstep(0.0, 0.12, y) * (1.0 - smoothstep(0.55, 1.0, y)) * (1.0 - smoothstep(0.85, 1.0, abs(u.x)));
          L = (Lt * 0.8 + mix(JD, MN, y) * core) * env * (1.0 + 0.25 * fn); }
        else if (v_k < 389.5) { // 389 a release's radiant burst of air (a disc: on the floor, or round the eagle): rays of wind streaking outward behind a racing pressure ring at v_q.x of the radius, a pale heart; v_q.y the aim's angle (rays strongest along it; over 6.5: all round); v_q.z its strength + 10 x seed
          float an = atan(u.y, u.x), R0 = clamp(v_q.x, 0.02, 1.0), sd = floor(v_q.z / 10.0), k2 = v_q.z - sd * 10.0, bias = v_q.y > 6.5 ? 1.0 : 0.3 + 0.7 * sq(0.5 + 0.5 * cos(an - v_q.y));
          vec2 dr = vec2(cos(an), sin(an)); float ry = smoothstep(0.5, 0.85, n2(dr * 4.0 + sd * 1.3)) * 0.8 + smoothstep(0.55, 0.9, n2(dr * 9.0 - sd)) * 0.7;   // (the direction's noise: no seam round the circle)
          float dsh = 0.5 + 0.5 * smoothstep(0.3, 0.8, n2(dr * 3.0 + vec2(r * 6.0 - tt * 9.0, sd))), rays = ry * dsh * smoothstep(0.06, R0, r) * (1.0 - smoothstep(R0 - 0.02, R0 + 0.07, r)) * bias;
          float nz = n2(dr * 5.0 + sd + tt * 0.5), ring = exp(-sq((r - R0) / (0.035 + 0.03 * nz))) * (0.3 + 0.8 * nz) * (0.45 + 0.55 * bias), heart = exp(-r * r * 14.0) * (1.0 - R0) * 0.5;
          L = (mix(MN, vec3(1.0), 0.35) * rays * 0.75 + mix(vec3(0.9, 1.0, 0.95), CG, 0.45) * ring * 0.45 +vec3(0.95, 1.0, 0.95) * heart) * k2 * (1.0 - smoothstep(0.86, 1.0, r)); }
        else if (v_k < 390.5) { // 390 the final's aurora over its crest (368's packing; the quad from 0.4 to 1.7 of the sheet's height): curtains of gold paling to jade and mint, folding and shimmering along the crest, rising from the lip
          float fl = floor(v_q.y / 4.0 + 0.001), duu = v_q.y - fl * 4.0, uu = v_q.x + (u.x + 1.0) * 0.5 * duu, s = v_q.z, tip = 1.0 - smoothstep(0.6, 1.0, abs(uu)), ends = (mod(fl, 2.0) > 0.5 ? smoothstep(-1.0, -0.3, u.x) : 1.0) * (fl > 1.5 ? smoothstep(1.0, 0.3, u.x) : 1.0);
          float yy = 0.4 + (1.0 - u.y) * 0.65, pr = 0.8 * pow(max(0.0, 1.0 - uu * uu), 0.6) * (0.9 + 0.1 * n2(vec2(uu * 6.0 + s * 0.7, s * 0.3))), dy = yy - pr;
          float wv = uu * 2.2 + 0.5 * sin(uu * 1.7 + tt * 0.8) + n2(vec2(uu * 1.8, tt * 0.35)) * 1.2, cur = 0.4 + 0.6 * sq(0.5 + 0.5 * sin(wv * 4.0 + tt * 1.3)), fine = 0.85 + 0.15 * sin(wv * 17.0 - tt * 2.0);
          float vert = smoothstep(-0.03, 0.08, dy) * exp(-max(dy, 0.0) / (0.32 + 0.35 * n2(vec2(uu * 3.0 + tt * 0.2, 1.7)))), sh = 0.8 + 0.2 * sin(tt * 6.0 + uu * 9.0);
          vec3 c2 = mix(CG, JD, smoothstep(0.0, 0.45, dy)); c2 = mix(c2, MN, smoothstep(0.35, 0.95, dy));
          L = c2 * cur * fine * vert * sh * 1.15 * tip * ends * (1.0 - smoothstep(0.86, 1.0, abs(u.y))); }
        else { // 391 the final's streak of wind at a screen edge (uv.x -1 the edge .. 1 inward, uv.y along the aim): fine streaks racing ahead, densest at the edge, fading inward and at both ends; v_q.x seed, v_q.y strength
          float sd = v_q.x, ed = 1.0 - smoothstep(-0.9, 0.9, u.x), stk = pow(n2(vec2(u.x * 11.0 + sd * 5.0, u.y * 1.4 - tt * 7.0)), 5.0) * 2.2 + pow(n2(vec2(u.x * 26.0 - sd * 3.0, u.y * 2.2 - tt * 10.0)), 8.0) * 2.0;
          L = mix(MN, mix(CG, vec3(1.0), 0.5), n2(vec2(u.x * 6.0, u.y * 2.0 + sd))) * (stk * ed * 0.45 + ed * ed * 0.012) * (1.0 - smoothstep(0.45, 1.0, abs(u.y))) * smoothstep(-1.0, -0.8, u.x) * v_q.y; } }
      else if (v_k > 384.5) { // (v455 GE2) 385 a stretch of a wingtip vortex (uv.x along it, uv.y across its tube): strands twisting round the axis at different pitches, the near half of each turn bright and thick, the far half dim (the rotation reads), turning in time; v_q.x the arc length at its start (tiles), v_q.y its length + 10 x the strands, v_q.z the alpha at its start (whole / 100) and end (the fraction); v_c its colour
        float x = u.x, ns = floor(v_q.y / 10.0 + 0.001), ln = v_q.y - ns * 10.0, s = v_q.x + (x + 1.0) * 0.5 * ln, a0 = floor(v_q.z) / 100.0, a1 = fract(v_q.z) / 0.99, aa = mix(a0, a1, (x + 1.0) * 0.5), yy = u.y; vec3 Lc = vec3(0.0);
        for (int i = 0; i < 3; i++) { float fi = float(i); if (fi > ns - 0.5) break; float ph = s * (5.5 + 1.7 * fi) - tt * (8.0 + 2.0 * fi) + fi * 2.094, rr = 0.7 - 0.14 * fi, dep = cos(ph), d = (yy - sin(ph) * rr) / (0.07 + 0.035 * dep);
          Lc += (fi > 0.5 && fi < 1.5 ? mix(CG * 0.75, vec3(1.0, 0.95, 0.8), smoothstep(-0.4, 0.9, dep)) /* v456 GE3: a gold strand */ : mix(JD, mix(MN, vec3(1.0), 0.35), smoothstep(-0.4, 0.9, dep))) * exp(-d * d) * (0.2 + 0.8 * smoothstep(-0.5, 0.7, dep)); }
        L = (Lc * col + JD * exp(-yy * yy * 4.0) * 0.12) * aa * (1.0 - smoothstep(0.85, 1.0, abs(yy))); }
      else if (v_k < 370.5) { // 369, 370 a stretch of a wave's crescent (the packing of 368)
        float fl = floor(v_q.y / 4.0 + 0.001), duu = v_q.y - fl * 4.0, uu = v_q.x + (u.x + 1.0) * 0.5 * duu, tip = 1.0 - smoothstep(0.75, 1.0, abs(uu)), fin = v_c.r, s = v_q.z;
        float ends = (mod(fl, 2.0) > 0.5 ? smoothstep(-1.0, -0.3, u.x) : 1.0) * (fl > 1.5 ? smoothstep(1.0, 0.3, u.x) : 1.0);
        if (v_k < 369.5) { // 369 its standing light: the sharp luminous outer edge (the lip leaning ahead), the face fading from it toward the inner trailing edge, streaks racing along it, narrow spiral ribbons winding round it, a brighter rim toward its tips (the curved sheet seen more edge-on)
          /* v456 GE3: v_c.g the sheet (0 the front, 0.5 the next: on the final its second blade, 1 the farthest; the far ones dimmer and plainer, their streaks at their own pace: parallax); the
             crest a brilliant champagne-gold cutting rim with glints running out along it and a soft bloom round it; streamlines racing out along the face; the spiral ribbons wrapping over the lip (bright on the near side), one gold */
          float lay = v_c.g, bl2 = fin * step(0.25, lay) * step(lay, 0.75), fr0 = lay < 0.25 || bl2 > 0.5 ? 1.0 : 0.0, dim = lay < 0.25 ? 1.0 : bl2 > 0.5 ? 0.8 : lay < 0.75 ? 0.42 : 0.26;
          float y = (1.0 - u.y) * 0.5, pr = 0.8 * pow(max(0.0, 1.0 - uu * uu), 0.6) * (0.9 + 0.1 * n2(vec2(uu * 6.0 + s * 0.7, s * 0.3))), dl = (y - pr) / (0.02 + 0.008 * fin), lip = exp(-dl * dl);
          float inner = exp(-max(0.0, pr - y) / (0.22 + 0.1 * fin)) * step(y, pr) * smoothstep(0.0, 0.25, y), st = smoothstep(0.55, 0.95, n2(vec2(uu * 14.0 - sign(uu) * tt * (3.0 - 1.2 * lay), y * 4.0 - s * 0.9))) * step(y, pr);
          float rw = 0.05 + 0.025 * fin, rt = exp(-sq((y - pr + rw * 0.45) / rw)) * (y > pr ? exp(-sq((y - pr) / 0.014)) : 1.0), cb = 0.0, rb = 0.0, rbG = 0.0, sl = 0.0, glint = 0.0;   // (v455 GE2: the thick luminous leading rim, cut sharp on its outer side; compression bands close behind it, more on the final)
          if (fr0 > 0.5) {
            for (int i = 0; i < 2; i++) { float fi = float(i), ph = uu * (4.2 + 1.3 * fi) * (fi > 0.5 ? -1.0 : 1.0) + s * (1.6 + 0.4 * fi) + fi * 2.1, yr = pr * (0.56 + 0.5 * sin(ph)), fw = 0.3 + 0.7 * smoothstep(-0.3, 0.7, cos(ph)), dd = (y - yr) / ((0.013 + 0.006 * fin) * (0.6 + 0.6 * fw)), e = exp(-dd * dd) * fw * (0.45 + 0.55 * smoothstep(-0.3, 0.6, sin(uu * 9.0 - tt * 5.0 + fi * 1.7))); if (i == 0) rb = e; else rbG = e; }
            float wr = smoothstep(0.05, 0.2, y) * (1.0 - smoothstep(pr + 0.05, pr + 0.1, y)); rb *= wr; rbG *= wr;
            for (int i = 1; i < 4; i++) { float fi = float(i); if (fi > 2.0 + fin) break; cb += exp(-sq((y - (pr - rw - 0.07 * fi - 0.015 * sin(uu * 5.0 + s * 2.0 + fi))) / 0.011)) * (0.55 - 0.12 * fi); }
            cb *= step(y, pr) * smoothstep(0.1, 0.3, y);
            for (int i = 0; i < 3; i++) { float fi = float(i), dd = (y - pr * (0.28 + 0.2 * fi) - 0.01 * sin(uu * 7.0 + s * 2.0 + fi * 2.0)) / (0.016 + 0.005 * fin); sl += exp(-dd * dd) * smoothstep(0.5, 0.9, n2(vec2(abs(uu) * 8.0 - tt * (5.0 + fi), fi * 7.0))); }
            float ga = abs(uu) * 22.0 - tt * 4.0 + s * 2.3, gi = floor(ga), gf = fract(ga) - 0.5, gp = step(0.5, h1(vec2(gi, 3.0 + floor(s)))) * (0.5 + 0.5 * sin(tt * 17.0 + gi * 2.3)), gy = y - pr + 0.008;
            glint = gp * (exp(-sq(gf / 0.08) - sq(gy / 0.02)) + 0.45 * exp(-sq(gf / 0.025) - sq(gy / 0.08)) + 0.35 * exp(-sq(gf / 0.25) - sq(gy / 0.008))); }
          float halo = (y > pr ? exp(-(y - pr) / 0.055) : exp(-(pr - y) / 0.1)) * 0.18;
          vec3 lc = fr0 > 0.5 ? mix(CG, vec3(1.0), 0.35) : mix(MN, CG, 0.35) * 0.45, rc = fr0 > 0.5 ? CG * 0.8 : mix(MN, CG, 0.3) * 0.35;   // (the front's cutting rim a crisp champagne gold; the far sheets' paler, mint)
          L = (lc * lip * 1.15 + rc * rt * (0.9 + 0.3 * fin) + MN * cb * 0.4 + mix(JD, MN, 0.4) * inner * 0.62 + MN * st * inner * (fr0 > 0.5 ? 0.2 : 0.1) + MN * sl * 0.28 + vec3(0.75, 1.0, 0.9) * rb * 0.6 + CG * rbG * 0.85 + JD * smoothstep(0.55, 1.0, abs(uu)) * inner * 0.35 + CG * halo * 1.1 + vec3(1.0, 0.95, 0.82) * glint * 1.4) * tip * ends * (1.0 + 0.35 * fin) * dim; }
        else { // 370 its trail over the floor (the packing of 371): a bright line at the front, the body behind it fading, streaks, a little dust thrown up
          float bk = ((u.y + 1.0) * 0.5 - 0.12) / 0.88, fr = exp(-sq(bk / 0.03)) * 1.6 + exp(-sq(bk / 0.12)) * 0.4 * step(0.0, bk), body = pow(max(0.0, 1.0 - bk), 2.2) * 0.55 * step(0.0, bk), stk = smoothstep(0.6, 0.95, n2(vec2(uu * 16.0, bk * 6.0 + s * 1.3 - tt)));
          float speck = pow(n2(vec2(uu * 30.0 + s, bk * 12.0 - s * 3.0)), 8.0) * 2.0 * max(0.0, 1.0 - bk) * step(0.0, bk);
          vec2 pe = vec2(uu * 2.1, (s - bk * 2.4) * 0.8), ci = floor(pe), cf = fract(pe) - 0.5; float er = length(cf), ea = atan(cf.y, cf.x), edr = h1(ci + 1.7) > 0.5 ? 1.0 : -1.0;   // (v456 GE3: soft swirling eddies left on the floor behind the front, a champagne tint on its line)
          float eddy = pow(0.5 + 0.5 * cos(ea * 3.0 + edr * (er * 11.0 - tt * 5.0)), 5.0) * smoothstep(0.04, 0.16, er) * (1.0 - smoothstep(0.24, 0.44, er)) * step(0.5, h1(ci + 7.13)) * step(0.0, bk) * exp(-bk / 0.6);
          L = (mix(vec3(0.85, 1.0, 0.95), CG, 0.45) * fr * 0.6 + JD * body * 0.82 + MN * stk * body * 0.2 + vec3(0.85, 0.8, 0.6) * speck * 0.3 + MN * eddy * 0.32) * tip * ends * (1.0 + 0.3 * fin); } }
      else if (v_k < 372.5) { // 372 the inhale (a disc round the eagle's chest): spiral streaks of mint air drawn inward, a pale heart; v_q.x its strength
        float an = atan(u.y, u.x), k2 = clamp(v_q.x, 0.0, 1.5), sp = pow(0.5 + 0.5 * cos(an * 5.0 + log(r + 0.05) * 7.0 + tt * 4.0), 6.0), fw = fract(r * 2.2 + tt * 1.6), wv = smoothstep(0.0, 0.3, fw) * (1.0 - smoothstep(0.5, 1.0, fw)), rg = smoothstep(0.1, 0.35, r) * (1.0 - smoothstep(0.7, 1.0, r));
        L = (MN * sp * wv * 0.7 + JD * sp * 0.22) * rg * k2 + vec3(0.9, 1.0, 0.95) * exp(-r * r * 30.0) * k2 * 0.35; }
      else if (v_k < 373.5) { // 373 the pressure ring under a downstroke (a disc on the floor): a ring of compressed air at v_q.x of the radius, dust in it, a glow inside; v_q.y seed, v_q.z its strength
        float an = atan(u.y, u.x), R0 = clamp(v_q.x, 0.02, 1.0), x = r - R0, nz = n2(vec2(an * 8.0 + v_q.y, r * 4.0 - tt)), rg = exp(-sq(x / (0.06 + 0.06 * nz))) * (0.6 + 0.5 * nz), inn = smoothstep(R0, 0.0, r) * 0.25 * (1.0 - R0);
        L = (vec3(0.85, 1.0, 0.95) * rg * 0.6 + JD * inn + vec3(0.85, 0.78, 0.55) * pow(n2(u * 4.0 + v_q.y - vec2(0.0, tt)), 3.0) * smoothstep(R0 + 0.1, R0 - 0.2, r) * 0.35) * clamp(v_q.z, 0.0, 1.5) * (1.0 - smoothstep(0.85, 1.0, r)); }
      else { // 375 a curved ribbon of wind in one quad (uv.x along, -1 .. 1; uv.y across): its centre a parabola bowed by v_q.x (of the quad's half height) at the middle, v_q.y its half width (same units), v_q.z its alpha at the start (whole, x 100) and the end (the fraction); v_c its colour; dashes flowing along it
        float x = u.x, hm = v_q.x, wq = max(v_q.y, 0.01), a0 = floor(v_q.z) / 100.0, a1 = fract(v_q.z) / 0.99, aa = mix(a0, a1, (x + 1.0) * 0.5) * (1.0 - smoothstep(0.82, 1.0, abs(x)));
        float yc = hm * (1.0 - x * x) - hm * 0.5, dq = (u.y - yc) / wq, core = exp(-dq * dq * 3.0), halo = exp(-dq * dq * 0.5) * (1.0 - smoothstep(0.85, 1.0, abs(u.y))), dash = 0.55 + 0.45 * smoothstep(0.3, 0.8, n2(vec2(x * 4.0 - tt * 5.0, a0 * 13.0)));
        L = col * (core * 0.9 + halo * 0.3) * dash * aa; } }
    /*</GE-FX>*/
    /*<BW-FX lights 217, 219 (v430 BW: 20n9e-belfry-drain.js)>*/
    else if (v_k > 216.5 && v_k < 219.5) { float tt = u_t;
      if (v_k < 217.5) { // 217 the light on a draining hall's water (the same quad and packing as 216): slow caustics, foam riding the shoreline, rings of flow running in to the drain, streaks drawn toward it, a whirl over the sump while the water moves, glints
        float ar = max(v_c.r * 4.0, 0.05), sd = v_c.g * 6.2832, md = v_c.b, sq0 = floor(v_q.y), tq = floor(v_q.z), turb = tq / 1000.0;
        vec2 s = vec2((sq0 / 1000.0 * 2.0 - 1.0) * ar, (v_q.y - sq0) / 0.998 * 2.0 - 1.0), p = vec2(u.x * ar, u.y);
        float dm = max(max(length(vec2(ar, 1.0) - s), length(vec2(-ar, 1.0) - s)), max(length(vec2(ar, -1.0) - s), length(vec2(-ar, -1.0) - s)));
        float d = length(p - s), e = 0.06 + 0.84 * pow(d / dm, 0.8) + 0.05 * sin(p.x * 3.1 + sd) * sin(p.y * 2.7 + sd * 0.7) + 0.07 * (1.0 - smoothstep(0.0, 0.3, min(ar - abs(p.x), 1.0 - abs(p.y))));
        float an = atan(p.y - s.y, p.x - s.x), fl = n2(vec2(an * 3.0 + sd, d * 7.0 + tt * (0.4 + 1.6 * turb))), dep = v_q.x - e + (fl - 0.5) * 0.012 * turb, wm = smoothstep(-0.003, 0.012, dep), dk = smoothstep(0.0, 0.05, dep);
        vec2 q = p * 2.4 + vec2(tt * 0.09, tt * 0.06) + sd; float k1 = sin(q.x * 2.0 + sin(q.y * 3.0) * 1.2) + sin(q.y * 2.0 + sin(q.x * 3.0 + 1.0) * 1.3) + sin(q.x + q.y + sin(q.x - q.y) * 0.8);
        vec2 q2 = p * 3.7 - vec2(tt * 0.07, -tt * 0.1) + 3.1; float k2 = sin(q2.x * 2.0 + sin(q2.y * 3.0) * 1.2) + sin(q2.y * 2.0 + sin(q2.x * 3.0 + 1.0) * 1.3) + sin(q2.x + q2.y + sin(q2.x - q2.y) * 0.8);
        float caus = pow(max(0.0, 1.0 - abs(k1) * 0.7), 3.0) + 0.6 * pow(max(0.0, 1.0 - abs(k2) * 0.7), 3.0);
        float foam = exp(-sq(dep / 0.02)) * (0.45 + 0.55 * n2(p * 11.0 + vec2(tt * 0.8, -tt * 0.5))) * (0.45 + 0.75 * turb);
        float rip = pow(0.5 + 0.5 * sin(d * 24.0 + tt * 5.0 - fl * 2.0), 10.0) * turb * dk * (1.0 - smoothstep(0.25, 1.0, d / dm));
        float stk = pow(n2(vec2(an * 6.0 + sd, d * 4.0 + tt * 2.4)), 6.0) * 2.0 * turb * dk;
        float sw = an + 3.0 * log(d + 0.05) + tt * 3.2, arms = pow(0.5 + 0.5 * cos(3.0 * sw), 7.0) * (1.0 - smoothstep(0.03, 0.26, d)) * turb * wm, eye = exp(-sq(d / 0.05)) * turb * wm * 0.4;
        vec2 gg = p * 22.0, gi = floor(gg), gf = fract(gg) - 0.5; float gl = step(0.988, h1(gi + floor(tt * 2.0) * 0.37)) * exp(-dot(gf, gf) * 60.0) * dk * 0.55;
        L = vec3(0.55, 0.92, 0.9) * (caus * (md > 0.75 ? 0.08 : 0.11) * dk + rip * 0.22 + stk * 0.12 + arms * 0.22) + vec3(0.9, 1.0, 0.98) * (foam * 0.7 + gl + eye); }
      else { // 219 a wall face's waterline (the quad of 218): a thin bright film at v_q.x of its height, lapping, light sliding along it; drips running down the wet stone above (v_q.y the water's turbulence, v_q.z seed)
        float yb = (1.0 - u.y) * 0.5, h = v_q.x, sd = v_q.z * 37.0, ends = 1.0 - smoothstep(0.9, 1.0, abs(u.x));
        float line = exp(-sq((yb - h - 0.012 * sin(u.x * 30.0 + tt * 3.0)) / 0.02)) * (0.55 + 0.45 * n2(vec2(u.x * 14.0 - tt * 1.5, sd)));
        float cx = (u.x * 0.5 + 0.5) * 26.0, ci = floor(cx), on = step(0.62, h1(vec2(ci, sd))), dy = fract(yb * 2.5 + tt * (0.5 + h1(vec2(ci, 3.0))) + h1(vec2(ci, 7.0)));
        float drop = on * exp(-sq((fract(cx) - 0.5) / 0.08)) * smoothstep(0.0, 0.25, dy) * (1.0 - smoothstep(0.25, 0.32, dy)) * step(h, yb) * (1.0 - smoothstep(h + 0.15, h + 0.45, yb));
        L = vec3(0.75, 0.97, 0.95) * (line * (0.55 + 0.45 * v_q.y) + drop * 0.5) * ends; } }
    /*</BW-FX>*/
    /*<DS-FX lights 240..242 (v433 DS: 20r3-dune-sky.js, the Mouth Beneath the Dunes' far views)>*/
    else if (v_k > 239.5 && v_k < 242.5) { float tt = u_t;
      if (v_k < 240.5) { // 240 aurora-like dust: up to three folded curtains hanging one behind another (uv.x along -1..1, uv.y -1 top .. 1 foot): each a ribbon whose line doubles back on itself (brightest where a fold is seen edge-on), its light rising from a bright, softly fringed foot in vertical rays of their own heights, greenish white at the foot, its colour above, violet at the top; v_q.x seed, v_q.y its sway's speed, v_q.z its rays' strength (under 0.5: one curtain, lowFx); v_c its colour
        float sd = v_q.x * 17.0, t = tt * v_q.y, x = u.x; vec3 acc = vec3(0.0);
        for (int i = 0; i < 3; i++) { float fi = float(i); if (i > 0 && v_q.z < 0.5) break;
          float ph = sd + fi * 2.1 + t * 0.21, xf = x + 0.13 * sin(x * 4.0 + ph), fold = 0.6 / (abs(1.0 + 0.52 * cos(x * 4.0 + ph)) + 0.32);
          float yc = 0.16 + fi * 0.13 + 0.26 * sin(x * 2.1 + sd + fi * 1.7 + t * 0.25) + 0.09 * sin(x * 5.7 - t * 0.4 + fi) + 0.08 * (n2(vec2(x * 3.0 + fi * 5.0, t * 0.15 + sd)) - 0.5);
          float ray = pow(n2(vec2(xf * 34.0 + fi * 7.3 + sd, t * 0.25)), 1.4), hgt = 0.22 + 0.5 * n2(vec2(xf * 9.0 + fi * 3.0, t * 0.2 + sd)), d = u.y - yc;
          float prof = d < 0.0 ? exp(d / hgt) * (0.3 + 0.7 * ray) : exp(-sq(d / 0.05)) * 0.7 + 0.3 * exp(-d / 0.14), hgh = max(-d, 0.0) / hgt;
          vec3 c = mix(mix(min(col * 1.15 + 0.12, vec3(1.0)), col, smoothstep(0.0, 0.35, hgh)), vec3(0.62, 0.4, 1.0), smoothstep(0.6, 1.8, hgh) * 0.85);
          c += vec3(0.9, 0.28, 0.6) * exp(-sq((d - 0.05) / 0.04)) * 0.35;   // (a faint rose fringe under the foot)
          acc += c * prof * fold * (0.5 + 0.5 * ray) * (1.0 - fi * 0.28); }
        float ends = (1.0 - smoothstep(0.45, 1.0, abs(x))) * (1.0 - smoothstep(0.8, 1.0, u.y)) * smoothstep(-1.0, -0.5, u.y);
        L = acc * ends * 1.7 * (0.85 + 0.15 * sin(t * 0.6 + x * 3.0 + sd)); }
      else if (v_k < 241.5) { // 241 a sun's corona: its bloom and slow rays turning about it, seamless round the circle (a disc quad: uv radius 1 its reach); v_q.x seed, v_q.y the rays' strength, v_q.z their turning speed; v_c its colour
        float an = atan(u.y, u.x), sd = v_q.x * 13.0, t = tt * v_q.z; vec2 dir = vec2(cos(an + t), sin(an + t)), dir2 = vec2(cos(an - t * 0.7), sin(an - t * 0.7));
        float ray = pow(n2(dir * 3.5 + sd), 3.0) * 0.75 + pow(n2(dir2 * 7.0 - sd + 5.0), 4.0) * 0.55, fall = 1.0 - smoothstep(0.0, 1.0, r);
        float bloom = exp(-r * r * 26.0) * 0.9 + exp(-r * 5.0) * 0.32;
        L = col * (bloom + ray * v_q.y * fall * fall * smoothstep(0.06, 0.2, r)) * (1.0 - smoothstep(0.82, 1.0, r)); }
      else { // 242 heat over the ground: (v_q.y 0) threads of shimmering air wavering as they rise; (1) a mirage, a silver pool of false water with the sky trembling in it (uv.x along -1..1, uv.y -1 top .. 1 foot); v_q.x seed, v_q.z its strength; v_c its colour
        float sd = v_q.x * 11.0, x = u.x, ends = 1.0 - smoothstep(0.45, 1.0, abs(x));
        if (v_q.y < 0.5) { float k = 0.0; for (int i = 0; i < 3; i++) { float fi = float(i), yy = -0.5 + fi * 0.5 + 0.09 * sin(x * 13.0 + tt * (1.8 + fi * 0.6) + sd + fi * 2.0) + 0.05 * sin(x * 29.0 - tt * 3.7 + fi);
            k += exp(-sq((u.y - yy) / 0.13)) * (0.3 + 0.7 * n2(vec2(x * 6.0 - tt * 1.1 + fi * 3.0, sd + fi))); }
          L = col * k * ends * (1.0 - smoothstep(0.55, 1.0, abs(u.y))) * 0.55 * v_q.z; }
        else { float band = exp(-sq(u.y / 0.42)), st = n2(vec2(x * 3.0 + sd, u.y * 16.0 + sin(x * 9.0 + tt * 2.1) * 0.8 - tt * 0.5)), gl = pow(n2(vec2(x * 21.0 + tt * 0.8, u.y * 28.0 + sd)), 6.0) * 2.2;
          L = col * band * ends * (0.3 + 0.45 * st + gl) * v_q.z; } } }
    /*</DS-FX>*/
    /*<DB-FX kinds 264..271 (v433 DB: 20y2-oneira-gl.js, 20y3-thulammon-gl.js: Oneira the Listening Shell, Thul-Ammon the Sand Kraken)>*/
    else if (v_k > 263.5 && v_k < 271.5) { float an = atan(u.y, u.x), tt = u_t, sd = v_q.y;
      if (v_k < 264.5) { // 264 a ring of sound on the sand (uv a unit disc): v_q.x its inner edge (of the outer), v_q.z 0..1 a tell gathering (a faint shimmering band), 1 + k a rolling ring at strength k (interference fringes across it, a bright leading crest, its edges feathered)
        float ri = clamp(v_q.x, 0.0, 0.97), md = step(1.0, v_q.z), k = md > 0.5 ? clamp(v_q.z - 1.0, 0.0, 1.0) : clamp(v_q.z, 0.0, 1.0), wd = max(1.0 - ri, 0.02), x = (r - ri) / wd;
        float band = smoothstep(-0.12, 0.12, x) * (1.0 - smoothstep(0.8, 1.0, x)) * (1.0 - smoothstep(0.94, 1.0, r));
        float fr = 0.5 + 0.5 * sin(x * 18.0 - tt * 9.0 + 2.0 * fbm(vec2(an * 3.0, r * 4.0) + sd)), sh = 0.6 + 0.4 * fbm(vec2(an * 5.0 + sd, r * 8.0 - tt * 1.5));
        float crest = exp(-sq((x - 0.78) / 0.07)) * (1.0 - smoothstep(0.94, 1.0, r)), trail = exp(-sq((x - 0.15) / 0.12)) * 0.4 * band;
        if (md < 0.5) L = col * band * (0.08 + 0.25 * k) * sh * (0.6 + 0.4 * sin(tt * 7.0 + x * 6.0));
        else L = (col * (band * (0.14 + 0.3 * fr) * sh + trail * 0.7) + mix(col, vec3(1.0), 0.35) * crest * 0.7) * k; }
      else if (v_k < 265.5) { // 265 Shell Slam's ring (uv a unit disc): v_q.x the inner edge (of the outer), v_q.y its first opening's angle, v_q.z the second's + 4 + 10 x mode: 0 the tell (bone light pressing into the band, sand streaks drawn in, its edges lit, cyan light in the openings), 1 the strike (a crest at 0.86 and churned dust behind it)
        float md = step(9.0, v_q.z), g2 = v_q.z - 10.0 * md - 4.0, d1 = abs(mod(an - v_q.y + 3.1416, 6.2832) - 3.1416), d2 = abs(mod(an - g2 + 3.1416, 6.2832) - 3.1416), dg = min(d1, d2), gp = smoothstep(0.3, 0.46, dg);
        if (md < 0.5) { float ri = v_q.x, band = smoothstep(ri - 0.02, ri + 0.07, r) * (1.0 - smoothstep(0.88, 1.0, r)), st = fbm(vec2(an * 14.0, r * 3.0 + tt * 1.2)), cl = fbm(vec2(an * 4.0 + 1.3, r * 6.0 + tt * 0.5));
          float rims = exp(-sq((r - 0.95) / 0.03)) + 0.6 * exp(-sq((r - ri - 0.03) / 0.03));
          L = col * gp * (band * (0.14 + 0.3 * cl + 0.35 * smoothstep(0.55, 0.85, st)) + rims * 0.7 * (1.0 - smoothstep(0.98, 1.0, r))) + vec3(0.35, 1.0, 1.1) * (1.0 - gp) * band * exp(-sq(dg / 0.2)) * 0.4; }
        else { float cr = exp(-sq((r - 0.86) / 0.05)), tr = exp(-sq((r - 0.74) / 0.14)) * 0.4, cl = fbm(vec2(an * 6.0, r * 9.0 - tt * 2.5));
          L = (mix(col, vec3(1.0), 0.5) * cr * (0.7 + 0.5 * cl) + col * tr * cl) * gp * (1.0 - smoothstep(0.93, 1.0, r)); } }
      else if (v_k < 266.5) { // 266 the Listening Beam's lane (uv.x -1 the opening .. 1 the far end, uv.y across): v_q.x 0..1 its aim (a thin bright thread, pulses running out along it, a faint haze), 1 + k the beam lying on the sand at strength k (a white core, a cyan body, rings of sound running out along it, the far end feathered); v_q.z its length in its widths
        float md = step(1.0, v_q.x), k = md > 0.5 ? clamp(v_q.x - 1.0, 0.0, 1.0) : clamp(v_q.x, 0.0, 1.0), asp = max(v_q.z, 1.0), x = (u.x * 0.5 + 0.5) * asp, ay = abs(u.y), ends = smoothstep(-1.0, -0.88, u.x) * (1.0 - smoothstep(0.8, 1.0, u.x));
        if (md < 0.5) { float th = exp(-sq(u.y / 0.07)), pl = pow(0.5 + 0.5 * sin(x * 2.4 - tt * 10.0), 6.0), hz = exp(-sq(u.y / 0.6)) * (0.5 + 0.5 * fbm(vec2(x * 0.8 - tt, u.y * 3.0) + sd));
          L = (mix(col, vec3(1.0), 0.5) * th * (0.25 + 0.75 * pl) + col * hz * 0.18) * k * ends; }
        else { float core = exp(-sq(u.y / 0.13)), body = exp(-sq(u.y / 0.5)) * (0.65 + 0.35 * fbm(vec2(x * 1.3 - tt * 4.0, u.y * 4.0) + sd)), ph = fract(x * 0.45 - tt * 1.6), rgs = exp(-sq((ph - 0.5) / 0.05)) * (1.0 - smoothstep(0.4, 1.0, ay)), fl = 0.85 + 0.15 * sin(tt * 31.0 + sd);
          L = (vec3(1.0) * core * 0.85 + col * body * 0.6 + mix(col, vec3(1.0), 0.5) * rgs * 0.7) * k * fl * ends * (1.0 - smoothstep(0.85, 1.0, ay)); } }
      else if (v_k < 267.5) { // 267 sand churning (uv a unit disc): v_q.x 0..1 the tell (sand drawn round and in on spiral arms, cracks of light reaching out from the middle), 1..2 the burst (a flash dying, the arms flung out); v_q.z its turn (+1 / -1)
        float pg = v_q.x, tl = clamp(pg, 0.0, 1.0), af = clamp(pg - 1.0, 0.0, 1.0), dir = v_q.z < 0.0 ? -1.0 : 1.0, sw = an * 3.0 + dir * (log(r + 0.05) * 5.0 + tt * (1.5 + 2.5 * tl));
        float arms = pow(0.5 + 0.5 * sin(sw + 2.0 * fbm(u * 3.0 + sd)), 3.0) * smoothstep(0.05, 0.3, r) * (1.0 - smoothstep(0.75, 1.0, r)), crk = 0.0;
        for (int i = 0; i < 5; i++) { float fi = float(i), a0 = (fi + h1(vec2(fi, sd))) * 1.2566 + 0.3 * sin(r * 6.0 + fi), da = abs(mod(an - a0 + 3.1416, 6.2832) - 3.1416) * r; crk += exp(-sq(da / 0.03)) * (1.0 - smoothstep(tl * 0.8 - 0.1, tl * 0.8, r)); }
        float core = exp(-r * r * 12.0), fade = 1.0 - smoothstep(0.85, 1.0, r);
        if (pg <= 1.0) L = (col * arms * (0.12 + 0.4 * tl) + mix(col, vec3(1.0), 0.35) * min(crk, 1.2) * (0.3 + 0.6 * tl) + mix(col, vec3(1.0), 0.5) * core * tl * 0.5) * fade;
        else L = (col * arms * 0.5 * (1.0 - af) + mix(col, vec3(1.0), 0.6) * exp(-r * r * (3.0 + 12.0 * af)) * (1.0 - af) * (1.0 - af) * 1.3) * fade; }
      else if (v_k < 268.5) { // 268 Tentacle Sweep's lane (uv.x -1 the root .. 1 the far end, uv.y across): v_q.x 0..1 the tell (sand stirring along it, dust streaming out from the root, its edges lit, a front creeping out as it grows), 1 + k the strike (a crest racing out along it as k falls 1 .. 0, churned sand behind); v_q.z its length in its widths
        float md = step(1.0, v_q.x), k = md > 0.5 ? clamp(v_q.x - 1.0, 0.0, 1.0) : clamp(v_q.x, 0.0, 1.0), asp = max(v_q.z, 1.0), xu = u.x * 0.5 + 0.5, x = xu * asp, ay = abs(u.y);
        float side = 1.0 - smoothstep(0.7, 1.0, ay), ends = smoothstep(0.0, 0.06, xu) * (1.0 - smoothstep(0.9, 1.0, xu)), st = fbm(vec2(x * 1.4 - tt * 3.0, u.y * 2.5) + sd), rims = exp(-sq((ay - 0.82) / 0.07));
        if (md < 0.5) { float front = 1.0 - smoothstep(k * 1.1 - 0.1, k * 1.1, xu); L = col * (side * (0.06 + 0.32 * smoothstep(0.45, 0.85, st)) * front + rims * 0.45 * k) * ends * (0.4 + 0.6 * k); }
        else { float hp = (1.0 - k) * 1.15, crest = exp(-sq((xu - hp) / 0.07)) * side, behind = smoothstep(0.0, 0.15, hp - xu) * side; L = (mix(col, vec3(1.0), 0.5) * crest * 1.1 + col * behind * (0.2 + 0.5 * st) * k) * ends; } }
      else if (v_k < 269.5) { // 269 a mark in the sand where something comes down (uv a unit disc): v_q.x 0..1 the tell (rings drawn in to the middle, cracks reaching out, the middle brightening), 1..2 the impact (a flash, a crater's rim of light spreading and fading, the cracks cooling); v_q.z its form: 0 a slam, 1 a grasp (five furrows clawing in), 2 a shard's fall (softer)
        float pg = v_q.x, tl = clamp(pg, 0.0, 1.0), af = clamp(pg - 1.0, 0.0, 1.0), fm = v_q.z, fade = 1.0 - smoothstep(0.86, 1.0, r);
        float rings = pow(0.5 + 0.5 * sin(r * 16.0 + tt * (4.0 + 6.0 * tl)), 4.0) * smoothstep(0.08, 0.3, r) * (1.0 - smoothstep(0.7, 0.95, r)), crk = 0.0;
        for (int i = 0; i < 6; i++) { float fi = float(i), a0 = (fi + 0.5 * h1(vec2(fi, sd))) * 1.0472 + 0.35 * sin(r * 7.0 + fi * 1.3 + sd), da = abs(mod(an - a0 + 3.1416, 6.2832) - 3.1416) * r; crk += exp(-sq(da / 0.028)) * (1.0 - smoothstep(tl * 0.9 - 0.1, tl * 0.9, r)) * smoothstep(0.05, 0.15, r); }
        if (fm > 0.5 && fm < 1.5) { float fu = 0.0; for (int i = 0; i < 5; i++) { float fi = float(i), a0 = fi * 1.2566 + sd, da = abs(mod(an - a0 - 0.6 * (1.0 - r) + 3.1416, 6.2832) - 3.1416) * r; fu += exp(-sq(da / 0.07)) * smoothstep(1.0 - tl, 1.0 - tl + 0.2, r) * (1.0 - smoothstep(0.85, 1.0, r)); } crk = fu * 0.8; rings *= 0.5; }
        float mid = exp(-r * r * 10.0);
        if (pg <= 1.0) L = (col * (rings * (0.1 + 0.3 * tl) + mid * tl * 0.5) + mix(col, vec3(1.0), 0.4) * min(crk, 1.3) * (0.25 + 0.6 * tl)) * fade;
        else { float rim = exp(-sq((r - (0.25 + 0.6 * sqrt(af))) / (0.06 + 0.08 * af))) * (1.0 - af); L = (mix(col, vec3(1.0), 0.6) * (exp(-r * r * (2.0 + 10.0 * af)) * (1.0 - af) * (1.0 - af) * 1.5 + rim * 0.9) + col * min(crk, 1.0) * (1.0 - af) * 0.6) * fade; }
        if (fm > 1.5) L *= 0.8; }
      else if (v_k < 270.5) { // 270 ink's sheen (uv a unit disc): an oily film over the dark pool, colours shifting through it, slow swirls, bright specks; v_q.x its strength
        float swl = fbm(vec2(an * 2.0 + tt * 0.2, r * 3.0 - tt * 0.15) + sd), film = 0.5 + 0.5 * sin(swl * 12.0 + r * 6.0 - tt * 0.8);
        vec3 ir = 0.5 + 0.5 * cos(vec3(0.0, 2.1, 4.2) + swl * 7.0 + tt * 0.3); float spk = pow(n2(u * 26.0 + sd + vec2(tt * 0.3, 0.0)), 18.0) * 3.0, body = 1.0 - smoothstep(0.55, 1.0, r);
        L = (mix(col, ir, 0.55) * film * 0.22 + vec3(1.0) * spk * 0.35) * body * v_q.x; }
      else { // 271 a shaft of falling dust from above (uv.x across, uv.y -1 its top .. 1 the sand): grit and motes falling, brighter low; v_q.x its strength 0..1 (the motes falling faster as it grows)
        float k = clamp(v_q.x, 0.0, 1.0), yb = u.y * 0.5 + 0.5, side = exp(-sq(u.x / (0.3 + 0.25 * yb))), ends = smoothstep(0.0, 0.25, yb) * (1.0 - smoothstep(0.93, 1.0, yb));
        vec2 g = vec2(u.x * 9.0, yb * 14.0 - tt * (2.0 + 5.0 * k)), gi = floor(g), gf = fract(g) - 0.5; float mo = smoothstep(0.22, 0.0, length((gf - (vec2(h1(gi + 2.1 + sd), h1(gi + 5.3)) - 0.5) * 0.5) * vec2(1.0, 0.35))) * step(0.55, h1(gi + 9.7));
        float haze = 0.4 + 0.6 * fbm(vec2(u.x * 2.0 + sd, yb * 3.0 - tt * 0.8));
        L = (col * side * haze * (0.1 + 0.25 * yb) + mix(col, vec3(1.0), 0.6) * mo * side * 0.9) * ends * k; } }
    /*</DB-FX>*/
    /*<SA-FX kinds 428..435 (v463 SA: 20z1a-threnn-gl.js, 20z2a-vaul-gl.js: Threnn the Second Eater, Vaul the Mourning Reflection)>*/
    else if (v_k > 427.5 && v_k < 435.5) { float an = atan(u.y, u.x), tt = u_t, sd = v_q.y;
      if (v_k < 428.5) { // 428 a carved lane of light (uv.x -1 its mouth .. 1 its far end, uv.y across): v_q.x 0..1 a tell (violet light poured down the lane from its mouth, its lips lit, the minute ticks down its middle glinting), 1 + k a strike at strength k (a white crest racing down it, the lane ablaze), 2 + u an imprint (three afterimages of the body lying down the lane, plates and a face, brightening as u nears 1; its lips burning away from the far end as u runs: no number); v_q.y seed, v_q.z its length in its widths
        float md = v_q.x < 1.0 ? 0.0 : (v_q.x < 2.0 ? 1.0 : 2.0), k = clamp(v_q.x - md, 0.0, 1.0), asp = max(v_q.z, 1.0), xu = u.x * 0.5 + 0.5, x = xu * asp, ay = abs(u.y);
        float side = 1.0 - smoothstep(0.72, 0.98, ay), ends = smoothstep(0.0, 0.04, xu) * (1.0 - smoothstep(0.95, 1.0, xu)), lips = exp(-sq((ay - 0.84) / 0.05)), tick = pow(0.5 + 0.5 * cos(x * 6.2832 * 3.0), 24.0) * exp(-sq(u.y / 0.1));
        if (md < 0.5) { float front = 1.0 - smoothstep(k * 1.05 - 0.12, k * 1.05, xu), fl = 0.55 + 0.45 * fbm(vec2(x * 1.6 - tt * 2.4, u.y * 3.0) + sd);
          L = (col * side * (0.05 + 0.3 * k) * fl * front + mix(col, vec3(1.0), 0.4) * lips * (0.2 + 0.65 * k) * (0.75 + 0.25 * sin(tt * 9.0 - x * 2.0)) + mix(col, vec3(1.0), 0.5) * tick * 0.7 * k * front) * ends; }
        else if (md < 1.5) { float cr = exp(-sq((xu - (1.0 - k) * 1.1) / 0.07)); L = (mix(col, vec3(1.0), 0.6) * cr * side * 1.3 + col * side * k * (0.35 + 0.3 * fbm(vec2(x * 2.0 - tt * 6.0, u.y * 4.0) + sd)) + vec3(1.0) * lips * k * 0.55) * ends; }
        else { float g = 0.0, hd = 0.0, dir = sd > 5.0 ? -1.0 : 1.0;
          for (int j = 0; j < 3; j++) { float hx = (0.3 + 0.33 * float(j)) * asp, wj = 0.55 + 0.25 * float(j);
            for (int i = 0; i < 9; i++) { float fi = float(i), cx = hx - fi * 0.21 - 0.12, cy = sin(fi * 0.8) * 0.16 * (fi / 9.0) * dir; if (cx < 0.08) continue; vec2 d = vec2(x - cx, u.y - cy);
              if (i == 0) { float rr = length(d) / 0.27; hd += wj * (exp(-sq((rr - 0.85) / 0.12)) + 0.35 * (1.0 - smoothstep(0.7, 0.95, rr))); }
              else { float bw = 0.13 * (1.0 + 0.25 * sin(fi * 0.6)), bx = abs(d.x) / 0.085, by = abs(d.y) / bw, b = max(bx, by); g += wj * (exp(-sq((b - 0.9) / 0.14)) * 0.9 + (1.0 - smoothstep(0.6, 0.95, b)) * 0.25); } } }
          float br = 0.25 + 0.65 * k + (k > 0.8 ? 0.25 * sin(tt * 30.0) : 0.0), left = 1.0 - smoothstep(1.0 - k - 0.03, 1.0 - k, xu);
          L = (col * min(g, 1.4) * br + mix(col, vec3(1.0), 0.5) * min(hd, 1.2) * br + mix(col, vec3(1.0), 0.45) * lips * (0.15 + 0.75 * left) + col * side * 0.06) * ends; } }
      else if (v_k < 429.5) { // 429 the Hour Toll's ring (uv a unit disc): v_q.x its inner edge (of the outer), v_q.y its first gap's angle, v_q.z the second's + 4: gold light pressing into the band from the coil's side, ripples running out, its edges lit; the two gaps left dark with a faint silver thread down each (the way out)
        float g2 = v_q.z - 4.0, d1 = abs(mod(an - v_q.y + 3.1416, 6.2832) - 3.1416), d2 = abs(mod(an - g2 + 3.1416, 6.2832) - 3.1416), dg = min(d1, d2), gp = smoothstep(0.34, 0.46, dg), ri = v_q.x;
        float band = smoothstep(ri - 0.02, ri + 0.06, r) * (1.0 - smoothstep(0.9, 1.0, r)), rip = pow(0.5 + 0.5 * sin((r - ri) * 40.0 - tt * 8.0), 4.0), cl = fbm(vec2(an * 5.0 + sd, r * 7.0 - tt * 0.6));
        float rims = exp(-sq((r - 0.95) / 0.025)) + 0.7 * exp(-sq((r - ri - 0.02) / 0.025)), thr = exp(-sq(dg / 0.05)) * band * (1.0 - gp);
        L = col * gp * (band * (0.12 + 0.28 * cl + 0.25 * rip) + rims * 0.75 * (1.0 - smoothstep(0.98, 1.0, r))) + vec3(0.85, 0.9, 1.0) * thr * 0.35; }
      else if (v_k < 430.5) { // 430 a little dial of light (uv a unit disc): a borrowed second (v_q.z 0 hanging: a gold rim, a violet heart, twelve ticks that go dark one by one as v_q.y runs 0..1; 1 loosed: brighter, its ticks a blur), or 5 the bare core's halo (twelve rays of gold turning, a soft ring); v_q.x its hand's angle (radians, 0 up, clockwise)
        float md = v_q.z;
        if (md > 4.5) { float ray = pow(0.5 + 0.5 * cos(an * 12.0 + v_q.x * 2.0), 6.0), ring = exp(-sq((r - 0.72) / 0.04)); L = col * (ray * smoothstep(0.55, 0.7, r) * (1.0 - smoothstep(0.82, 1.0, r)) * 0.7 + ring * 0.6 + exp(-r * r * 6.0) * 0.25); }
        else { float rim = exp(-sq((r - 0.55) / 0.045)), heart = exp(-r * r * 9.0), ta = atan(u.x, -u.y), tk = fract(ta / 6.2832 * 12.0 + 0.5) - 0.5, kq = mod(floor(ta / 6.2832 * 12.0 + 0.5) + 12.0, 12.0), gone = md > 0.5 ? 0.0 : step(kq / 12.0, v_q.y - 0.001);
          float ticks = exp(-sq(tk / 0.12)) * exp(-sq((r - 0.78) / 0.05)) * (1.0 - gone), ha = v_q.x; vec2 hv = vec2(sin(ha), -cos(ha)); float hp = dot(u, hv), hq = abs(u.x * hv.y - u.y * hv.x), hand = exp(-sq(hq / 0.05)) * step(-0.08, hp) * (1.0 - smoothstep(0.38, 0.48, hp));
          L = mix(col, vec3(1.0, 0.86, 0.55), 0.7) * rim * 0.9 + col * heart * (0.55 + 0.35 * md) + mix(col, vec3(1.0), 0.6) * ticks * 0.8 + vec3(1.0) * hand * 0.9; L *= 1.0 - smoothstep(0.9, 1.0, r); } }
      else if (v_k < 431.5) { // 431 v_q.x 0..1 a path of light on the floor (uv.x -1 .. 1 along, uv.y across; v_q.z its length in its widths): a thread and fixed chevrons pointing along it, strengthening with v_q.x; or 2 + u a call's disc (uv a unit disc): stopped-clock light gathering in and turning, ticks round its rim
        if (v_q.x < 1.5) { float asp = max(v_q.z, 1.0), xu = u.x * 0.5 + 0.5, x = xu * asp, ay = abs(u.y), ends = smoothstep(0.0, 0.06, xu) * (1.0 - smoothstep(0.9, 1.0, xu));
          float cv = fract(x / 1.6), chev = exp(-sq((cv - 0.5 - ay * 0.45) / 0.06)) * (1.0 - smoothstep(0.55, 0.85, ay)), thr = exp(-sq(u.y / 0.08)) * 0.35;
          L = (mix(col, vec3(1.0), 0.35) * chev * 0.85 + col * thr) * ends * v_q.x; }
        else { float k = clamp(v_q.x - 2.0, 0.0, 1.0), ta = atan(u.x, -u.y) + tt * 0.6, tk = fract(ta / 6.2832 * 12.0 + 0.5) - 0.5, ring = exp(-sq((r - 0.86) / 0.05)), ticks = exp(-sq(tk / 0.1)) * exp(-sq((r - 0.72) / 0.06)), inn = exp(-sq((r - (1.0 - k) * 0.8) / 0.08));
          L = col * (ring * (0.25 + 0.5 * k) + ticks * 0.5 * k + inn * 0.45 + (1.0 - smoothstep(0.0, 0.9, r)) * 0.08 * k) * (1.0 - smoothstep(0.92, 1.0, r)); } }
      else if (v_k < 432.5) { // 432 Vaul's recorded mark (uv a unit disc): v_q.x 0..1 the tell (a ring of the hours' runes closing in, light pooling in the middle, v_q.z pips of light orbiting it: its order 1..3, no numeral), 1 + k the burst (a flash, a rim racing out, glass glints)
        float md = step(1.0, v_q.x), k = clamp(v_q.x - md, 0.0, 1.0), fade = 1.0 - smoothstep(0.9, 1.0, r);
        if (md < 0.5) { float rr = 1.0 - k * 0.55, rg = exp(-sq((r - rr * 0.82) / 0.035)) * (0.6 + 0.4 * step(0.5, fract(an * 3.82 + tt * 0.3))), outer = exp(-sq((r - 0.86) / 0.03)), pool = exp(-r * r * (6.0 - 3.0 * k));
          float pips = 0.0, np = floor(v_q.z + 0.5); for (int i = 0; i < 3; i++) { float fi = float(i); if (fi >= np) break; float pa = tt * 1.4 + fi * 6.2832 / max(np, 1.0); vec2 pd = u - 0.42 * vec2(cos(pa), sin(pa)); pips += exp(-dot(pd, pd) / 0.004); }
          L = (col * (rg * (0.35 + 0.5 * k) + outer * 0.35 + pool * (0.08 + 0.35 * k)) + vec3(1.0) * pips * 0.9) * fade; }
        else { float rim = exp(-sq((r - (0.2 + 0.75 * sqrt(1.0 - k))) / (0.06 + 0.1 * (1.0 - k)))) * k, fl = exp(-r * r * (2.0 + 10.0 * (1.0 - k))) * k * k * 1.4, gl2 = pow(n2(u * 18.0 + sd), 12.0) * k * 2.0;
          L = (mix(col, vec3(1.0), 0.6) * (fl + rim * 0.9) + vec3(1.0) * gl2) * fade; } }
      else if (v_k < 433.5) { // 433 Vaul's lane of light on the marble (uv.x -1 the source .. 1 the far end, uv.y across): v_q.x 0..1 the tell (a band of light thickening, facets glinting along it, light running out from the source, its edges lit), 1 + k the strike (a crest racing out, the band ablaze); v_q.z its length in its widths
        if (v_q.x > 1.99) { float kr = clamp(v_q.x - 2.0, 0.0, 1.0); L = (col * exp(-sq(u.y / 0.5)) * 0.42 + vec3(1.0) * exp(-sq(u.y / 0.16)) * 0.5) * kr * (1.0 - smoothstep(0.9, 1.0, abs(u.y))); }   // (2 + k: a stretch of a tentacle of light, its ends cut square to lie end to end with the next: laid over the marble)
        else {
        float md = step(1.0, v_q.x), k = clamp(v_q.x - md, 0.0, 1.0), asp = max(v_q.z, 1.0), xu = u.x * 0.5 + 0.5, x = xu * asp, ay = abs(u.y);
        float side = 1.0 - smoothstep(0.6, 0.98, ay), ends = smoothstep(0.0, 0.05, xu) * (1.0 - smoothstep(0.88, 1.0, xu)), rims = exp(-sq((ay - 0.82) / 0.07)), dm = abs(fract(x * 0.9) - 0.5) + ay * 0.45, fac = exp(-sq((dm - 0.38) / 0.04)) * side;
        if (md < 0.5) { float run = pow(0.5 + 0.5 * sin(x * 2.2 - tt * 9.0), 8.0); L = (col * side * (0.05 + 0.22 * k) + mix(col, vec3(1.0), 0.5) * (fac * 0.35 * k + rims * (0.2 + 0.5 * k) + run * side * 0.25 * k)) * ends; }
        else { float cr = exp(-sq((xu - (1.0 - k) * 1.1) / 0.06)) * side; L = (mix(col, vec3(1.0), 0.6) * cr * 1.2 + col * side * k * 0.55 + vec3(1.0) * fac * k * 0.4) * ends; } } }
      else if (v_k < 434.5) { // 434 the Sweep's arc (uv a unit disc about its apex): v_q.x 0..1 the tell (light filling the arc from the apex, arcs of light running out, its two edges lit), 1 + k the sweep (a blade of light swinging across it); v_q.y its middle angle, v_q.z its half spread
        float md = step(1.0, v_q.x), k = clamp(v_q.x - md, 0.0, 1.0), da = mod(an - v_q.y + 3.1416, 6.2832) - 3.1416, sp = max(v_q.z, 0.05), ins = 1.0 - smoothstep(sp - 0.06, sp, abs(da)), fade = (1.0 - smoothstep(0.88, 1.0, r)) * smoothstep(0.03, 0.12, r);
        float eg = exp(-sq((abs(da) - sp) * r / 0.03)) * step(r, 0.97);
        if (md < 0.5) { float arcs = pow(0.5 + 0.5 * sin(r * 22.0 - tt * 7.0), 6.0), fill = 1.0 - smoothstep(k * 1.05 - 0.1, k * 1.05, r); L = (col * ins * (0.06 + 0.25 * k) * fill + mix(col, vec3(1.0), 0.4) * (arcs * ins * 0.25 * k + eg * (0.3 + 0.6 * k))) * fade; }
        else { float bl = exp(-sq((da - sp * (1.0 - 2.0 * (1.0 - k))) / 0.12)) * ins; L = (mix(col, vec3(1.0), 0.6) * bl * 1.2 + col * ins * k * 0.35) * fade; } }
      else { // 435 a snare plate's or the Loom's ring of light (uv a unit disc): v_q.x its strength, v_q.z 0 a plate (an engraved silver ring and its clasps shimmering gold; v_q.y > 0.5 snared: gold threads drawn in across it), 1 the Loom's circle (a gold ring, light rising off it; v_q.y the weave 0..1: the ring filling with brighter gold round from the top)
        float k = clamp(v_q.x, 0.0, 1.2), fade = 1.0 - smoothstep(0.92, 1.0, r);
        if (v_q.z < 0.5) { float rings = exp(-sq((r - 0.82) / 0.03)) + 0.6 * exp(-sq((r - 0.55) / 0.025)) + 0.4 * exp(-sq((r - 0.3) / 0.025)), cl = 0.0; for (int i = 0; i < 4; i++) { float ca = 0.7854 + float(i) * 1.5708; vec2 cd = u - 0.82 * vec2(cos(ca), sin(ca)); cl += exp(-dot(cd, cd) / 0.006); }
          float sh = 0.6 + 0.4 * sin(an * 3.0 - tt * 2.0 + r * 8.0), thr = v_q.y > 0.5 ? pow(0.5 + 0.5 * sin(an * 6.0 + log(r + 0.05) * 6.0 - tt * 3.0), 10.0) * smoothstep(0.1, 0.4, r) * (1.0 - smoothstep(0.75, 0.85, r)) : 0.0;
          L = (col * rings * sh * 0.6 + mix(col, vec3(1.0), 0.5) * cl * 0.9 + mix(col, vec3(1.0), 0.3) * thr * 0.7) * k * fade; }
        else { float ta = mod(atan(u.x, -u.y) + 6.2832, 6.2832) / 6.2832, ring = exp(-sq((r - 0.86) / 0.04)), done = step(ta, v_q.y), rise = pow(0.5 + 0.5 * sin(an * 9.0 + tt * 2.0), 8.0) * exp(-sq((r - 0.86) / 0.09));
          L = (col * ring * (0.35 + 0.65 * done) + mix(col, vec3(1.0), 0.6) * ring * done * 0.5 + col * rise * 0.3 + col * (1.0 - smoothstep(0.0, 0.86, r)) * 0.05) * k * fade; } }
      if (v_k > 431.5) { float mx = max(max(L.r, L.g), L.b), a = clamp(mx * v_c.a * 1.5, 0.0, 0.88); vec3 tc = L / max(0.001, mx); gl_FragColor = vec4(mix(tc * 0.5, tc, smoothstep(0.6, 1.2, mx)) * a, a); return; } }   // (432..435 are laid over, not added: on the gallery's bright marble added light would not show, so they stain it, a deeper tint of their colour where they are strong)
    /*</SA-FX>*/
    /*<VT-FX kinds 446, 447 (v469 VT: 20z2a-vaul-gl.js, Vaul's three tentacles of light, each ONE strip: Q.lstrip). uv.x its length from the root (units), uv.y -1 .. 1 across; v_q.x its seed (+ 20: a gold tentacle, its thread violet; else violet, its thread gold), v_q.y the share of the way to its tip.
       446 its veil of colour, laid over: on the gallery's bright marble added light alone washes out to white, so this keeps its colour there (a clear saturated tint, never a grey: v463's stain of 433 darkened to half and read as grey arcs);
       447 its light, added: a white-hot core, pulses of light running down it to the tip, its colour round it, a soft bloom, a fine thread of the other colour twisting round it>*/
    else if (v_k > 445.5 && v_k < 447.5) { float s = u.y, ar = u.x, tt = u_t, gd = step(19.5, v_q.x), sd = v_q.x - gd * 20.0, fe = 1.0 - smoothstep(0.72, 1.0, abs(s));
      vec3 AC = gd > 0.5 ? vec3(0.66, 0.46, 1.0) : vec3(1.0, 0.82, 0.42); float ts = s - 0.14 * sin(ar * 1.1 - tt * 2.6 + sd), thr = exp(-ts * ts / 0.0016) * (0.5 + 0.5 * sin(ar * 0.7 + tt * 1.7 + sd));
      float pulse = pow(0.5 + 0.5 * sin(ar * 0.6 - tt * 3.4 + sd * 2.0), 10.0), flow = 0.82 + 0.18 * sin(ar * 1.8 - tt * 5.0 + sd);
      if (v_k < 446.5) { float a = v_c.a * (exp(-s * s / 0.08) * 0.8 + exp(-s * s / 0.3) * 0.12) * fe * pk; vec3 c = mix(col * flow, AC, thr * 0.5); gl_FragColor = vec4(c * a, a); return; }
      L = (col * (exp(-s * s / 0.09) * 0.42 * flow + exp(-s * s / 0.4) * 0.2 + exp(-s * s / 0.05) * pulse * 0.45) + vec3(1.0) * exp(-s * s / 0.006) * (0.8 + 0.7 * pulse) + AC * thr * 0.3) * fe; }
    /*</VT-FX>*/
    /*<SK-FX kinds 436..443 (v463 SK: 20z3a-khyros-gl.js, Khyros the Hound Beyond the Angles)>*/
    else if (v_k > 435.5 && v_k < 443.5) { float an = atan(u.y, u.x), tt = u_t, sd = v_q.y; vec3 SV = vec3(0.89, 0.92, 0.97), VO = vec3(0.56, 0.4, 1.0), GD = vec3(1.0, 0.82, 0.48);
      if (v_k < 436.5) { // 436 Angle Stalk's lane (uv.x -1 the alcove .. 1 where the head stops, uv.y across): v_q.x 0..1 the tell (chevrons of light running out of the corner along it, its rails lit, a front creeping out, a thread down its middle), 1 + k the lane burning out after the lunge (k 1 .. 0); v_q.y its seed + 100 x its place in the Hunt's order (that many beads of light at its middle); v_q.z its length in its widths
        float ord = floor(v_q.y / 100.0), sd2 = v_q.y - ord * 100.0, md = step(1.0, v_q.x), k = md > 0.5 ? clamp(v_q.x - 1.0, 0.0, 1.0) : clamp(v_q.x, 0.0, 1.0), asp = max(v_q.z, 1.0), xu = u.x * 0.5 + 0.5, x = xu * asp, ay = abs(u.y);
        float side = 1.0 - smoothstep(0.6, 1.0, ay), ends = smoothstep(0.0, 0.05, xu) * (1.0 - smoothstep(0.9, 1.0, xu)), rails = exp(-sq((ay - 0.8) / 0.06)) * (1.0 - smoothstep(0.92, 1.0, ay)), thread = exp(-sq(u.y / 0.07));
        float ch = fract(x * 0.55 - ay * 0.45 - tt * (1.2 + 1.6 * k)), chev = exp(-sq((ch - 0.5) / 0.07)) * side, grain = 0.6 + 0.4 * n2(vec2(x * 2.0 - tt * 2.0, u.y * 3.0) + sd2);
        if (md < 0.5) { float front = 1.0 - smoothstep(k * 1.12 - 0.1, k * 1.12, xu);
          L = (col * (side * 0.05 * grain + rails * (0.22 + 0.4 * k) + chev * (0.16 + 0.36 * k)) + mix(col, vec3(1.0), 0.55) * thread * k * k * 0.7) * front * ends;
          if (ord > 0.5) { float bx = (xu - 0.5) * asp, by = u.y * 0.5; for (int i = 0; i < 3; i++) { float fi = float(i); if (fi > ord - 0.5) break; float d = abs(bx - (fi - (ord - 1.0) * 0.5) * 0.9) + abs(by); L += mix(col, vec3(1.0), 0.6) * (smoothstep(0.2, 0.13, d) * 0.95 + exp(-d * d * 18.0) * 0.35) * (0.6 + 0.4 * k); } } }
        else L = (mix(col, vec3(1.0), 0.5) * thread * 0.8 + col * side * (0.18 + 0.4 * grain) + col * chev * 0.3) * k * ends; }
      else if (v_k < 437.5) { // 437 a lit alcove (uv a unit disc round the alcove's mouth): v_q.x the corner (0..3: -x-y, +x-y, +x+y, -x+y), its strength in the alpha: violet welling out of the corner on slow swirls, rays from it, the angle's bracket burning (pulsing fast)
        float ci = floor(v_q.x + 0.5); vec2 sg = vec2(ci > 0.5 && ci < 2.5 ? 1.0 : -1.0, ci > 1.5 ? 1.0 : -1.0), w = u * sg, A = vec2(0.06), dc = w - vec2(0.42);
        float hz = exp(-dot(dc, dc) * 4.5) * (0.55 + 0.45 * fbm(vec2(atan(dc.y, dc.x) * 2.0 + tt * 0.6, length(dc) * 4.0 - tt * 0.9) + sd));
        float ra = atan(-dc.y, -dc.x), rays = pow(0.5 + 0.5 * sin(ra * 9.0 + sd + 2.0 * n2(vec2(ra * 3.0, tt * 0.5))), 6.0) * smoothstep(0.0, 0.3, length(dc)) * exp(-length(dc) * 2.2);
        vec2 p1 = w - A; float ux2 = clamp(-p1.x, 0.0, 0.46), uy2 = clamp(-p1.y, 0.0, 0.46), d1 = length(vec2(p1.x + ux2, p1.y)), d2 = length(vec2(p1.x, p1.y + uy2)), br = exp(-sq(min(d1, d2) / 0.022)), pul = 0.75 + 0.25 * sin(tt * 14.0);
        L = (col * (hz * 0.55 + rays * 0.3) + mix(col, vec3(1.0), 0.5) * br * pul * 0.9) * (1.0 - smoothstep(0.82, 1.0, r)); }
      else if (v_k < 438.5) { // 438 the sanctuary's ring (uv a unit disc, the silver at 0.943): v_q.x its hold (silver shimmer, motes running round), v_q.y stolen (violet dashes running round it, bars of light across the sanctuary), v_q.z gold (an echo holds the plate)
        float sk = clamp(v_q.x, 0.0, 1.0), ck = clamp(v_q.y, 0.0, 1.0), gk = clamp(v_q.z, 0.0, 1.0), band = exp(-sq((r - 0.943) / 0.03)), halo = exp(-sq((r - 0.943) / 0.09)), ins = 1.0 - smoothstep(0.86, 0.9, r);
        float sh = 0.55 + 0.45 * sin(an * 24.0 + tt * 1.5 + 3.0 * n2(vec2(an * 4.0, tt * 0.3))), bp = pow(0.5 + 0.5 * cos(6.0 * (an - tt * 0.3)), 40.0);
        L = SV * (band * (0.2 + 0.28 * sh) + halo * 0.12 + band * bp * 1.1) * sk;
        if (ck > 0.01) { float f = fract(an * 1.9099 - tt * 0.4), dash = smoothstep(0.3, 0.38, f) * (1.0 - smoothstep(0.62, 0.7, f)), bars = exp(-sq((fract(u.x * 1.75 + 0.5) - 0.5) / 0.035)) * ins * (0.7 + 0.3 * sin(tt * 3.0 + u.y * 4.0));
          L += VO * (band * (0.3 + 0.95 * dash) + halo * 0.14 + bars * 0.2) * ck; }
        if (gk > 0.01) L += GD * (band * 0.9 + halo * 0.35 + ins * 0.05 * (0.6 + 0.4 * n2(u * 4.0 + tt))) * gk;
        L *= 1.0 - smoothstep(0.985, 1.0, r); }
      else if (v_k < 439.5) { // 439 Angled Jaw's cone (uv.x along its axis from the jaw, a unit disc): v_q.x 0..1 the tell (its sides lit, teeth of light along them, streaks drawn in toward the jaw, its far edge), 1..2 the bite (a crescent slash sweeping out, dying); v_q.z its half-spread (radians)
        float sp = max(v_q.z, 0.05), pg = v_q.x, tl = clamp(pg, 0.0, 1.0), af = clamp(pg - 1.0, 0.0, 1.0), aa = abs(an), inC = 1.0 - smoothstep(sp - 0.03, sp + 0.01, aa), fade = (1.0 - smoothstep(0.95, 1.0, r)) * smoothstep(0.05, 0.22, r);
        float tooth = fract(r * 7.0 - tt * 0.8), edgeA = sp - 0.1 * (1.0 - abs(tooth * 2.0 - 1.0)) * smoothstep(0.2, 0.4, r), sides = exp(-sq((aa - edgeA) / 0.018)) * step(aa, sp + 0.02), arc = exp(-sq((r - 0.97) / 0.025)) * inC;
        float str = pow(0.5 + 0.5 * sin(an * 40.0 + 3.0 * n2(vec2(an * 9.0, r * 3.0 + tt * 3.0) + sd)), 5.0) * inC * smoothstep(1.0 - tl, 1.0 - tl + 0.25, 1.0 - r * 0.9);
        if (pg <= 1.0) L = (col * (inC * 0.04 + str * (0.12 + 0.28 * tl) + arc * 0.4 * tl) + mix(col, vec3(1.0), 0.5) * sides * (0.35 + 0.5 * tl)) * fade;
        else { float cr = exp(-sq((r - (0.4 + 0.5 * af)) / (0.05 + 0.05 * af))) * inC; L = (mix(col, vec3(1.0), 0.6) * cr * 1.2 + col * inC * 0.15) * (1.0 - af) * fade; } }
      else if (v_k < 440.5) { // 440 where a spearhead falls (uv a unit disc, its ring at 0.87): v_q.x 0..1 the tell (an angle-sigil: a diamond of light closing in, four chevrons at the axes drawn inward, the middle brightening), 1..2 the strike (a flash, four cracks of light along the diagonals, a rim spreading)
        float pg = v_q.x, tl = clamp(pg, 0.0, 1.0), af = clamp(pg - 1.0, 0.0, 1.0), fade = 1.0 - smoothstep(0.92, 1.0, r), dm = abs(u.x) + abs(u.y), oc = exp(-sq((r - 0.87) / 0.022)), mid = exp(-r * r * 14.0);
        float am = abs(mod(an + 0.7854, 1.5708) - 0.7854), chq = fract(r * 2.2 + am * 1.4 + tt * 1.6), chev = exp(-sq((chq - 0.5) / 0.08)) * exp(-sq(am / 0.35)) * smoothstep(0.2, 0.4, r) * (1.0 - smoothstep(0.8, 0.9, r));
        if (pg <= 1.0) { float dia = exp(-sq((dm - (1.05 - 0.5 * tl)) / 0.028)); L = (col * (oc * (0.25 + 0.35 * tl) + chev * (0.12 + 0.25 * tl) + mid * tl * 0.5) + mix(col, vec3(1.0), 0.45) * dia * (0.35 + 0.55 * tl)) * fade; }
        else { float ad = abs(mod(an, 1.5708) - 0.7854) * r, crk = exp(-sq(ad / 0.025)) * (1.0 - smoothstep(0.3 + 0.6 * af, 0.4 + 0.6 * af, r)), rim = exp(-sq((r - (0.25 + 0.6 * sqrt(af))) / (0.05 + 0.08 * af)));
          L = (mix(col, vec3(1.0), 0.6) * (exp(-r * r * (2.0 + 10.0 * af)) * 1.4 + rim * 0.8) + col * crk * 0.9) * (1.0 - af) * fade; } }
      else if (v_k < 441.5) { // 441 a mark of the past (uv a unit disc): a ghost-ring of eight angles where the pet stood, a haze drifting in it, v_q.z beads of light over it (its place in the Hunt's order); v_q.x its strength
        float k = clamp(v_q.x, 0.0, 1.2), n = v_q.z, dO = max(max(abs(u.x), abs(u.y)), (abs(u.x) + abs(u.y)) * 0.7071), ro = exp(-sq((dO - 0.7) / 0.03)), ri = exp(-sq((dO - 0.52) / 0.02)) * (0.5 + 0.5 * step(0.5, fract(an * 2.546 + tt * 0.5)));
        float hz = (1.0 - smoothstep(0.3, 0.72, dO)) * (0.4 + 0.6 * fbm(u * 2.5 + vec2(sd, tt * 0.4))), bd = 0.0;
        for (int i = 0; i < 3; i++) { float fi = float(i); if (fi > n - 0.5) break; float d = abs(u.x - (fi - (n - 1.0) * 0.5) * 0.26) + abs(u.y + 0.9) * 0.8; bd += smoothstep(0.1, 0.06, d) + exp(-d * d * 60.0) * 0.4; }
        L = (col * (ro * 0.6 + ri * 0.25 + hz * 0.1) * k + mix(col, vec3(1.0), 0.6) * bd * 0.9) * (1.0 - smoothstep(0.96, 1.0, r)); }
      else if (v_k < 442.5) { // 442 gold light (uv a unit disc): v_q.z 0 a sigil on the stone (rings, an hourglass, motes rising; v_q.x its strength), 1 a ring running out (from the top, clockwise: v_q.x the share left; a bright bead at its end)
        float md = v_q.z, k = clamp(v_q.x, 0.0, 1.0);
        if (md < 0.5) { float rg2 = exp(-sq((r - 0.92) / 0.03)) + 0.7 * exp(-sq((r - 0.62) / 0.02)), ay = abs(u.y), hg = (1.0 - smoothstep(0.0, 0.03, abs(abs(u.x) - 0.32 * ay / 0.45))) * step(ay, 0.45), mo = pow(n2(vec2(u.x * 9.0 + sd, u.y * 6.0 + tt * 1.5)), 8.0) * 3.0;
          L = col * (rg2 * 0.5 + hg * 0.6 + mo * 0.3 + exp(-r * r * 3.0) * 0.2) * k * (0.8 + 0.2 * sin(tt * 4.0)) * (1.0 - smoothstep(0.96, 1.0, r)); }
        else { float a01 = fract(atan(u.x, -u.y) / 6.2832 + 1.0), on = 1.0 - smoothstep(k - 0.004, k, a01), band = exp(-sq((r - 0.94) / 0.035)), hd = exp(-sq((a01 - k) * 30.0)) * band;
          L = col * band * (on * 0.85 + 0.1) + mix(col, vec3(1.0), 0.6) * hd * step(0.01, k) * 1.2; } }
      else { // 443 the lunge's wake (uv.x -1 the alcove .. 1 the head, uv.y across): a violet body streaming, a white core, flecks of light flung back; v_q.x its strength, v_q.z its length in its widths
        float k = clamp(v_q.x, 0.0, 1.0), asp = max(v_q.z, 1.0), xu = u.x * 0.5 + 0.5, x = xu * asp, ay = abs(u.y), side = 1.0 - smoothstep(0.55, 1.0, ay);
        float st = n2(vec2(x * 0.7 - tt * 7.0, u.y * 5.0) + sd), core = exp(-sq(u.y / 0.12)), body = exp(-sq(u.y / 0.45)), fl = step(0.94, h1(floor(vec2(x * 3.0 - tt * 11.0, u.y * 7.0)) + sd)) * side;
        L = (vec3(1.0) * core * 0.55 + col * body * (0.25 + 0.55 * st) + mix(col, vec3(1.0), 0.5) * fl * 0.6) * k * (0.15 + 0.85 * xu * xu) * (1.0 - smoothstep(0.92, 1.0, xu)) * side; } }
    /*</SK-FX>*/
    /*<AB-FX kinds 540..559 (v470 AB: 20z4a/20z5a/20z6a, the Pale Aurora's bosses: Thul, Nivora, Ahuul). All added light, feathered, never a hard edge or a number.
      540 a disc (uv a unit disc): v_q.x 0..1 the tell (rime ferns creeping in from the rim in six arms, a soft frost rising, a ring closing in, the middle brightening), 1..2 the strike (a flash, six cracks of light, a rim spreading, dying); v_q.z its mode (0 frost, 1 a hail patch: stones' glints falling through it, 2 a mote's ring, 3 a shadow-mark of aurora green);
      541 a lane (uv.x -1 its start .. 1 its end, uv.y across): v_q.x 0..1 the tell (frost chevrons flowing along it, its rails lit, a front creeping out), 1..2 the strike; v_q.y its seed + 100 x its place in an order (beads of light at its middle); v_q.z its length in its widths;
      542 a fan (uv a unit disc, its axis +x): v_q.x as 540; v_q.z its half-spread; 543 a ring with up to two gaps (uv a unit disc): v_q.x the tell + 10 x round(100 x its inner radius), v_q.y / v_q.z a gap's angle + 10 x round(100 x its half-width) (the gaps lit green: safe);
      544 the ice wave going out (uv a unit disc, its crest at 0.9): v_q.x its strength, v_q.y v_q.z its gaps (as 543); 545 a lee (uv.x across the windbreak's shadow, uv.y -1 the windbreak .. 1 its far end): v_q.x its strength, soft green with motes drifting into it;
      546 wind (uv.x -1 .. 1 down the wind, uv.y across): v_q.x its strength, v_q.z its length in its widths: long streaks of frost blown along it; 547 a glow ring of warning round a thing about to break (uv a unit disc): v_q.x its strength (cold white, motes rising, never red);
      548 cracks of light in the ice (uv a unit disc): v_q.x its strength, v_q.y its seed; 549 an aurora curtain (uv.x -1 .. 1 along, uv.y -1 its foot .. 1 its top): v_q.x its strength, v_q.z its length in its heights: folds of green-violet light rising, rippling>*/
    else if (v_k > 539.5 && v_k < 549.5) { float tt = u_t, an = atan(u.y, u.x), sd = v_q.y; vec3 W1 = vec3(1.0), GN = vec3(0.47, 0.84, 0.7), GH = vec3(0.72, 0.96, 0.85), IC = vec3(0.81, 0.91, 0.96);
      if (v_k < 540.5) { float pg = v_q.x, tl = clamp(pg, 0.0, 1.0), af = clamp(pg - 1.0, 0.0, 1.0), md = floor(v_q.z + 0.5), fade = 1.0 - smoothstep(0.86, 1.0, r);
        float a6 = abs(fract(an / 6.2832 * 6.0 + 0.5) - 0.5) / 6.0 * 6.2832 * r, fern = exp(-sq(a6 / 0.02)) * smoothstep(1.0 - tl * 0.75 - 0.05, 1.0 - tl * 0.75, r) * smoothstep(0.98, 0.85, r);
        float br = abs(fract(r * 7.0 - 0.15) - 0.5), twig = exp(-sq((a6 - (0.5 - br) * 0.12) / 0.014)) * smoothstep(1.0 - tl * 0.75, 1.0, r) * smoothstep(0.98, 0.8, r) * step(0.15, r);
        float rim = exp(-sq((r - 0.9) / 0.07)), close = exp(-sq((r - max(0.04, 1.0 - tl) * 0.9) / 0.04)) * step(0.02, 1.0 - tl), frost = (0.5 + 0.5 * fbm(u * 3.0 + sd)) * smoothstep(1.0, 0.2, r);
        if (pg <= 1.0) { L = col * (rim * (0.18 + 0.35 * tl) + frost * (0.05 + 0.16 * tl) + (fern + twig * 0.6) * (0.25 + 0.4 * tl)) + mix(col, W1, 0.5) * close * (0.25 + 0.5 * tl) + W1 * exp(-r * r * 18.0) * tl * tl * 0.35;
          if (md > 0.5 && md < 1.5) { vec2 g = u * 4.0 + vec2(0.0, -tt * 3.0); vec2 ci = floor(g); float hh = h1(ci + sd), fy = fract(g.y), dx = fract(g.x) - 0.5; L += W1 * step(0.72, hh) * exp(-sq(dx / 0.06)) * smoothstep(0.0, 0.5, fy) * smoothstep(1.0, 0.6, fy) * (0.25 + 0.5 * tl) * smoothstep(1.0, 0.7, r); }
          if (md > 1.5 && md < 2.5) L *= 0.8;
          if (md > 2.5) L = mix(L, GH * (rim * 0.4 + frost * 0.2 * tl) + GN * close * 0.6, 0.6); }
        else { float ad = abs(fract(an / 6.2832 * 6.0 + 0.25 + h1(vec2(sd, 1.0)) * 0.2) - 0.5) / 6.0 * 6.2832 * r, crk = exp(-sq(ad / 0.025)) * (1.0 - smoothstep(0.3 + 0.6 * af, 0.4 + 0.6 * af, r)), sp = exp(-sq((r - (0.25 + 0.65 * sqrt(af))) / (0.05 + 0.08 * af)));
          L = (mix(col, W1, 0.6) * (exp(-r * r * (2.0 + 10.0 * af)) * 1.3 + sp * 0.8) + col * crk * 0.9) * (1.0 - af); }
        L *= fade; }
      else if (v_k < 541.5) { float ord = floor(v_q.y / 100.0), sd2 = v_q.y - ord * 100.0, pg = v_q.x, md = step(1.0, pg), k = md > 0.5 ? clamp(2.0 - pg, 0.0, 1.0) : clamp(pg, 0.0, 1.0), asp = max(v_q.z, 1.0), xu = u.x * 0.5 + 0.5, x = xu * asp, ay = abs(u.y);
        float side = 1.0 - smoothstep(0.55, 1.0, ay), ends = smoothstep(0.0, 0.06, xu) * (1.0 - smoothstep(0.88, 1.0, xu)), rails = exp(-sq((ay - 0.78) / 0.09)) * (1.0 - smoothstep(0.9, 1.0, ay)), thread = exp(-sq(u.y / 0.08));
        float ch = fract(x * 0.6 - ay * 0.5 - tt * (1.0 + 1.6 * k)), chev = exp(-sq((ch - 0.5) / 0.08)) * side, grain = 0.55 + 0.45 * n2(vec2(x * 2.0 - tt * 2.0, u.y * 3.0) + sd2);
        if (md < 0.5) { float front = 1.0 - smoothstep(k * 1.1 - 0.12, k * 1.1, xu);
          L = (col * (side * 0.06 * grain + rails * (0.2 + 0.36 * k) + chev * (0.14 + 0.34 * k)) + mix(col, W1, 0.55) * thread * k * k * 0.6) * front * ends;
          if (ord > 0.5) { float bx = (xu - 0.5) * asp, by = u.y * 0.5; for (int i = 0; i < 3; i++) { float fi = float(i); if (fi > ord - 0.5) break; float d = length(vec2(bx - (fi - (ord - 1.0) * 0.5) * 0.9, by)); L += mix(col, W1, 0.6) * (smoothstep(0.17, 0.1, d) * 0.9 + exp(-d * d * 18.0) * 0.35) * (0.6 + 0.4 * k); } } }
        else L = (mix(col, W1, 0.5) * thread * 0.8 + col * side * (0.16 + 0.35 * grain) + col * chev * 0.3) * k * ends; }
      else if (v_k < 542.5) { float sp = max(v_q.z, 0.05), pg = v_q.x, tl = clamp(pg, 0.0, 1.0), af = clamp(pg - 1.0, 0.0, 1.0), aa = abs(an), inC = 1.0 - smoothstep(sp - 0.06, sp + 0.02, aa), fade = (1.0 - smoothstep(0.9, 1.0, r)) * smoothstep(0.04, 0.2, r);
        float sides = exp(-sq((aa - sp) / 0.035)) * step(aa, sp + 0.08), arc = exp(-sq((r - 0.94) / 0.04)) * inC, sw = fract(r * 4.0 - tt * (0.8 + 1.4 * tl)), arcs = exp(-sq((sw - 0.5) / 0.1)) * inC * smoothstep(1.0 - tl * 1.1, 1.0 - tl * 1.1 + 0.2, 1.0 - r);
        float str = pow(0.5 + 0.5 * sin(an * 30.0 + 3.0 * n2(vec2(an * 8.0, r * 3.0 - tt * 2.0) + sd)), 5.0) * inC;
        if (pg <= 1.0) L = (col * (inC * 0.05 + arcs * (0.14 + 0.3 * tl) + str * 0.08 * tl + arc * 0.35 * tl) + mix(col, W1, 0.5) * sides * (0.3 + 0.45 * tl)) * fade;
        else { float cr = exp(-sq((r - (0.35 + 0.55 * af)) / (0.06 + 0.05 * af))) * inC; L = (mix(col, W1, 0.6) * cr * 1.2 + col * inC * 0.14) * (1.0 - af) * fade; } }
      else if (v_k < 544.5) { float md = step(543.5, v_k), q0 = v_q.x, ri = md > 0.5 ? 0.0 : floor(q0 / 10.0) / 100.0, pg = md > 0.5 ? clamp(q0, 0.0, 1.5) : q0 - floor(q0 / 10.0) * 10.0, tl = clamp(pg, 0.0, 1.0);
        float g0a = v_q.y - floor(v_q.y / 10.0) * 10.0, g0w = floor(v_q.y / 10.0) / 100.0, g1a = v_q.z - floor(v_q.z / 10.0) * 10.0, g1w = floor(v_q.z / 10.0) / 100.0;
        float d0 = abs(mod(an - g0a + 9.4248, 6.2832) - 3.1416), d1 = abs(mod(an - g1a + 9.4248, 6.2832) - 3.1416), gap = max(1.0 - smoothstep(g0w - 0.05, g0w + 0.03, d0), 1.0 - smoothstep(g1w - 0.05, g1w + 0.03, d1)), solid = 1.0 - gap;
        if (md < 0.5) { float band = smoothstep(ri - 0.02, ri + 0.06, r) * (1.0 - smoothstep(0.9, 1.0, r)), crest = exp(-sq((r - 0.93) / 0.05)), fr = 0.5 + 0.5 * fbm(vec2(an * 6.0, r * 5.0) + sd);
          float a12 = abs(fract(an / 6.2832 * 36.0) - 0.5), spk = exp(-sq(a12 / 0.08)) * smoothstep(0.75, 0.93, r) * (1.0 - smoothstep(0.93, 0.99, r)), run = fract(r * 3.0 - tt * (0.6 + tl));
          L = col * (band * (0.04 + 0.1 * tl) * fr + crest * (0.2 + 0.45 * tl) + spk * (0.25 + 0.45 * tl) + exp(-sq((run - 0.5) / 0.1)) * band * 0.12 * tl) * solid + GN * gap * (band * (0.12 + 0.18 * tl) + crest * 0.5) + GH * gap * exp(-sq((r - (ri + 0.9) * 0.5) / 0.12)) * (0.25 + 0.3 * sin(tt * 4.0) * 0.5); }
        else { float crest = exp(-sq((r - 0.9) / 0.035)), wake = exp(-sq((r - 0.8) / 0.09)) * step(r, 0.9), a12 = abs(fract(an / 6.2832 * 48.0 + h1(vec2(floor(an / 6.2832 * 48.0), sd)) * 0.3) - 0.5), spk = exp(-sq(a12 / 0.1)) * exp(-sq((r - 0.88) / 0.05));
          L = (mix(col, W1, 0.55) * crest * 1.1 + col * (wake * 0.35 + spk * 0.9)) * solid * tl + GN * gap * (crest * 0.7 + wake * 0.3) * tl; }
        L *= 1.0 - smoothstep(0.97, 1.0, r); }
      else if (v_k < 545.5) { float k = clamp(v_q.x, 0.0, 1.5), ax = abs(u.x), sideF = 1.0 - smoothstep(0.6, 1.0, ax), endF = smoothstep(-1.0, -0.8, u.y) * (1.0 - smoothstep(0.55, 1.0, u.y)), mo = fract(u.y * 1.4 - tt * 0.35 + h1(vec2(floor(u.x * 5.0), 3.0)));
        float mote = exp(-sq((fract(u.x * 5.0) - 0.5) / 0.12)) * exp(-sq((mo - 0.5) / 0.08)), edgeG = exp(-sq((ax - 0.78) / 0.12)) * endF;
        L = (GN * sideF * endF * (0.16 + 0.06 * sin(tt * 4.0)) + GH * edgeG * 0.22 + W1 * mote * sideF * endF * 0.22) * k; }
      else if (v_k < 546.5) { float k = clamp(v_q.x, 0.0, 1.5), asp = max(v_q.z, 1.0), x = (u.x * 0.5 + 0.5) * asp, ay = abs(u.y), side = 1.0 - smoothstep(0.5, 1.0, ay), ends = smoothstep(-1.0, -0.85, u.x) * (1.0 - smoothstep(0.7, 1.0, u.x));
        float lane = floor(u.y * 6.0 + 6.0), ph = h1(vec2(lane, sd)), sx = fract(x * 0.35 - tt * (1.6 + ph) + ph * 3.0), streak = smoothstep(0.0, 0.5, sx) * (1.0 - smoothstep(0.5, 0.62, sx)) * exp(-sq((fract(u.y * 6.0 + 6.0) - 0.5) / 0.16)) * step(0.35, ph);
        L = (col * (side * 0.05 * (0.6 + 0.4 * n2(vec2(x * 0.8 - tt * 2.0, u.y * 2.0))) + streak * 0.45) + W1 * streak * pow(sx, 3.0) * 0.4) * ends * k; }
      else if (v_k < 547.5) { float k = clamp(v_q.x, 0.0, 1.5), ring = exp(-sq((r - 0.78) / 0.07)), halo = exp(-sq((r - 0.78) / 0.2)), sh = 0.6 + 0.4 * sin(an * 9.0 - tt * 3.0 + 2.0 * n2(vec2(an * 3.0, tt))), mo = fract(r * 2.0 - tt * 0.6), mote = exp(-sq((mo - 0.5) / 0.07)) * pow(0.5 + 0.5 * sin(an * 14.0 + sd), 8.0);
        L = (mix(col, W1, 0.5) * ring * sh * 0.6 + col * halo * 0.18 + W1 * mote * 0.3 * (1.0 - smoothstep(0.7, 1.0, r))) * k * (1.0 - smoothstep(0.95, 1.0, r)) * (0.75 + 0.25 * sin(tt * 7.0)); }
      else if (v_k < 548.5) { float k = clamp(v_q.x, 0.0, 1.5), n7 = 7.0, a7 = fract(an / 6.2832 * n7 + h1(vec2(sd, 2.0))), ci = floor(an / 6.2832 * n7 + h1(vec2(sd, 2.0))), wob = (n2(vec2(r * 6.0, ci + sd)) - 0.5) * 0.35, d = abs(a7 - 0.5 - wob) / n7 * 6.2832 * r;
        float crk = exp(-sq(d / 0.02)) * smoothstep(0.98, 0.5 + 0.35 * h1(vec2(ci, sd + 4.0)), r), hole = exp(-r * r * 30.0);
        L = (mix(col, W1, 0.5) * crk * 0.8 + col * exp(-sq(d / 0.07)) * 0.15 * smoothstep(1.0, 0.3, r) + W1 * hole * 0.5) * k; }
      else { float k = clamp(v_q.x, 0.0, 1.5), asp = max(v_q.z, 1.0), x = (u.x * 0.5 + 0.5) * asp, y = u.y * 0.5 + 0.5, fold = 0.5 + 0.5 * sin(x * 3.0 + sin(x * 1.3 + tt * 0.6) * 2.0 + tt * 0.8), ray = pow(0.5 + 0.5 * sin(x * 22.0 + fbm(vec2(x * 2.0, tt * 0.3)) * 4.0), 3.0);
        vec3 cc = mix(GN, vec3(0.55, 0.42, 0.95), smoothstep(0.35, 1.0, y)); float body = smoothstep(0.0, 0.15, y) * (1.0 - smoothstep(0.55 + 0.3 * fold, 1.0, y)), foot = exp(-sq((y - 0.08) / 0.06));
        L = (cc * body * (0.18 + 0.32 * ray) * (0.6 + 0.4 * fold) + GH * foot * 0.4) * k * smoothstep(-1.0, -0.8, u.x) * (1.0 - smoothstep(0.8, 1.0, u.x)); } }
    /* (AB-FX, Nivora's and Ahuul's) 550 the frozen rim (uv a unit disc): v_q.x on (0 the warning, 1 the wind come) + 0.999 x its growth + 10 x round(100 x the band's inner radius); v_q.y the wind's angle, v_q.z the band's half-angle: a band of frost along the rim, icicles of light growing inward, motes;
       551 the sweep's half (uv.x -1 the summit's middle line .. 1 its rim, uv.y -1 north .. 1 south; the half-oval inside): v_q.y 0 the tell (frost over it, chevrons running south the way the fin comes, the middle line lit; v_q.x 0..1), 1 the wave of snow (its crest at uv.y = v_q.x);
       552 the breath's frost crust (uv the summit's oval): v_q.x its front (uv.y), v_q.y the warm bubble's x + 5 (0 none), v_q.z its y and radius (1000 x round(100 x (y + 2)) + round(1000 x r), r in the oval's half-widths, the oval 18 x 13) */
    else if (v_k > 549.5 && v_k < 552.5) { float tt = u_t, an = atan(u.y, u.x); vec3 W1 = vec3(1.0), GN = vec3(0.47, 0.84, 0.7), DB = vec3(0.24, 0.47, 0.69);
      if (v_k < 550.5) { float q0 = v_q.x, ri = floor(q0 / 10.0) / 100.0, rest = q0 - floor(q0 / 10.0) * 10.0, on = floor(rest), k = fract(rest), da = abs(mod(an - v_q.y + 9.4248, 6.2832) - 3.1416), win = 1.0 - smoothstep(v_q.z - 0.15, v_q.z + 0.05, da);
        float band = smoothstep(ri - 0.03, ri + 0.04, r) * (1.0 - smoothstep(0.95, 1.0, r)), inner = exp(-sq((r - ri) / 0.025)), ic = abs(fract(an * 18.0 + 0.3 * sin(an * 7.0)) - 0.5), lenI = (0.35 + 0.65 * h1(vec2(floor(an * 18.0), 3.0))) * 0.09 * k;
        float icic = exp(-sq(ic / max(0.003, 0.12 * (1.0 - (ri - r) / max(0.01, lenI))))) * step(ri - lenI, r) * step(r, ri + 0.01), mo = pow(n2(vec2(an * 30.0, r * 20.0 - tt * 2.0)), 6.0) * band;
        L = (col * band * (0.1 + 0.18 * on + 0.06 * sin(tt * 8.0) * (1.0 - on)) * (0.7 + 0.3 * fbm(vec2(an * 8.0, r * 12.0))) + mix(col, W1, 0.5) * inner * (0.3 + 0.45 * on) + W1 * icic * (0.5 + 0.4 * on) + W1 * mo * 0.5) * win; }
      else if (v_k < 551.5) { float xn = u.x * 0.5 + 0.5, yn = u.y, el = xn * xn + yn * yn, ins = 1.0 - smoothstep(0.92, 1.0, el), md = v_q.y;
        if (md < 0.5) { float tl = clamp(v_q.x, 0.0, 1.0), cy = fract(yn * 1.6 - xn * 0.0 - tt * 1.2), vx = abs(fract(xn * 2.6) - 0.5), ch = exp(-sq((cy - 0.5 + vx * 0.5) / 0.05)) * smoothstep(0.08, 0.2, xn), mid = exp(-sq(xn / 0.03));
          L = (mix(DB, col, 0.5) * (0.1 + 0.22 * tl) * (0.7 + 0.3 * fbm(u * 3.0 + tt * 0.2)) + col * ch * (0.18 + 0.3 * tl) + mix(col, W1, 0.6) * mid * (0.3 + 0.4 * tl) * (0.7 + 0.3 * sin(tt * 10.0))) * ins; }
        else { float yc = v_q.x, d = yn - yc, crest = exp(-sq(d / 0.05)), trail = smoothstep(-0.45, 0.0, d) * step(d, 0.02); L = (W1 * crest * 0.9 + col * trail * 0.35 * (0.6 + 0.4 * fbm(vec2(u.x * 6.0, yn * 8.0 - tt * 4.0)))) * ins; } }
      else { float el = u.x * u.x + u.y * u.y, ins = 1.0 - smoothstep(0.93, 1.0, el), front = v_q.x, behind = 1.0 - smoothstep(front - 0.02, front + 0.02, u.y), edgeB = exp(-sq((u.y - front + 0.08) / 0.09));
        float bx = v_q.y - 5.0, byq = floor(v_q.z / 1000.0), br = (v_q.z - byq * 1000.0) / 1000.0, by = byq / 100.0 - 2.0, hole = v_q.y > 0.5 ? smoothstep(0.9, 1.05, length(vec2((u.x - bx) / max(0.01, br), (u.y - by) / max(0.01, br * 1.385)))) : 1.0;
        vec2 g = u * vec2(9.0, 7.0); vec2 ci = floor(g), f = fract(g) - 0.5; float hh = h1(ci + 2.0), fa = atan(f.y, f.x), fl = exp(-sq(abs(fract(fa / 1.0472 + 0.5) - 0.5) * length(f) / 0.03)) * smoothstep(0.32, 0.05, length(f)) * step(0.55, hh);
        L = (mix(DB, col, 0.55) * 0.2 * (0.7 + 0.3 * fbm(u * 4.0)) + col * fl * 0.5 * (0.7 + 0.3 * sin(tt * 2.0 + hh * 9.0)) + mix(col, W1, 0.4) * edgeB * 0.45) * behind * ins * hole; } }
    /* (v470c AB) 553 ice dust and wind swirling (uv a unit disc, squashed to the floor by the quad): two spiral arms of blown snow turning, glints of dust caught in them; v_q.x its strength, v_q.y its seed */
    else if (v_k > 552.5 && v_k < 553.5) { float k = clamp(v_q.x, 0.0, 1.5), sd = v_q.y, an = atan(u.y, u.x), sp = an + log(r + 0.05) * 2.4 - u_t * (1.1 + 0.4 * h1(vec2(sd, 1.0))) + sd, arm = pow(0.5 + 0.5 * cos(sp * 2.0), 10.0), ring = smoothstep(0.12, 0.4, r) * (1.0 - smoothstep(0.72, 1.0, r));
      vec2 g = vec2(sp * 6.0, r * 14.0); float dust = step(0.93, h1(floor(g) + sd)) * exp(-sq((fract(g.y) - 0.5) / 0.18)) * arm;
      L = (col * arm * ring * 0.45 * (0.6 + 0.4 * n2(vec2(sp * 3.0, r * 6.0))) + vec3(1.0) * dust * ring * 0.9) * k; }
    /*</AB-FX>*/
    /*<YB-FX kinds 600..619 (v472 YB: 20z7a/20z8a/20z9a, the Yuggoth Engine's bosses: Kh'aal, Ix-Vorra, Nyar'zhul). All added light, feathered, never a hard edge or a number.
      600 a disc (uv a unit disc): v_q.x 0..1 the tell (current crawling round its rim, a ring closing in, the deck's plates lit through, arcs reaching in; the middle brightening), 1..2 the strike (a flash, a shock rim going out, cracks of light, dying); v_q.y its seed, v_q.z its mode (0 heat: amber cracks; 1 current: arcs);
      601 a lane (uv.x -1 its start .. 1 its end, uv.y across): v_q.x as 600; v_q.y its seed + 100 x its place in an order (beads of light, never a number); v_q.z its length in its widths: chevrons of current flowing along it, its rails lit, a front creeping out;
      602 a fan (uv a unit disc, its axis +x): v_q.x as 600; v_q.y its seed; v_q.z its half-spread: streaks running out along it, its edges and its far arc lit, the strike's slash of light;
      603 a ring with a gap (uv a unit disc): v_q.x its radius (0..1) + 10 x round(100 x its band's width), v_q.y the gap's angle, v_q.z the gap's half-width + 10 x its strength: a band of hot light, pulsing, the gap left dark with its edges marked;
      604 a bolt of lightning along the quad (uv.x -1 .. 1 along, uv.y across): v_q.x its seed, v_q.y its core's half-width as a share of the quad's, v_q.z its length in the quad's half-widths: jagged, flickering, a branch, its ends feathered;
      605 a lane of molten slag (uv as 601): v_q.x how far it has cooled 0..1, v_q.y its seed, v_q.z its length in its widths: blobs of glowing slag crusting over, cracks of light between the crust;
      606 heat cracks in the deck (uv a unit disc, squashed by the quad): v_q.x its age 0..1, v_q.y its seed;
      607 coolant light on the floor (uv -1..1 the quad): v_q.x its strength, v_q.y its mode (0 a channel's flow along uv.x, 1 live current in it, 2 a rising flood's surface), v_q.z its length in its widths;
      608 a plate's guarded arc (uv a unit disc): v_q.x the guarded side's angle, v_q.y its half-arc, v_q.z the band's inner radius + 10 x the clang: a band of shield light before it, the open back's chevrons of teal behind>*/
    else if (v_k > 599.5 && v_k < 619.5) { float tt = u_t, an = atan(u.y, u.x); vec3 W1 = vec3(1.0), TE = vec3(0.72, 1.0, 0.95);
      if (v_k < 600.5) { float pg = v_q.x, tl = clamp(pg, 0.0, 1.0), af = clamp(pg - 1.0, 0.0, 1.0), sd = v_q.y, md = v_q.z, fade = 1.0 - smoothstep(0.88, 1.0, r);
        float crawl = pow(n2(vec2(an * 9.0 + tt * 5.0 + sd, r * 6.0 - tt * 2.0)), 3.0), rim = exp(-sq((r - 0.9) / 0.05)) * (0.4 + 0.9 * crawl), close = exp(-sq((r - max(0.03, 1.0 - tl) * 0.9) / 0.03)) * step(0.02, 1.0 - tl);
        vec2 g = u * 3.2 + sd; vec2 gf = abs(fract(g) - 0.5); float seam = exp(-sq(min(gf.x, gf.y) / 0.04)) * smoothstep(1.0, 0.3, r), inner = smoothstep(0.95, 0.2, r);
        float ad = abs(fract(an / 6.2832 * 7.0 + 0.3 * n2(vec2(r * 4.0, sd))) - 0.5) * r * 6.2832 / 7.0, arcs = exp(-sq(ad / 0.018)) * smoothstep(1.0 - tl * 0.8 - 0.1, 1.0 - tl * 0.8, r) * smoothstep(0.98, 0.85, r) * (0.5 + 0.5 * n2(vec2(an * 20.0, tt * 15.0)));
        if (pg <= 1.0) { L = col * (rim * (0.2 + 0.4 * tl) + seam * (0.06 + 0.22 * tl) + inner * (0.04 + 0.12 * tl) * (0.7 + 0.3 * fbm(u * 3.0 + tt * 0.4)) + arcs * (0.2 + 0.5 * tl) * step(0.5, md)) + mix(col, W1, 0.5) * close * (0.25 + 0.55 * tl) + mix(col, W1, 0.6) * exp(-r * r * 14.0) * tl * tl * 0.4;
          if (md < 0.5) { float hc = exp(-sq(abs(fract(an / 6.2832 * 9.0 + 0.2 * fbm(u * 2.0 + sd)) - 0.5) * r / 0.02)) * smoothstep(1.0 - tl, 1.0 - tl + 0.15, 1.0 - r) * (1.0 - smoothstep(0.85, 0.95, r)); L += mix(col, vec3(1.0, 0.85, 0.5), 0.4) * hc * 0.5 * tl; } }
        else { float ad2 = abs(fract(an / 6.2832 * 8.0 + 0.25 + h1(vec2(sd, 1.0)) * 0.2) - 0.5) / 8.0 * 6.2832 * r, crk = exp(-sq(ad2 / 0.022)) * (1.0 - smoothstep(0.3 + 0.6 * af, 0.4 + 0.6 * af, r)), sp = exp(-sq((r - (0.25 + 0.65 * sqrt(af))) / (0.05 + 0.08 * af)));
          L = (mix(col, W1, 0.6) * (exp(-r * r * (2.0 + 10.0 * af)) * 1.3 + sp * 0.8) + col * crk * 0.9) * (1.0 - af); }
        L *= fade; }
      else if (v_k < 601.5) { float ord = floor(v_q.y / 100.0), sd = v_q.y - ord * 100.0, pg = v_q.x, md = step(1.0, pg), k = md > 0.5 ? clamp(2.0 - pg, 0.0, 1.0) : clamp(pg, 0.0, 1.0), asp = max(v_q.z, 1.0), xu = u.x * 0.5 + 0.5, x = xu * asp, ay = abs(u.y);
        float side = 1.0 - smoothstep(0.6, 1.0, ay), ends = smoothstep(0.0, 0.05, xu) * (1.0 - smoothstep(0.9, 1.0, xu)), rails = exp(-sq((ay - 0.78) / 0.08)) * (1.0 - smoothstep(0.9, 1.0, ay)), thread = exp(-sq(u.y / 0.07));
        float ch = fract(x * 0.7 - ay * 0.6 - tt * (1.2 + 1.8 * k)), chev = exp(-sq((ch - 0.5) / 0.07)) * side, crk = pow(n2(vec2(x * 3.0 - tt * 9.0, u.y * 5.0 + sd)), 4.0) * side;
        if (md < 0.5) { float front = 1.0 - smoothstep(k * 1.1 - 0.12, k * 1.1, xu);
          L = (col * (rails * (0.3 + 0.4 * k) + chev * (0.18 + 0.4 * k) * front + side * (0.05 + 0.12 * k) * front + crk * 0.25 * front) + mix(col, W1, 0.6) * thread * (0.15 + 0.5 * k) * front) * ends;
          if (ord > 0.5) { for (int i = 0; i < 6; i++) { if (float(i) >= ord) break; float bx = 0.5 + (float(i) - (ord - 1.0) * 0.5) * 0.06; L += W1 * exp(-(sq((xu - bx) * asp / 0.35) + sq(u.y / 0.35))) * 0.6; } } }
        else L = (mix(col, W1, 0.55) * (thread * 1.2 + side * 0.4) + col * rails * 0.6) * k * ends; }
      else if (v_k < 602.5) { float pg = v_q.x, tl = clamp(pg, 0.0, 1.0), af = clamp(pg - 1.0, 0.0, 1.0), sp = max(0.05, v_q.z), aa = abs(an), ins = (1.0 - smoothstep(sp - 0.04, sp + 0.04, aa)) * (1.0 - smoothstep(0.9, 1.0, r));
        float edges = exp(-sq((aa - sp) * r / 0.03)) * (1.0 - smoothstep(0.9, 1.0, r)), far = exp(-sq((r - 0.92) / 0.05)) * (1.0 - smoothstep(sp, sp + 0.06, aa)), str = exp(-sq(abs(fract(an / sp * 3.0 + 0.5) - 0.5) / 0.08)) * pow(fract(r * 3.0 - tt * (1.5 + 2.0 * tl)), 4.0);
        if (pg <= 1.0) { float sw = exp(-sq((an - (-sp + 2.0 * sp * fract(tt * 0.9))) * r / 0.08)) * ins; L = col * (ins * (0.06 + 0.14 * tl) + edges * (0.3 + 0.5 * tl) + far * (0.35 + 0.5 * tl) + str * ins * (0.1 + 0.3 * tl) + sw * 0.25 * tl) + mix(col, W1, 0.5) * far * tl * 0.3; }
        else { float sl = exp(-sq((an + sp - 2.0 * sp * min(1.0, af * 2.5)) * r / 0.1)) * ins; L = (mix(col, W1, 0.6) * sl * 1.4 + col * ins * 0.35 + W1 * far * 0.5) * (1.0 - af); } }
      else if (v_k < 603.5) { float rp = v_q.x, wq = floor(rp / 10.0), r0 = rp - wq * 10.0, bw = max(0.005, wq / 100.0), ga = v_q.y, gk = floor(v_q.z / 10.0), gw = v_q.z - gk * 10.0, k = gk / 10.0;
        float da = abs(mod(an - ga + 9.4248, 6.2832) - 3.1416), gap = smoothstep(gw * 0.85, gw * 1.05, da), band = exp(-sq((r - r0) / bw)), hot = exp(-sq((r - r0) / (bw * 0.35)));
        float gedge = exp(-sq((da - gw) * r0 / 0.012)) * exp(-sq((r - r0) / (bw * 1.6))), flk = 0.75 + 0.25 * n2(vec2(an * 14.0 - tt * 4.0, r * 9.0));
        L = (col * band * 0.55 * flk + mix(col, W1, 0.6) * hot * 0.6) * gap * k + TE * gedge * 0.55 * k; L *= 1.0 - smoothstep(0.97, 1.0, r); }
      else if (v_k < 604.5) { float sd = v_q.x, wf = max(0.02, v_q.y), asp = max(1.0, v_q.z), x = u.x, fr = floor(tt * 18.0 + sd), env = 1.0 - x * x;
        float y0 = ((n2(vec2(x * asp * 0.55 + sd * 7.0, fr * 1.3)) - 0.5) * 1.1 + (n2(vec2(x * asp * 1.6 + sd * 3.0, fr * 2.1)) - 0.5) * 0.45) * env * (1.0 - wf), d = abs(u.y - y0);
        float y1 = y0 + (n2(vec2(x * asp * 1.1 + sd * 5.0, fr * 3.7)) - 0.35) * 0.9 * smoothstep(-0.2, 0.6, x) * (1.0 - smoothstep(0.6, 0.9, x)), d1 = abs(u.y - y1);
        float core = exp(-sq(d / (wf * 0.35))), glw = exp(-d / (wf * 2.2)) * 0.45, br = exp(-sq(d1 / (wf * 0.22))) * 0.5 * step(0.5, h1(vec2(fr, sd))), ends = 1.0 - smoothstep(0.86, 1.0, abs(x));
        L = (mix(col, W1, 0.75) * core * 1.3 + col * glw + mix(col, W1, 0.5) * br) * ends * (0.75 + 0.25 * n2(vec2(fr, sd * 3.0))); }
      else if (v_k < 605.5) { float cool = clamp(v_q.x, 0.0, 1.0), sd = v_q.y, asp = max(v_q.z, 1.0), xu = u.x * 0.5 + 0.5, x = xu * asp;
        vec2 g = vec2(x * 1.3, u.y * 1.1 + 0.5); float best = 9.0; for (int i = -1; i <= 1; i++) { vec2 ci = vec2(floor(g.x) + float(i), 0.0); vec2 c0 = vec2(ci.x + 0.5 + (h1(ci + sd) - 0.5) * 0.5, 0.5 + (h1(ci + sd + 3.1) - 0.5) * 0.4); float rr = 0.42 + 0.18 * h1(ci + sd + 7.7); best = min(best, length((g - c0) * vec2(1.0, 1.25)) / rr); }
        float blob = 1.0 - smoothstep(0.75, 1.05, best + 0.18 * (fbm(vec2(x, u.y) * 3.0 + sd) - 0.5)), ends = smoothstep(0.0, 0.05, xu) * (1.0 - smoothstep(0.93, 1.0, xu));
        float crust = smoothstep(0.42 - cool * 0.35, 0.5 - cool * 0.35, fbm(vec2(x, u.y) * 4.0 + sd + tt * 0.05)), crk = exp(-sq((fbm(vec2(x, u.y) * 4.0 + sd + tt * 0.05) - (0.46 - cool * 0.35)) / 0.03)), heat = 1.0 - cool * 0.75, fl = 0.8 + 0.2 * sin(tt * 7.0 + x * 3.0);
        vec3 SH = vec3(1.0, 0.82, 0.48); L = (mix(col, SH, (1.0 - best) * 0.6) * (1.0 - crust) * 0.9 * heat * fl + SH * crk * 0.8 * heat + col * crust * 0.05) * blob * ends + col * 0.08 * (1.0 - smoothstep(0.6, 1.0, abs(u.y))) * ends * heat; }
      else if (v_k < 606.5) { float age = clamp(v_q.x, 0.0, 1.0), sd = v_q.y, fade = 1.0 - smoothstep(0.85, 1.0, r);
        float a8 = abs(fract(an / 6.2832 * 8.0 + 0.3 * fbm(u * 2.5 + sd)) - 0.5) / 8.0 * 6.2832 * r, crk = exp(-sq(a8 / (0.012 + 0.01 * (1.0 - age)))) * smoothstep(0.08, 0.2, r) * (1.0 - smoothstep(0.55 + 0.4 * h1(vec2(floor(an * 1.27), sd)), 0.95, r));
        float web = exp(-sq((abs(fract(r * 4.0 + fbm(u * 3.0 + sd) * 0.8) - 0.5)) / 0.03)) * smoothstep(0.15, 0.3, r) * (1.0 - smoothstep(0.6, 0.85, r)) * 0.5;
        L = (mix(col, vec3(1.0, 0.85, 0.5), 0.4 * (1.0 - age)) * (crk + web) * (1.0 - age * 0.6) + col * exp(-r * r * 6.0) * 0.5 * (1.0 - age)) * fade; }
      else if (v_k < 607.5) { float k = clamp(v_q.x, 0.0, 1.5), md = v_q.y, asp = max(1.0, v_q.z), ax = abs(u.x), ay = abs(u.y), ins = (1.0 - smoothstep(0.85, 1.0, ax)) * (1.0 - smoothstep(0.7, 1.0, ay));
        vec2 p = vec2(u.x * asp, u.y); float cau = pow(abs(sin(fbm(p * 2.2 + vec2(-tt * 0.6, tt * 0.2)) * 9.0)), 6.0), fl2 = fbm(p * 1.3 - vec2(tt * 0.8, 0.0));
        if (md < 0.5) L = col * ins * (0.12 + 0.3 * cau + 0.15 * fl2) * k;
        else if (md < 1.5) { float y0 = (n2(vec2(p.x * 1.4, floor(tt * 16.0))) - 0.5) * 1.2, arc = exp(-sq((u.y - y0) / 0.08)); L = (col * ins * (0.2 + 0.35 * cau) + mix(col, W1, 0.6) * arc * 0.8 * ins) * k; }
        else L = col * ins * (0.1 + 0.28 * cau + 0.12 * fl2 + 0.25 * pow(n2(p * 6.0 + tt), 8.0)) * k; }
      else if (v_k < 608.5) { float hd = v_q.x, ha = v_q.y, cq = floor(v_q.z / 10.0), ri = v_q.z - cq * 10.0, cl2 = cq / 10.0, da = abs(mod(an - hd + 9.4248, 6.2832) - 3.1416), db = abs(mod(an - hd + 6.2832, 6.2832) - 3.1416);
        float band = smoothstep(ri - 0.04, ri + 0.03, r) * (1.0 - smoothstep(0.93, 1.0, r)) * (1.0 - smoothstep(ha - 0.08, ha + 0.02, da)), outer = exp(-sq((r - 0.93) / 0.03)) * (1.0 - smoothstep(ha - 0.05, ha + 0.03, da));
        vec2 hg = vec2(an * 6.0, r * 10.0 - tt * 1.5); vec2 hf = abs(fract(hg) - 0.5); float hex = exp(-sq(min(hf.x, hf.y) / 0.06));
        float chv = 0.0; for (int i = -1; i <= 1; i++) { float b = 3.1416 + float(i) * 0.38, d2 = abs(mod(an - hd - b + 9.4248, 6.2832) - 3.1416); chv += exp(-sq((d2 * 0.9 - abs(r - 0.9 - fract(tt * 1.2) * 0.08) * 1.5) / 0.03)) * exp(-sq((r - 0.88) / 0.08)) * step(d2, 0.18); }
        L = col * band * (0.12 + 0.15 * hex + 0.3 * cl2) + mix(col, W1, 0.6) * outer * (0.55 + 0.4 * cl2) + TE * chv * 0.7 * (0.7 + 0.3 * sin(tt * 6.0)); }
      /* 609 the Core Chamber's flood (uv the floor's oval, 17 x 12): v_q.x the dry oval left in its middle (0..1), v_q.y its state (1 full, 2 rising): teal coolant with caustics, a line of foam at its edge, the five grates standing out of it, their rims lit */
      else if (v_k < 609.5) { float k = clamp(v_q.x, 0.0, 1.0), st = v_q.y, r2 = length(u), ins = 1.0 - smoothstep(0.96, 1.0, r2), wet = smoothstep(k - 0.01, k + 0.02, r2) * ins; vec2 p = u * vec2(17.0, 12.0);
        float gr = 0.0, rim = 0.0; for (int i = 0; i < 5; i++) { vec2 gc = i == 0 ? vec2(-8.8, -3.4) : i == 1 ? vec2(8.8, -3.4) : i == 2 ? vec2(-4.8, 6.2) : i == 3 ? vec2(4.8, 6.2) : vec2(0.0, 0.4); vec2 dd = abs(p - gc) - vec2(1.75, 1.3); float sdf = max(dd.x, dd.y); gr = max(gr, 1.0 - smoothstep(-0.05, 0.1, sdf)); rim = max(rim, exp(-sdf * sdf / 0.02)); }
        float cau = pow(abs(sin(fbm(p * 0.35 + vec2(tt * 0.2, -tt * 0.15)) * 9.0)), 5.0), rip = 0.5 + 0.5 * sin(length(p) * 1.3 - tt * 2.0 + fbm(p * 0.2) * 4.0), foam = exp(-sq((r2 - k) / 0.012)) * (0.6 + 0.4 * n2(p * 2.0 + tt)) * step(0.02, k);
        L = (col * (0.12 + 0.3 * cau + 0.06 * rip) * vec3(0.4, 1.0, 0.9) + W1 * foam * 0.7) * wet * (1.0 - gr) + col * rim * (0.5 + 0.35 * sin(tt * 6.0)) * (st > 1.5 ? 1.0 : 0.6) * ins; } }
    /*</YB-FX>*/
    /*<LB-FX kinds 650..669 (v474 LB: 20zea/20zfa/20zga, the Library of Unwritten Lives' bosses). All added light, feathered, never a hard edge or a number.
      650 a safe lane (uv.x -1..1 along, uv.y across): v_q.x its strength, v_q.y its order (beads of light down its middle, never a number), v_q.z its length in its widths: a soft lane of light, its rails running its way, motes rising;
      651 a sweeping line's start (uv.x along the line -1..1, uv.y across it: -1 behind .. 1 the way it will go): v_q.x the tell 0..1, v_q.y the gap's middle (in uv.x), v_q.z the gap's half-width (in uv.x) + 10 x its order: a band of glowing script with its gap left dark (the gap's edges lit in the lane's own light), chevrons of light pointing its way, flowing;
      652 a ring of glowing ink closing in (uv a unit disc): v_q.x 0..1 the tell, 1..2 the strike fading; v_q.y its seed; v_q.z 0 gold, 1 violet: script running round its rim, a ring closing in, the middle brightening, the strike a splash of light with droplets;
      653 a draining page (uv a unit disc): v_q.x how much is left 0..1, v_q.y its heat 0..1: a ring of light burning down clockwise from the top, its burning end bright, the spent part a faint ember>*/
    else if (v_k > 649.5 && v_k < 669.5) { float tt = u_t, an = atan(u.y, u.x); vec3 W1 = vec3(1.0);
      if (v_k < 650.5) { float k = clamp(v_q.x, 0.0, 1.5), ord = floor(v_q.y + 0.5), asp = max(v_q.z, 1.0), xu = u.x * 0.5 + 0.5, x = xu * asp, ay = abs(u.y);
        float side = 1.0 - smoothstep(0.55, 1.0, ay), ends = smoothstep(0.0, 0.04, xu) * (1.0 - smoothstep(0.92, 1.0, xu)), rails = exp(-sq((ay - 0.8) / 0.07)) * (0.55 + 0.45 * step(0.45, fract(x * 1.6 - tt * 1.8))), mot = pow(n2(vec2(x * 3.0 - tt * 1.2, u.y * 4.0 + tt * 0.7)), 6.0);
        L = (col * (side * (0.1 + 0.08 * fbm(vec2(x * 1.5 - tt * 0.6, u.y * 2.0))) + rails * 0.55) + mix(col, W1, 0.6) * mot * side * 0.5) * ends * k;
        if (ord > 0.5) { float bx = fract(x / 3.4) * 3.4 - 1.7; for (int i = 0; i < 2; i++) { if (float(i) >= ord) break; float cx = (float(i) - (ord - 1.0) * 0.5) * 0.42; L += W1 * exp(-(sq((bx - cx) / 0.13) + sq(u.y / 0.26))) * 0.75 * ends * k; } } }
      else if (v_k < 651.5) { float pg = clamp(v_q.x, 0.0, 1.0), gc = v_q.y, oq = floor(v_q.z / 10.0), gw = v_q.z - oq * 10.0, ax = abs(u.x), gap = smoothstep(gw * 0.92, gw * 1.06, abs(u.x - gc)), ends = 1.0 - smoothstep(0.9, 1.0, ax);
        float band = exp(-sq((u.y + 0.55) / 0.12)), scr = 0.55 + 0.45 * step(0.4, n2(vec2(u.x * 60.0, floor(u.y * 8.0) + oq * 3.0))) * step(0.3, fract(u.x * 14.0 + n2(vec2(u.x * 5.0, oq)) * 0.6));
        float yy = u.y + 0.35, ch = fract(yy * 2.2 - abs(fract(u.x * 9.0) - 0.5) * 1.1 - tt * 1.6), chev = exp(-sq((ch - 0.5) / 0.08)) * smoothstep(-0.4, 0.1, u.y) * (1.0 - smoothstep(0.6, 1.0, u.y));
        float ge = exp(-sq((abs(u.x - gc) - gw) / 0.015)) * exp(-sq((u.y + 0.2) / 0.5));
        L = (col * band * scr * (0.35 + 0.55 * pg) * (0.75 + 0.25 * sin(tt * 9.0 + u.x * 20.0)) + mix(col, W1, 0.5) * chev * (0.12 + 0.3 * pg) * (0.6 + 0.4 * pg)) * gap * ends + vec3(0.62, 1.0, 0.85) * ge * 0.6 * ends; }
      else if (v_k < 652.5) { float pg = v_q.x, tl = clamp(pg, 0.0, 1.0), af = clamp(pg - 1.0, 0.0, 1.0), sd = v_q.y, fade = 1.0 - smoothstep(0.86, 1.0, r);
        float scr = step(0.35, n2(vec2(an * 14.0 + sd - tt * 1.5, 3.0))) * step(0.25, fract(an * 5.0 + sd)), rim = exp(-sq((r - 0.86) / 0.05)) * (0.45 + 0.55 * scr), close = exp(-sq((r - max(0.04, 1.0 - tl) * 0.86) / 0.035)) * step(0.02, 1.0 - tl);
        float seep = pow(n2(vec2(an * 6.0 + sd, r * 5.0 - tt * 0.8)), 3.0) * smoothstep(0.95, 0.4, r) * tl, mid = exp(-r * r * 9.0) * tl * tl;
        if (pg <= 1.0) L = col * (rim * (0.25 + 0.45 * tl) + seep * 0.35 + smoothstep(0.9, 0.2, r) * (0.04 + 0.12 * tl)) + mix(col, W1, 0.55) * (close * (0.3 + 0.5 * tl) + mid * 0.5);
        else { float sp = exp(-sq((r - (0.2 + 0.7 * sqrt(af))) / (0.06 + 0.1 * af))), drp = step(0.82, n2(vec2(an * 9.0 + sd, floor(r * 6.0)))) * smoothstep(0.2, 0.9, r) * (1.0 - smoothstep(0.25 + 0.7 * af, 0.35 + 0.7 * af, r)); L = (mix(col, W1, 0.6) * (exp(-r * r * (2.0 + 10.0 * af)) * 1.2 + sp * 0.8) + col * drp * 0.7) * (1.0 - af); }
        L *= fade; }
      else if (v_k < 653.5) { float lf = clamp(v_q.x, 0.0, 1.0), ht = clamp(v_q.y, 0.0, 1.0), a = fract((1.5708 - an) / 6.2832), on = step(a, lf), ring = exp(-sq((r - 0.8) / 0.08)) * (1.0 - smoothstep(0.92, 1.0, r)), tip = exp(-(sq((a - lf) * 14.0)) - sq((r - 0.8) / 0.1)) * step(0.001, lf);
        L = (mix(col, vec3(1.0, 0.45, 0.5), ht) * ring * (on * (0.55 + 0.25 * sin(tt * 6.0 + a * 30.0)) + (1.0 - on) * 0.08) + W1 * tip * (0.8 + 0.4 * ht)) * (1.0 - smoothstep(0.95, 1.0, r)); } }
    /*</LB-FX>*/
    /*<RZU-FX kinds 466..479 (v464 RZ-U: 20g6b-raziel-ultimate.js, Raziel's The Book of Two Heavens). 468 and 478 are laid over (solid), the rest added. Fire and ice keep apart:
      fire turbulent, rising, white-hot at its heart; ice faceted, sharp-edged, still, refractive>*/
    else if (v_k > 465.5 && v_k < 479.5) { float tt = u_t, an = atan(u.y, u.x);
      vec3 zCR = vec3(0.78, 0.08, 0.04), zOR = vec3(1.0, 0.45, 0.08), zGD = vec3(1.0, 0.78, 0.32), zWH = vec3(1.0, 0.96, 0.88), zCB = vec3(0.06, 0.2, 0.62), zSA = vec3(0.16, 0.45, 0.98), zCY = vec3(0.45, 0.88, 1.0), zIW = vec3(0.86, 0.96, 1.0);
      if (v_k < 466.5) { // 466 the Infernal Heaven (a unit disc): a solar surface (warped granulation swirling in, white-hot cells, a dark limb) out to 0.74 x v_q.x (how far open), plasma filaments, a band of molten runes turning, a corona and prominences outside; v_q.y its turn (+-1), v_q.z strength
        float op = clamp(v_q.x, 0.0, 1.0), R0 = max(0.02, 0.74 * op), q = r / R0, sw = an * 2.0 + v_q.y * tt * 0.6 + 2.5 * log(q + 0.08);
        vec2 w2 = vec2(fbm(u * 3.0 / R0 + vec2(tt * 0.35, 0.0)), fbm(u * 3.0 / R0 + vec2(4.1, -tt * 0.3)));
        float cel = fbm(vec2(sw * 1.3, q * 3.5 - tt * 0.7) + w2 * 1.6), gran = fbm(u * 11.0 / R0 + w2 * 2.0 + tt * 0.5), disc = 1.0 - smoothstep(0.9, 1.0, q), limb = pow(clamp(1.0 - q * q, 0.0, 1.0), 0.35);
        float k = clamp(0.15 + 0.9 * (1.0 - q) + 0.7 * cel + 0.35 * gran, 0.0, 2.2); vec3 hc = k < 1.0 ? mix(zCR, zOR, k) : mix(zOR, zWH, min(1.0, k - 1.0));
        float fil = 0.0; for (int i = 0; i < 2; i++) { float fi = float(i); fil += exp(-sq((q - 0.5 - 0.25 * fi - 0.07 * sin(an * (3.0 + fi * 2.0) + tt * (1.2 + fi) + v_q.y)) / 0.02)) * pow(0.5 + 0.5 * sin(an * (5.0 + fi * 3.0) - tt * 2.0), 3.0); }
        float a2 = an - tt * 0.25 * v_q.y, crd = a2 * 7.639, dd = fract(crd) - 0.5, hh = h1(vec2(floor(crd), 7.0)), rb = (q - 0.86) / 0.045;
        float rune = step(abs(rb), 1.0) * max(smoothstep(0.1, 0.03, abs(dd)) * step(0.35, hh), smoothstep(0.12, 0.04, abs(rb * 0.45 - dd * (hh > 0.6 ? 1.0 : -1.0))) * step(abs(dd), 0.38)) * step(0.2, hh);
        float cor = exp(-max(q - 1.0, 0.0) * 4.0) * step(1.0, q) * (0.45 + 0.6 * fbm(vec2(an * 6.0 + tt * 0.4, q * 2.0 - tt * 0.6))), prom = pow(fbm(vec2(an * 4.0 - tt * 0.3 + v_q.y, q * 3.0 - tt)), 3.0) * exp(-sq((q - 1.12) / 0.12)) * 2.2;
        L = (hc * disc * limb * (0.55 + 0.6 * cel) + zWH * fil * disc * 0.8 + zGD * rune * 1.1 * op + mix(zCR, zOR, 0.5) * (cor * 0.55 + prom) * op) * v_q.z; L *= 1.0 - smoothstep(0.9, 1.0, r); }
      else if (v_k < 467.5) { // 467 the Frozen Heaven (a unit disc): a crystalline vault (faceted cells, each its own depth) out to 0.74 x v_q.x, six-fold frost dendrites growing out with it, a spiral blizzard, a band of frozen runes, frost spikes and a cold halo outside; v_q.y its turn, v_q.z strength
        float op = clamp(v_q.x, 0.0, 1.0), R0 = max(0.02, 0.74 * op), q = r / R0, a2 = an + v_q.y * tt * 0.12, sec = 1.0471976, af = abs(mod(a2 + sec * 0.5, sec) - sec * 0.5), px = q * cos(af), py = q * sin(af);
        float trunk = exp(-sq(py / 0.016)) * step(px, 0.95), br = 0.0; for (int i = 0; i < 4; i++) { float fi = float(i), x0 = 0.18 + fi * 0.19; br += exp(-sq((py - (px - x0) * 0.577) / 0.012)) * step(x0, px) * step(px, x0 + 0.22 - fi * 0.03); }
        float grow = smoothstep(q - 0.1, q + 0.05, op * 1.1); vec2 g = u / R0 * 4.0 + vec2(0.0, tt * 0.05), gi = floor(g), gf = fract(g); float d1 = 8.0, d2 = 8.0, id = 0.0;
        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 o = vec2(float(i), float(j)), p = o + vec2(h1(gi + o), h1(gi + o + 9.1)) - gf; float d = dot(p, p); if (d < d1) { d2 = d1; d1 = d; id = h1(gi + o + 3.3); } else if (d < d2) d2 = d; }
        float edgeV = 1.0 - smoothstep(0.0, 0.06, sqrt(d2) - sqrt(d1)), face = 0.25 + 0.75 * id, bz = pow(fbm(vec2((a2 * 3.0 + 2.2 * log(q + 0.05) - tt * 1.6) * 2.0, q * 9.0)), 3.0) * 1.6;
        float crd = (an + tt * 0.2 * v_q.y) * 7.639, dd = fract(crd) - 0.5, hh = h1(vec2(floor(crd), 11.0)), rb = (q - 0.86) / 0.04;
        float rune = step(abs(rb), 1.0) * max(smoothstep(0.08, 0.02, abs(dd)) * step(0.3, hh), smoothstep(0.1, 0.03, abs(abs(dd) - 0.25 - rb * 0.12))) * step(0.25, hh);
        float spike = (pow(abs(cos(a2 * 6.0)), 40.0) * exp(-max(q - 1.0, 0.0) * 5.0) + pow(abs(cos(a2 * 12.0 + 0.26)), 60.0) * exp(-max(q - 1.0, 0.0) * 9.0) * 0.6) * step(1.0, q), disc = 1.0 - smoothstep(0.92, 1.0, q), fres = pow(q, 4.0) * disc;
        vec3 body = mix(zCB, zSA, face * (1.0 - q * 0.5)) * (0.35 + 0.3 * face) + zCY * edgeV * 0.5;
        L = ((body + zIW * (trunk + br) * grow * 1.1 + zIW * bz * 0.45 + zCY * fres * 0.7) * disc + (zCY * rune * 1.1 + mix(zCY, zIW, 0.5) * spike * 0.9 + zSA * exp(-max(q - 1.0, 0.0) * 6.0) * step(1.0, q) * 0.25) * op) * v_q.z; L *= 1.0 - smoothstep(0.9, 1.0, r); }
      else if (v_k < 468.5) { // 468 a bevelled astrolabe ring, solid (the quad's axes tilt it into an ellipse): metal v_c with a flat top and bevelled edges lit from above-left, two grooves, engraved glyphs and gem nodes glowing (orange on gold, cyan on platinum); v_q.x its inner radius, v_q.y its style (0 plain, 1 solar blades, 2 frost spikes, 3 a broken arc: the fraction its span) and v_q.z its turn
        float ri = clamp(v_q.x, 0.3, 0.9), ro = 0.86, sty = floor(v_q.y + 0.001), spn = fract(v_q.y), a2 = an - v_q.z, mid = (ri + ro) * 0.5, hw = (ro - ri) * 0.5, s = (r - mid) / hw, band = 1.0 - smoothstep(0.9, 1.0, abs(s)), tooth = 0.0, nt = sty < 1.5 ? 12.0 : 16.0, ta = fract(a2 * nt / 6.2831853) - 0.5;
        if (sty > 0.5 && sty < 2.5) { float len = sty < 1.5 ? 0.12 : 0.11 * (0.6 + 0.4 * step(0.5, fract(floor(a2 * nt / 6.2831853) * 0.5))), x = (r - ro) / len; tooth = step(0.0, x) * (1.0 - smoothstep(0.85, 1.0, x)) * (1.0 - smoothstep(0.7, 1.0, abs(ta) / max(0.01, (sty < 1.5 ? 0.28 : 0.16) * (1.0 - x)))); }
        float cov = max(band, tooth); if (sty > 2.5) cov *= 1.0 - smoothstep(spn * 3.14159 - 0.06, spn * 3.14159, abs(a2));
        if (cov < 0.01) { gl_FragColor = vec4(0.0); return; }
        float slope = s < -0.55 ? (s + 0.55) / 0.45 : (s > 0.55 ? (s - 0.55) / 0.45 : 0.0); vec2 rd = u / max(r, 0.001); vec3 nn = normalize(vec3(rd * slope * 1.4, 1.0));
        if (tooth > band) nn = normalize(vec3(vec2(-rd.y, rd.x) * sign(ta) * 0.9 + rd * 0.3, 1.0));
        vec3 Ld = normalize(vec3(-0.45, -0.7, 0.6)), Hv = normalize(Ld + vec3(0.0, 0.0, 1.0)); float dif = 0.3 + 0.7 * max(dot(nn, Ld), 0.0), spc = pow(max(dot(nn, Hv), 0.0), 28.0), groove = 1.0 - 0.55 * exp(-sq((abs(s) - 0.5) / 0.06)) * band;
        float crd = a2 * 11.459, dd = fract(crd) - 0.5, hh = h1(vec2(floor(crd), sty + 3.0)), glyph = band * step(abs(s), 0.32) * step(0.3, hh) * max(smoothstep(0.1, 0.03, abs(dd)), smoothstep(0.12, 0.04, abs(s * 0.6 - dd * (hh > 0.6 ? 1.0 : -1.0))) * step(abs(dd), 0.4));
        float node = band * exp(-sq((fract(a2 * 1.2732 + 0.5) - 0.5) / 0.06)) * exp(-sq(s / 0.35)); vec3 eC = sty > 1.5 && sty < 2.5 ? zCY : zOR, env = mix(col * 0.25, mix(col, vec3(1.0), 0.4), 0.5 - 0.5 * nn.y);
        vec3 C = col * dif * groove * 0.75 + env * 0.25 + mix(col, vec3(1.0), 0.6) * spc * 0.9 + eC * (glyph * 0.8 + node * 1.4); float A = cov * v_c.a; gl_FragColor = vec4(min(C, vec3(1.0)) * A, A); return; }
      else if (v_k < 469.5) { // 469 a torrent of fire (uv.x -1 the mouth .. 1 where it lands, uv.y across, bent by v_q.x): widening, turbulent and rolling outward, a white-hot heart, curling plasma filaments, embers thrown off its edges, a bloom where it lands; v_q.y seed, v_q.z strength
        float x = u.x, s = x * 0.5 + 0.5, yb = u.y - v_q.x * (1.0 - x * x), w = 0.14 + 0.7 * pow(s, 0.75), tb = fbm(vec2(x * 3.5 - tt * 6.0 + v_q.y, yb / w * 1.4 + tt * 0.7)), tb2 = fbm(vec2(x * 8.0 - tt * 10.0, yb / w * 3.0 - v_q.y));
        float yy = yb / (w * (0.75 + 0.45 * tb)), body = exp(-yy * yy * 2.2), core = exp(-sq(yb / (w * 0.22))) * (1.0 - 0.6 * s), fil = 0.0;
        for (int i = 0; i < 3; i++) { float fi = float(i); fil += exp(-sq((yb / w - 0.55 * sin(x * (6.0 + fi * 3.0) - tt * (9.0 + fi * 2.0) + fi * 2.1 + v_q.y)) / 0.07)) * (0.4 + 0.6 * tb2); }
        float emb = pow(n2(vec2(x * 30.0 - tt * 18.0, yb / w * 9.0 + v_q.y)), 14.0) * 6.0 * smoothstep(0.6, 1.4, abs(yy)), k = clamp(0.25 + 1.25 * body * (0.55 + 0.6 * tb) + core - 0.35 * s, 0.0, 2.2);
        vec3 hc = k < 1.0 ? mix(zCR * 0.7, zOR, k) : mix(zOR, zWH, min(1.0, k - 1.0)); float ends = smoothstep(-1.0, -0.88, x) * (1.0 - smoothstep(0.8, 1.0, x)), splash = exp(-sq((x - 0.82) / 0.12)) * exp(-yb * yb / (w * w) * 0.8) * 0.6;
        L = (hc * (body * (0.6 + 0.5 * tb) + core * 0.6) + zGD * fil * body * 0.5 + zOR * emb + mix(zOR, zWH, 0.4) * splash) * ends * v_q.z; L *= 1.0 - smoothstep(0.85, 1.0, abs(u.y)); }
      else if (v_k < 470.5) { // 470 a cryogenic beam (as 469): a hard white-cyan core line, a sheath of hard-edged refracting facets, two strands of ice shards spiralling round its axis, freezing pulses, a slow mist round it, a cold flare where it lands
        float x = u.x, s = x * 0.5 + 0.5, yb = u.y - v_q.x * (1.0 - x * x), w = 0.12 + 0.55 * pow(s, 0.9), yy = yb / w, core = exp(-sq(yb / 0.025)) * (0.7 + 0.3 * sin(x * 40.0 - tt * 30.0)), sheath = exp(-yy * yy * 3.0);
        float fb = floor(x * 6.0 - tt * 1.5 + yy * 1.5 + v_q.y), fl = step(abs(yy), 0.75) * (0.45 + 0.55 * h1(vec2(fb, 3.0))), hel = 0.0;
        for (int i = 0; i < 2; i++) { float fi = float(i), ph = x * 9.0 - tt * 7.0 + fi * 3.14159 + v_q.y, gg = fract(x * 14.0 - tt * 6.0 + fi * 0.5) - 0.5; hel += exp(-sq((yy - 0.62 * sin(ph)) / 0.1)) * pow(max(0.0, 1.0 - abs(gg) * 2.0), 6.0) * (0.45 + 0.55 * step(0.0, cos(ph))); }
        float frost = pow(0.5 + 0.5 * cos((x * 10.0 - tt * 2.0) * 3.14159), 18.0) * exp(-yy * yy * 0.8) * 0.5, mist = fbm(vec2(x * 2.0 - tt * 1.2, yy * 1.2 + v_q.y)) * exp(-sq(yy / 1.25)) * smoothstep(0.5, 1.2, abs(yy) + 0.3);
        float ends = smoothstep(-1.0, -0.9, x) * (1.0 - smoothstep(0.82, 1.0, x)), tip = exp(-sq((x - 0.84) / 0.08)) * exp(-yy * yy) * 0.7;
        L = (zIW * core * 1.2 + mix(zSA, zCY, 0.6) * sheath * fl * 0.65 + zIW * hel * 0.9 + zCY * frost + mix(zCB, zCY, 0.4) * mist * 0.45 + zIW * tip) * ends * v_q.z; L *= 1.0 - smoothstep(0.85, 1.0, abs(u.y)); }
      else if (v_k < 471.5) { // 471 the divided battlefield (a unit disc on the floor; uv.x < 0 fire, > 0 ice): a cracked crust molten in its cracks | frost feathers spreading with glints, a wavering white seam between; v_q.x its radius, v_q.y the fire's heat (cools in the end), v_q.z strength
        float R0 = max(0.02, v_q.x), q = r / R0, inF = 1.0 - smoothstep(0.7, 1.0, q), bx = u.x + 0.06 * (n2(vec2(u.y * 3.0, tt * 0.4)) - 0.5), fire = smoothstep(0.02, -0.04, bx), ice = smoothstep(-0.02, 0.04, bx), ht = v_q.y; vec3 fc = vec3(0.0), ic = vec3(0.0);
        if (fire > 0.0) { vec2 g = u * 6.0; float cr = abs(fbm(g + vec2(3.0, 0.0)) - 0.5), cr2 = abs(n2(g * 3.1 + 7.0) - 0.5), crack = exp(-sq(cr / 0.022)) + 0.45 * exp(-sq(cr2 / 0.02)) * step(0.5, n2(g * 0.7)), pul = 0.7 + 0.3 * sin(tt * 2.2 + cr * 40.0);
          fc = ramp(clamp(ht * (0.2 + 0.85 * crack * pul), 0.0, 2.0) * 0.62) * (0.12 + crack * 0.9) + zCR * 0.07 * ht; }   /* (the crust dark, only its cracks molten) */
        if (ice > 0.0) { vec2 h = u * 4.0, hi = floor(h), hf = fract(h) - 0.5; float aa = atan(hf.y, hf.x) + h1(hi) * 6.0, rr = length(hf) / (0.6 + 0.4 * h1(hi + 3.0)), sec = 1.0471976, af = abs(mod(aa + sec * 0.5, sec) - sec * 0.5), on = step(0.35, h1(hi + 7.0)) * smoothstep(0.3, 0.6, n2(u * 2.2 + 4.0));
          float den = (exp(-sq(rr * sin(af) / 0.018)) * step(rr, 0.45) + 0.6 * exp(-sq((rr * sin(af) - (rr * cos(af) - 0.2) * 0.6) / 0.018)) * step(0.2, rr * cos(af)) * step(rr, 0.42)) * on, gl2 = pow(n2(u * 40.0 + tt * 0.5), 20.0) * 3.0;
          ic = zSA * 0.1 + mix(zCY, zIW, 0.5) * den * 0.5 + zIW * gl2 + zCB * 0.08; }
        float seam = exp(-sq(bx / 0.025)) * (0.6 + 0.4 * n2(vec2(u.y * 8.0, tt * 2.0)));
        L = (fc * fire + ic * ice + zWH * seam * 0.5) * inF * v_q.z; L *= 1.0 - smoothstep(0.9, 1.0, r); }
      else if (v_k < 472.5) { // 472 an artificial sun (a unit disc; its radius v_q.x of it): a turning sphere of warped granulation, limb-darkened, a hot rim, prominences and a corona; v_q.y heat (0..1.5), v_q.z strength
        float R0 = max(v_q.x, 0.02), q = r / R0, ht = clamp(v_q.y, 0.0, 1.5), zz = sqrt(max(0.0, 1.0 - q * q)); vec3 sp = vec3(u / R0, zz); float lon = atan(sp.x, sp.z) + tt * 0.35;
        vec2 sc = vec2(lon * 2.0, sp.y * 3.0), wv = vec2(fbm(sc * 1.5 + tt * 0.2), fbm(sc * 1.5 + 5.0 - tt * 0.25)); float gran = fbm(sc * 3.0 + wv * 2.0), cel = fbm(sc * 7.0 + wv * 3.0 + tt * 0.4);
        float k = clamp(0.5 + 0.7 * gran + 0.35 * cel + 0.5 * ht - 0.35 * (1.0 - zz), 0.0, 2.3); vec3 hc = k < 1.0 ? mix(zCR, zOR, k) : mix(zOR, zWH, min(1.0, k - 1.0));
        float disc = 1.0 - smoothstep(0.97, 1.0, q), limb = 0.45 + 0.55 * pow(zz, 0.5), prom = pow(fbm(vec2(an * 5.0 + tt * 0.5 + v_q.y * 3.0, q * 4.0 - tt * 1.2)), 3.0) * exp(-sq((q - 1.1) / 0.1)) * 2.4 * step(0.97, q);
        float cor = exp(-max(q - 1.0, 0.0) * 3.2) * step(1.0, q) * (0.35 + 0.5 * fbm(vec2(an * 9.0, tt * 0.7)));
        L = (hc * disc * limb * (0.7 + 0.4 * cel) + mix(zOR, zWH, 0.3) * exp(-sq((q - 1.0) / 0.03)) * 0.5 + mix(zCR, zOR, 0.6) * (prom + cor * (0.5 + 0.4 * ht))) * v_q.z; L *= 1.0 - smoothstep(0.88, 1.0, r); }
      else if (v_k < 473.5) { // 473 a frozen celestial sphere (a unit disc; its radius v_q.x of it): a turning planet of crystal facets and ice strata, fractures, a fresnel rim and halo, lit from the angle v_q.y (the sun's side warmed); v_q.z strength
        float R0 = max(v_q.x, 0.02), q = r / R0, zz = sqrt(max(0.0, 1.0 - q * q)); vec3 sp = vec3(u / R0, zz); float c0 = cos(tt * 0.3), s0 = sin(tt * 0.3); vec3 rp = vec3(sp.x * c0 + sp.z * s0, sp.y, -sp.x * s0 + sp.z * c0);
        vec2 g = rp.xy / (rp.z + 1.4) * 6.0, gi = floor(g), gf = fract(g); float d1 = 8.0, d2 = 8.0, id = 0.0;
        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 o = vec2(float(i), float(j)), p = o + vec2(h1(gi + o), h1(gi + o + 5.7)) - gf; float d = dot(p, p); if (d < d1) { d2 = d1; d1 = d; id = h1(gi + o + 1.3); } else if (d < d2) d2 = d; }
        float facet = 0.35 + 0.65 * id, seam = 1.0 - smoothstep(0.0, 0.08, sqrt(d2) - sqrt(d1)), strata = 0.5 + 0.5 * sin(rp.y * 14.0 + fbm(rp.xz * 3.0) * 4.0), frac2 = exp(-sq((fbm(rp.xy * 4.0 + 2.0) - 0.5) / 0.02));
        vec3 Ls = normalize(vec3(cos(v_q.y), sin(v_q.y), 0.55)); float lit = max(dot(sp, Ls), 0.0), fres = pow(1.0 - zz, 2.5), disc = 1.0 - smoothstep(0.97, 1.0, q);
        vec3 base = mix(zCB, zSA, facet * 0.7 + strata * 0.3) * (0.3 + 0.7 * lit) + zIW * seam * 0.35 + zIW * frac2 * 0.5 + zCY * fres * 0.9 + zOR * pow(lit, 6.0) * 0.18;
        L = (base * disc + mix(zCY, zIW, 0.4) * (exp(-max(q - 1.0, 0.0) * 7.0) * step(1.0, q) * 0.45 + exp(-sq((q - 1.0) / 0.025)) * 0.6)) * v_q.z; L *= 1.0 - smoothstep(0.88, 1.0, r); }
      else if (v_k < 474.5) { // 474 a white singularity (a unit disc; its heart's radius v_q.x): a white core and rays, an orange mechanical ring of segments and ticks turning one way, a cyan one the other; v_q.y the turn's direction, v_q.z strength
        float R0 = max(v_q.x, 0.02), q = r / R0, core = exp(-q * q * 2.5) * 1.3 + exp(-q * 0.9) * 0.25, a1 = an + tt * 2.2 * v_q.y, a2 = an - tt * 1.6 * v_q.y;
        float rg1 = exp(-sq((q - 1.8) / 0.09)) * step(0.25, fract(a1 * 1.9099)), tk1 = exp(-sq((q - 2.1) / 0.12)) * pow(abs(cos(a1 * 12.0)), 30.0), rg2 = exp(-sq((q - 2.7) / 0.08)) * step(0.3, fract(a2 * 1.4324 + 0.2)), tk2 = exp(-sq((q - 3.05) / 0.14)) * pow(abs(cos(a2 * 18.0)), 30.0);
        float rays = pow(abs(cos(an * 3.0 + tt * 0.5)), 40.0) * exp(-q * 0.5) * 0.5 + pow(abs(cos(an * 3.0 + 0.52 - tt * 0.4)), 40.0) * exp(-q * 0.6) * 0.4;
        L = (zWH * (core + rays) + zOR * (rg1 + tk1) * 1.1 + zCY * (rg2 + tk2) * 1.1) * v_q.z; L *= 1.0 - smoothstep(0.85, 1.0, r); }
      else if (v_k < 475.5) { // 475 the pillar of white energy (uv.x across, uv.y -1 its top .. 1 its foot): a white core, a strand of fire and a strand of ice winding round it, its foot flaring; reaching down to v_q.x (0..1) with a bright head; v_q.y seed, v_q.z strength
        float yy = u.y * 0.5 + 0.5, w = 0.2 + 0.1 * smoothstep(0.85, 1.0, yy), x = u.x / w, core = exp(-x * x * 1.6) * (0.8 + 0.2 * fbm(vec2(x * 2.0, u.y * 6.0 - tt * 8.0))), ph = u.y * 9.0 - tt * 10.0 + v_q.y;
        float s1 = exp(-sq((x - 0.9 * sin(ph)) / 0.22)) * (0.55 + 0.45 * step(0.0, cos(ph))), s2 = exp(-sq((x + 0.9 * sin(ph)) / 0.22)) * (0.55 + 0.45 * step(cos(ph), 0.0)), halo = exp(-sq(u.x / 0.7)) * 0.25;
        float d = clamp(v_q.x, 0.0, 1.0), reach = 1.0 - smoothstep(d - 0.04, d, yy), head = exp(-sq((yy - d) / 0.03)) * exp(-x * x) * step(d, 0.99), foot = exp(-sq((yy - 1.0) / 0.08)) * exp(-u.x * u.x * 2.0) * 0.8 * step(0.99, d);
        L = ((zWH * core * 1.2 + zOR * s1 * 0.9 + zCY * s2 * 0.9 + mix(zGD, zIW, 0.5) * halo) * reach + zWH * (head * 1.5 + foot)) * smoothstep(0.0, 0.12, yy) * v_q.z; L *= 1.0 - smoothstep(0.85, 1.0, abs(u.x)); }
      else if (v_k < 476.5) { // 476 a ring of fire across the floor (a unit disc): its front at v_q.x, tongues of flame licking out of it, a burning trail inside; v_q.y seed, v_q.z strength
        float R0 = v_q.x, h = r - R0, fl = fbm(vec2(an * 8.0 + v_q.y, r * 5.0 - tt * 4.0)), fl2 = fbm(vec2(an * 19.0 - v_q.y, tt * 2.0)), crest = exp(-sq(h / (0.03 + 0.03 * fl)));
        float tng = pow(fl, 2.5) * smoothstep(-0.02, 0.0, h) * exp(-max(h, 0.0) / (0.04 + 0.1 * fl2)) * 1.8, trail = step(h, 0.0) * exp(h / 0.1) * 0.35 * fl, k = clamp(0.5 + 1.1 * crest + 0.6 * tng * fl2, 0.0, 2.1);
        vec3 hc = k < 1.0 ? mix(zCR, zOR, k) : mix(zOR, zWH, min(1.0, k - 1.0)); L = (hc * (crest + tng) + zCR * trail) * v_q.z * (1.0 - smoothstep(0.86, 1.0, R0)); L *= 1.0 - smoothstep(0.95, 1.0, r); }
      else if (v_k < 477.5) { // 477 a crystalline shockwave across the floor (a unit disc): a hard white front at v_q.x, crystal spikes jutting out of it (a lit face and a shaded one), a refracting band and glints behind; v_q.y seed, v_q.z strength
        float R0 = v_q.x, h = r - R0, cc = an * 3.8197 + v_q.y * 7.0, hh = h1(vec2(floor(cc), 2.0)), ca = fract(cc) - 0.5, sl = 0.06 + 0.12 * hh;
        float spk = step(0.0, h) * step(h, sl) * step(abs(ca), 0.42 * (1.0 - h / sl)) * step(0.35, hh), front = exp(-sq(h / 0.012)) * 1.2, band = step(h, 0.0) * exp(h / 0.05) * (0.35 + 0.3 * step(0.5, fract(r * 30.0 - tt)));
        float glint = pow(n2(vec2(an * 60.0, r * 20.0 - tt * 3.0)), 18.0) * 4.0 * step(h, 0.0) * exp(h / 0.1);
        L = (zIW * front + mix(zSA, zCY, step(0.0, ca)) * spk * 1.1 + zIW * spk * exp(-sq(ca / 0.04)) * 0.8 + mix(zCB, zCY, 0.6) * band + zIW * glint) * v_q.z * (1.0 - smoothstep(0.86, 1.0, R0)); L *= 1.0 - smoothstep(0.95, 1.0, r); }
      else if (v_k < 478.5) { // 478 an ice formation, solid (uv.x across, uv.y -1 above .. 1 its foot): four crystal prisms of two faces and a ridge rising to v_q.z of their height, deep sapphire to white, cracks spreading as v_q.x goes 0..1 and the pieces thinning away 1..2; v_q.y seed
        float yy = u.y * 0.5 + 0.5, gr = clamp(v_q.z, 0.0, 1.0), fr = clamp(v_q.x, 0.0, 2.0), cov = 0.0; vec3 C = vec3(0.0);
        for (int i = 0; i < 4; i++) { float fi = float(i), hs = h1(vec2(fi, v_q.y)), xc = (fi - 1.5) * 0.42 + (hs - 0.5) * 0.2, hgt = (0.45 + 0.55 * h1(vec2(fi + 4.0, v_q.y))) * gr, wd = 0.12 + 0.1 * hs, ln = (hs - 0.5) * 0.5;
          float ty = (yy - 1.0 + hgt) / max(hgt, 0.001), xr = (u.x - xc - ln * (1.0 - ty) * hgt) / (wd * clamp(ty * 1.6, 0.0, 1.0) + 0.001), inS = step(0.0, ty) * step(ty, 1.0) * step(abs(xr), 1.0);
          if (inS > 0.5 && cov < 0.5) { float face = xr < 0.0 ? 0.45 : 0.85, ridge = exp(-sq(xr / 0.08)), edL = exp(-sq((abs(xr) - 1.0) / 0.08)), crk = exp(-sq((fbm(vec2(xr * 2.0 + fi, ty * 3.0) + v_q.y) - 0.5) / 0.03)) * smoothstep(ty - 0.1, ty, fr);
            C = mix(zCB, zSA, face * (0.6 + 0.4 * ty)) * (0.55 + 0.45 * ty) + zIW * (ridge * 0.6 + edL * 0.8 + 0.14 * face + 0.2 * pow(abs(xr), 3.0)) + zCY * (1.0 - ty) * 0.3 + zIW * crk * 0.9; cov = 0.8 * (1.0 - 0.6 * smoothstep(1.0, 2.0, fr)) * (1.0 - step(1.0, fr) * step(0.5, h1(floor(vec2(xr * 3.0, ty * 4.0)) + fi))); } }
        float A = cov * v_c.a * (1.0 - smoothstep(0.9, 1.0, abs(u.x))); gl_FragColor = vec4(min(C, vec3(1.0)) * A, A); return; }
      else { // 479 a field of motes (a unit disc), drawn in one quad: v_q.z > 0 embers rising and twinkling (crimson to white), < 0 ice fragments falling and turning (sharp diamonds, sapphire to white), |v_q.z| the density; v_q.x its age 0..1 (it spreads and thins), v_q.y seed
        float ag = clamp(v_q.x, 0.0, 1.0), dn = abs(v_q.z), ic = step(v_q.z, 0.0); vec3 ec = vec3(0.0);
        for (int i = 0; i < 3; i++) { float fi = float(i); vec2 p = u * (6.0 + fi * 5.0) * (1.0 - 0.4 * ag) + vec2(v_q.y * (fi + 1.0), (ic > 0.5 ? -1.0 : 1.0) * tt * (0.5 + fi * 0.3) + ag * 2.0), gi = floor(p), gf = fract(p) - 0.5;
          float hh = h1(gi + fi * 13.0), on = step(1.0 - dn * 0.35, hh); vec2 d = gf - (vec2(h1(gi + 2.0), h1(gi + 5.0)) - 0.5) * 0.6; float tw = 0.6 + 0.4 * sin(tt * (4.0 + hh * 6.0) + hh * 30.0);
          if (ic > 0.5) { float c0 = cos(hh * 6.0 + tt * 2.0), s0 = sin(hh * 6.0 + tt * 2.0); vec2 e = vec2(c0 * d.x + s0 * d.y, -s0 * d.x + c0 * d.y); ec += (hh > 0.9 ? zIW : (hh > 0.7 ? zCY : zSA)) * on * (1.0 - smoothstep(0.7, 1.0, abs(e.x) / 0.05 + abs(e.y) / 0.13)) * tw * 1.3; }
          else ec += (hh > 0.93 ? zWH : (hh > 0.75 ? zGD : (hh > 0.6 ? zOR : zCR))) * on * exp(-dot(d, d) / (0.004 + 0.003 * fi)) * tw; }
        L = ec * 1.3 * (1.0 - ag * ag) * (1.0 - smoothstep(0.6, 1.0, r)); } }
    /*</RZU-FX>*/
    /*<GA-FX kinds 690..699 (v475 GA: 20g7 / 20g7b, Gabriel the Sacred Oracle). 690, 692, 696, 698, 699 laid over (solid), the rest added. Rose quartz, pearl, antique gold, pink light; every edge feathered>*/
    else if (v_k > 689.5 && v_k < 699.5) { float tt = u_t, an = atan(u.y, u.x); vec3 gP = vec3(1.0, 0.42, 0.72), gR = vec3(1.0, 0.72, 0.86), gM = vec3(1.0, 0.16, 0.58), gW = vec3(1.0, 0.95, 0.98), gG = vec3(1.0, 0.8, 0.45);
      if (v_k < 690.5) { // 690 crystal heart (params: 20g7 FXP)
        float op = v_q.z, sg = u.x < 0.0 ? -1.0 : 1.0, ca = cos(sg * op * 0.5), sa = sin(sg * op * 0.5); vec2 q = u - vec2(sg * op * 0.14, 0.78); q = vec2(ca * q.x + sa * q.y, -sa * q.x + ca * q.y) + vec2(0.0, 0.78);
        vec2 h = hmap(q); float d = hsd(h) / 0.7, cov = (1.0 - smoothstep(-0.03, 0.02, d)) * (op > 0.01 ? smoothstep(-0.02, 0.02, sg * q.x) : 1.0); if (cov < 0.01) { gl_FragColor = vec4(0.0); return; }
        float a2 = atan(h.y - 0.55, h.x), sh = 0.6 + 0.5 * h1(vec2(floor(a2 * 1.6 + 5.0), 2.0)), dep = clamp(-d * 3.5, 0.0, 1.0), rr = length(h - vec2(0.0, 0.6));
        float crk = v_q.x * (1.0 - smoothstep(0.012, 0.03, abs(fract(a2 * 1.27 + 0.15 * n2(h * 6.0)) - 0.5) * rr)) * step(0.08, rr);
        vec3 C = mix(vec3(0.62, 0.12, 0.36), gR, sh * (0.35 + 0.65 * dep)) * (0.65 + 0.35 * dep) + gP * exp(-rr * rr * 7.0) * (0.4 + 0.6 * v_q.y) + gW * exp(-sq(length(h - vec2(-0.26, 0.86)) / 0.1)) * 0.8;
        float fr = smoothstep(-0.15, -0.1, d), bev = smoothstep(-0.12, -0.04, d) * (1.0 - smoothstep(-0.04, 0.0, d)), fil = exp(-sq((d + 0.32) / 0.014)) * (0.6 + 0.4 * sin(a2 * 9.0));
        C = mix(C, gG * (0.55 + 0.6 * bev + 0.3 * h.y), fr) + gG * fil * 0.6; C = mix(C, gM * 0.25, crk * 0.8) + gM * crk * 0.6 * (0.6 + 0.4 * sin(tt * 6.0));
        float A = cov * v_c.a; gl_FragColor = vec4(min(C, vec3(1.0)) * A, A); return; }
      else if (v_k < 691.5) { // 691 heart shockwave
        float fq = max(v_q.x, 0.02), d = hsd(hmap(u / fq)) / 0.7 * fq, w = v_q.z, ring = exp(-sq(d / w)), fill = (1.0 - smoothstep(-0.02, 0.02, d)) * 0.07 * (1.0 - v_q.y);
        float q = r / fq, lp = 0.45 + 0.4 * pow(abs(cos(an * 4.0 + 0.3)), 0.7), pet = v_q.y * (exp(-sq((q - lp) / 0.04)) * 0.8 + exp(-sq((q - lp * 0.6) / 0.03)) * 0.5) * step(q, 1.0);
        L = (gP * ring + gW * ring * ring * 0.8 + gR * fill + mix(gP, gW, 0.4) * pet) * (1.0 - smoothstep(0.9, 1.0, r)); }
      else if (v_k < 692.5) { // 692 flower
        float sty = floor(v_q.y + 0.5), gr = clamp(v_q.x, 0.0, 1.0), A = 0.0; vec3 C = vec3(0.0);
        if (sty > 2.5) { float a0 = v_q.z * 2.3, c0 = cos(a0), s0 = sin(a0); vec2 p = vec2(c0 * u.x - s0 * u.y, s0 * u.x + c0 * u.y) / max(gr, 0.05); float e = length(p * vec2(1.7, 1.05)), fo = 0.5 + 0.5 * sin(p.x * 3.0 + v_q.z);
          A = 1.0 - smoothstep(0.85, 1.0, e); C = mix(gR, gW, 0.3 + 0.5 * fo) * (0.75 + 0.25 * (1.0 - e)) + gP * 0.15 * (1.0 - fo); }
        else { vec2 p = vec2(u.x, (u.y - 0.1) / 0.72); float rr = length(p), a = atan(p.y, p.x) + v_q.z, N = sty < 0.5 ? 6.0 : sty < 1.5 ? 8.0 : 5.0, sec = 6.2831853 / N, f = mod(a, sec) - sec * 0.5, e = abs(f) / (sec * 0.5), Lp = 0.9 * gr;
          float rp = sty < 0.5 ? Lp * pow(1.0 - e, 0.55) : Lp * (1.0 - e * e * 0.8), in1 = 1.0 - smoothstep(rp - 0.04, rp, rr), f2 = mod(a + sec * 0.5, sec) - sec * 0.5, e2 = abs(f2) / (sec * 0.5), in2 = (1.0 - smoothstep(Lp * 1.12 * (1.0 - e2 * e2 * 0.85) - 0.04, Lp * 1.12 * (1.0 - e2 * e2 * 0.85), rr)) * step(0.5, sty);
          float s = rr / max(rp, 0.01); vec3 base = sty < 0.5 ? mix(gR, gW, 0.3 + 0.7 * s) : sty < 1.5 ? mix(vec3(0.85, 0.25, 0.5), gR, s) : mix(vec3(0.7, 0.15, 0.4), gR, 0.4 + 0.6 * h1(vec2(floor(a / sec), 5.0)));
          C = in1 > 0.0 ? base * (0.75 + 0.25 * (1.0 - e)) - gM * exp(-sq(f / 0.05)) * 0.07 : mix(vec3(0.6, 0.12, 0.35), gP, s * 0.8) * 0.85; A = max(in1, in2);
          C = mix(C, gG, exp(-sq(rr / (0.16 * gr + 0.01))) * 0.8); if (sty > 1.5) C += gW * pow(max(0.0, 1.0 - e), 6.0) * 0.4;
          float stem = (1.0 - smoothstep(0.02, 0.05, abs(u.x))) * step(0.15, u.y) * gr; C = mix(C, vec3(0.45, 0.6, 0.35), stem * (1.0 - A)); A = max(A, stem * 0.8); }
        A *= v_c.a; gl_FragColor = vec4(clamp(C, 0.0, 1.0) * A, A); return; }
      else if (v_k < 693.5) { // 693 Grace Thread
        float yb = u.y - v_q.z * 0.7 * sin(u.x * 3.1416 + v_q.x * 0.5) * (1.0 - u.x * u.x), core = exp(-sq(yb / 0.16)) + 0.35 * exp(-sq(yb / 0.55)), pu = pow(0.5 + 0.5 * sin(u.x * 7.0 - v_q.x * 4.0), 6.0);
        L = (col * core * (0.55 + 0.9 * pu) + gW * exp(-sq(yb / 0.07)) * (0.4 + 0.6 * pu)) * (1.0 - smoothstep(0.75, 1.0, abs(u.x))) * v_q.y; }
      else if (v_k < 694.5) { // 694 Virgo seal
        float a2 = an - v_q.y, aw = fract(a2 / 6.2831853), dr = smoothstep(aw - 0.02, aw, v_q.x * 1.02), rg = exp(-sq((r - 0.93) / 0.012)) + 0.6 * exp(-sq((r - 0.86) / 0.008)) + 0.5 * exp(-sq((r - 0.6) / 0.008));
        float sc = 0.5236, fa = mod(a2 + sc * 0.5, sc) - sc * 0.5, hh = exp(-sq(hsd(vec2(fa * 0.74, r - 0.74) / 0.085 + vec2(0.0, 0.55)) / 0.12));
        float tk = step(0.86, r) * step(r, 0.93) * smoothstep(0.35, 0.5, abs(fract(a2 * 11.459) - 0.5)) * 0.4, sp = exp(-sq(fa * r / 0.006)) * step(0.62, r) * step(r, 0.84) * 0.5, ch = exp(-sq(hsd(hmap(u / 0.42)) / 0.7 * 0.42 / 0.012));
        L = (gP * (rg + tk + sp) + mix(gP, gW, 0.5) * hh + gW * ch) * dr * v_q.z * (1.0 - smoothstep(0.95, 1.0, r)); }
      else if (v_k < 695.5) { // 695 pillar / waterfall
        float wf = v_q.x, fl = fbm(vec2(u.x * (wf > 0.5 ? 7.0 : 4.0), u.y * 2.5 - tt * (wf > 0.5 ? 3.0 : 1.6))), w = wf > 0.5 ? 0.75 : 0.32, core = exp(-sq(u.x / w)) * (0.65 + 0.6 * fl) + exp(-sq(u.x / (w * 0.35))) * 0.7;
        vec3 tc = v_q.y > 2.5 ? gW : v_q.y > 1.5 ? gM : gP; float top = smoothstep(-1.0, -0.55, u.y), foot = exp(-sq((u.y - 0.95) / 0.08)) * exp(-sq(u.x / 0.9)) * (wf > 0.5 ? 1.2 : 0.6);
        L = (mix(tc, gW, 0.35 * core) * core * top + gW * foot) * v_q.z * (1.0 - smoothstep(0.8, 1.0, abs(u.x))); }
      else if (v_k < 696.5) { // 696 Eden meadow
        float fr = v_q.x * 1.02, inn = 1.0 - smoothstep(fr - 0.08, fr, r); if (inn < 0.01) { gl_FragColor = vec4(0.0); return; }
        vec2 p = u * 9.0 + v_q.y; float gN = fbm(p * 0.8), riv = exp(-sq((sin(u.x * 4.0 + gN * 3.0 + v_q.y) * 0.35 - u.y + 0.15 * sin(u.x * 9.0)) / 0.06)), fl2 = step(0.93, h1(floor(p * 2.5))) * smoothstep(0.35, 0.0, length(fract(p * 2.5) - 0.5)), flw = 0.5 + 0.5 * sin(u.x * 30.0 - tt * 4.0 + gN * 8.0);
        vec3 C = mix(vec3(0.9, 0.55, 0.72), vec3(1.0, 0.88, 0.94), gN) * 0.85 + gW * riv * (0.6 + 0.4 * flw) + mix(gW, gP, h1(floor(p * 2.5) + 3.0)) * fl2 + gP * exp(-sq(hsd(hmap(u / 0.5)) / 0.7 * 0.5 / 0.02)) * 0.35 + gW * exp(-sq((r - fr) / 0.03)) * 0.8;
        float A = inn * (0.62 + 0.25 * riv) * v_c.a * (1.0 - smoothstep(0.85, 1.0, r)); gl_FragColor = vec4(min(C, vec3(1.0)) * A, A); return; }
      else if (v_k < 697.5) { // 697 sanctuary dome
        float h = (1.0 - u.y) * 0.5, wd = sqrt(max(0.0, 1.0 - h * h)), ins = 1.0 - smoothstep(wd - 0.03, wd, abs(u.x)), lon = u.x / max(wd, 0.05), bh = smoothstep(h - 0.05, h, v_q.x * 1.05);
        float mer = exp(-sq((fract(lon * (1.0 + v_q.z) * 0.5 + 0.5) - 0.5) / 0.035)) * step(abs(lon), 0.98), lat = exp(-sq((fract(h * 3.0) - 0.5) / 0.03)) * 0.7, rim = exp(-sq((abs(u.x) - wd) / 0.035)), pan = 0.12 + 0.12 * n2(floor(vec2(lon * 6.0, h * 6.0)) + 1.7);
        float band = exp(-sq((h - 0.12) / 0.03)) * (0.5 + 0.5 * pow(abs(sin(lon * 31.4 + tt)), 4.0)), hd = hsd(hmap(vec2(u.x * 1.25, (u.y - 0.12) * 1.15))) / 0.7, ha = exp(-sq(hd / 0.03)) + 0.4 * exp(-sq(hd / 0.09)), wv = 0.5 + 0.5 * sin(lon * 40.0 + h * 25.0 - tt * 3.0);
        L = ((gG * (mer + lat) * 0.55 + gP * pan * (0.8 + 0.4 * wv) + gR * rim * 0.6 + mix(gG, gP, 0.4) * band + mix(gW, gP, 0.3) * ha * 1.2) * bh * (1.0 + 2.0 * v_q.y) + gW * exp(-sq((h - v_q.x) / 0.03)) * step(v_q.x, 1.0) * 0.8) * ins; }
      else if (v_k < 698.5) { // 698 tree
        float gr = clamp(v_q.x, 0.0, 1.0), yb = (u.y + 1.0) * 0.5, tw = 0.07 * (0.6 + 0.6 * yb), tr = (1.0 - smoothstep(tw - 0.02, tw, abs(u.x + 0.08 * sin(yb * 5.0 + v_q.y)))) * step(1.0 - gr * 1.3, yb);
        vec2 cq = (u - vec2(0.0, -0.35)) / max(gr, 0.05); float cn = fbm(cq * 3.0 + v_q.y), can = 1.0 - smoothstep(-0.03, 0.02, length(cq * vec2(0.85, 1.15)) - 0.55 - 0.2 * cn), bl = step(0.62, h1(floor(cq * 9.0 + v_q.y))) * smoothstep(0.32, 0.12, length(fract(cq * 9.0 + v_q.y) - 0.5));
        vec3 C = mix(mix(vec3(0.85, 0.7, 0.55), gW, 0.3) * (0.7 + 0.3 * (1.0 - u.x * 3.0)), mix(vec3(0.78, 0.3, 0.55), gR, 0.5 + 0.5 * cn) * (0.7 + 0.4 * clamp(-cq.y - cq.x * 0.5, 0.0, 1.0)) + gW * bl * 0.6, can);
        float A = max(tr, can) * v_c.a; gl_FragColor = vec4(clamp(C, 0.0, 1.0) * A, A); return; }
      else { // 699 heart arch
        vec2 p = vec2(u.x, u.y * 1.556); float vis = step(1.0 - clamp(v_q.x, 0.0, 1.0) * 2.05, u.y), cy = -0.86, dl = abs(length(p - vec2(sign(u.x) * 0.38, cy)) - 0.38), dp = abs(abs(u.x) - 0.76);
        float arc = (1.0 - smoothstep(0.035, 0.06, dl)) * step(p.y, cy + 0.01), pil = (1.0 - smoothstep(0.035, 0.06, dp)) * step(cy, p.y), cl2 = exp(-sq((fract(u.y * 3.0) - 0.5) / 0.06)) * pil, dd = min(arc > 0.0 ? dl : 1.0, pil > 0.0 ? dp : 1.0);
        float kh = hsd(hmap((u - vec2(0.0, -0.6)) / 0.17)) / 0.7, ks = 1.0 - smoothstep(-0.05, 0.05, kh); vec3 C = gG * (0.5 + 0.6 * (1.0 - dd / 0.06) + 0.25 * cl2); C = mix(C, mix(vec3(0.85, 0.2, 0.5), gW, clamp(0.3 - kh * 2.0, 0.0, 1.0)), ks);
        float A = max(max(arc, pil), ks) * vis * v_c.a; gl_FragColor = vec4(clamp(C, 0.0, 1.0) * A, A); return; } }
    /*</GA-FX>*/
    /*<GB-FX kinds 490..493 (v468 GB: 20s3b-gemini-boss.js, Raziel's Trial of Two Heavens in the Equinox Sanctum; v469 GB: 492, the mirrors' timing dial, removed with Binary Cataclysm). All added light, every edge feathered: fire turbulent and warm, ice faceted and cold, safety white>*/
    else if (v_k > 489.5 && v_k < 493.5) { float tt = u_t;
      vec3 qFI = vec3(1.0, 0.42, 0.1), qGO = vec3(1.0, 0.76, 0.34), qIC = vec3(0.4, 0.78, 1.0), qPL = vec3(0.84, 0.93, 1.0), qWH = vec3(1.0, 0.98, 0.95);
      if (v_k < 490.5) { // 490 a sector of the Equinox Sanctum: the quad runs from the arena's centre along the sector's middle (uv.x -1 the centre .. 1 at 1.25 x the radius), uv.y across (x 0.42 of its length). v_q.x state (0 the rest: rim, machinery, channels, constellations, the emblem; 1 fire, 2 ice, 3 safe white, 4 the clock's gold light) + 0.98 x strength; v_q.y 10 x the cell's outer radius share (floored) + its inner share; v_q.z the sector's index + 0.98 x a flare; v_c the metal's tint
        float pa = (u.x + 1.0) * 0.5, pc = u.y * 0.42, rn = length(vec2(pa, pc)) * 1.25, ag = atan(pc, max(pa, 0.0001)), hw = 0.3926991;
        float sid = floor(v_q.x + 0.001), k = clamp(fract(v_q.x + 0.001) * 1.0204, 0.0, 1.0), ro = floor(v_q.y + 0.001) * 0.1, ri = fract(v_q.y + 0.001), si = floor(v_q.z + 0.001), fl = clamp(fract(v_q.z + 0.001) * 1.0204, 0.0, 1.0);
        float agw = si * 0.7853982 + ag, dE = (hw - abs(ag)) * rn, inW = smoothstep(-0.005, 0.005, hw - abs(ag)), west = smoothstep(0.2, -0.2, cos(agw));
        vec2 pw = vec2(cos(agw), sin(agw)) * rn, ql = vec2(pa, pc) * 1.25;
        float sta = 0.0, nst = si + 1.0;
        for (int j = 0; j < 8; j++) { float fj = float(j); if (fj < nst) { float aj = (fj - (nst - 1.0) * 0.5) * 0.072, rj = 0.865 + 0.022 * sin(fj * 2.3 + si * 1.7); vec2 dj = ql - vec2(cos(aj), sin(aj)) * rj; sta += exp(-dot(dj, dj) / 0.00011); } }
        if (sid < 0.5) {
          float rim = exp(-sq((rn - 1.0) / 0.005)) * 0.9 + exp(-sq((rn - 1.0) / 0.035)) * 0.3;
          float s1 = fract(agw * 7.6394373 + tt * 0.03), s2 = fract(agw * 3.8197186 - tt * 0.045), sg1 = smoothstep(0.06, 0.12, s1) * (1.0 - smoothstep(0.88, 0.94, s1)), sg2 = smoothstep(0.05, 0.1, s2) * (1.0 - smoothstep(0.9, 0.95, s2));
          float mach = (exp(-sq((rn - 1.07) / 0.009)) * sg1 + exp(-sq((rn - 1.15) / 0.014)) * sg2 * 0.8 + exp(-sq((rn - 1.2) / 0.004)) * 0.4) * (1.0 - smoothstep(1.2, 1.25, rn));
          float ch = exp(-sq((rn - 0.56) / 0.011)), lava = rzF3(vec2(agw * 6.0 - tt * 0.6, rn * 30.0)), frost = rzVor(pw * 34.0, si).y;
          vec3 chC = mix(qIC * (0.3 + 0.9 * exp(-sq(frost / 0.05))), mix(qFI, qGO, lava) * (0.4 + 0.9 * lava), west);
          float seam = exp(-sq(dE / 0.004)) * smoothstep(0.17, 0.22, rn) * (1.0 - smoothstep(0.97, 1.0, rn));
          float gd = rzGem(pw / 0.11) * 0.11, em = exp(-sq(gd / 0.005)) + 0.35 * exp(-sq(gd / 0.02)), hub = exp(-sq((rn - 0.155) / 0.004)) + exp(-sq((rn - 0.185) / 0.003)) * 0.6;
          vec3 Lb = col * (rim * 0.9 + mach * 0.55 + seam * 0.35 + exp(-sq((rn - 0.865) / 0.003)) * 0.1) + chC * ch * 0.6 * (0.5 + fl) + mix(col, qWH, 0.5) * sta * 0.9 + qWH * (em * 0.5 + hub * 0.35);
          L = Lb * k * inW; }
        else {
          float cell = inW * smoothstep(ri - 0.006, ri + 0.006, rn) * (1.0 - smoothstep(ro - 0.006, ro + 0.006, rn));
          float cE = inW * (exp(-sq((rn - ri) / 0.006)) * step(0.01, ri) + exp(-sq((rn - ro) / 0.006))) + exp(-sq(dE / 0.006)) * step(ri, rn) * step(rn, ro);
          float rc = (ri + ro) * 0.5; vec2 qs = (pw - vec2(cos(si * 0.7853982), sin(si * 0.7853982)) * rc) / 0.075;
          if (sid < 1.5) { float f = rzF3(pw * 9.0 + vec2(0.0, tt * 1.4));
            float fs = max(max(1.0 - length(qs - vec2(0.0, 0.25)) / 0.5, 1.0 - length(qs - vec2(0.06, -0.22)) / 0.34), 1.0 - length(qs - vec2(-0.03, -0.56)) / 0.2);
            L = (mix(qFI, qGO, f) * (0.16 + 0.5 * f * f + fl * 0.9 * f) * cell + qGO * cE * 0.95 + mix(qGO, qWH, 0.5) * (exp(-sq(fs / 0.07)) * 0.9 + smoothstep(0.0, 0.2, fs) * 0.25)) * k; }
          else if (sid < 2.5) { vec2 vo = rzVor(pw * 9.0, si + 3.0);
            L = (qIC * (0.12 + 0.42 * exp(-sq(vo.y / 0.04)) + fl * 0.7 * (1.0 - vo.x)) * cell + qPL * cE * 0.95 + qPL * rzFlake(qs, 1.0, 0.0) * 0.9) * k; }
          else if (sid < 3.5) { float hat = 0.5 + 0.5 * sin(rn * 44.0 - tt * 3.0), gs = rzGem(qs * 0.9) / 0.9;
            L = (qWH * (0.13 + 0.07 * hat) * cell + qWH * cE * 1.15 + qWH * exp(-sq(gs / 0.07)) * 0.8 + qWH * sta * 0.8 * cell) * k; }
          else { float pul = 0.75 + 0.25 * sin(tt * 6.0);
            L = (mix(qGO, qWH, 0.55) * (0.3 * pul + 0.4 * fl) * cell + qWH * cE * 1.2 + qWH * sta * 1.5 * cell) * k; } } }
      else if (v_k < 491.5) { // 491 a field on the floor (a unit disc): v_q.x type (0 an Infernal sanctuary, 1 a Cryogenic one, 2 the white sanctuary / barrier, 3 a containment field's evacuation ring, 4 a fragment's light, 5 a containment portal) + 0.98 x its highlight; v_q.y its turn; v_q.z a progress 0..1 (filling round); v_c its colour for 3..5
        float ty = floor(v_q.x + 0.001), hl = clamp(fract(v_q.x + 0.001) * 1.0204, 0.0, 1.0), a2 = atan(u.y, u.x) + v_q.y, pr = clamp(v_q.z, 0.0, 1.0);
        vec3 c1 = ty < 0.5 ? qGO : ty < 1.5 ? qIC : ty < 2.5 ? qWH : col;
        float bd = exp(-sq((r - 0.9) / 0.012)) * (0.8 + 0.6 * hl) + exp(-sq((r - 0.9) / 0.06)) * 0.3 * (0.4 + hl);
        float cc = a2 * 2.5464791, cf = fract(cc) - 0.5, rb = (r - 0.8) / 0.06, rune = rzRune(vec2(cf, rb * 0.5), h1(vec2(floor(cc), ty + 3.0))) * step(abs(rb), 1.3);
        float fa = fract((atan(u.y, u.x) + 3.14159265) / 6.2831853), fill = (0.05 + 0.13 * hl) * (1.0 - smoothstep(0.84, 0.9, r)) + pr * 0.3 * step(fa, pr) * (1.0 - smoothstep(0.84, 0.88, r));
        vec2 qs = u / 0.34; float sym = 0.0;
        if (ty < 0.5) { float fs = max(max(1.0 - length(qs - vec2(0.0, 0.25)) / 0.5, 1.0 - length(qs - vec2(0.06, -0.22)) / 0.34), 1.0 - length(qs - vec2(-0.03, -0.56)) / 0.2); sym = exp(-sq(fs / 0.07)) + smoothstep(0.0, 0.2, fs) * 0.3; }
        else if (ty < 1.5) sym = rzFlake(qs, 1.0, 0.0);
        else if (ty < 2.5) { float gs = rzGem(qs * 0.8) / 0.8; sym = exp(-sq(gs / 0.06)) + 0.3 * exp(-sq(gs / 0.2)); }
        if (ty < 2.5) L = c1 * (bd + exp(-sq((r - 0.72) / 0.008)) * (0.35 + 0.4 * hl) + rune * 0.5 + fill + sym * (0.6 + 0.5 * hl));
        else if (ty < 3.5) { float bands = pow(0.5 + 0.5 * sin((r * 5.0 - tt * 1.6) * 6.2831853), 5.0) * (1.0 - smoothstep(0.86, 0.92, r)); L = c1 * (bd * 1.2 + bands * 0.3 * (0.5 + hl) + 0.06); }
        else if (ty < 4.5) { float tw = 0.75 + 0.25 * sin(tt * 7.0 + v_q.y * 3.0); L = c1 * (exp(-r * r * 9.0) * 0.9 * tw + bd * 0.6 + exp(-sq((r - 0.55) / 0.02)) * 0.4) + qWH * exp(-r * r * 60.0) * 0.8; }
        else { float sw = rzF3(vec2(a2 * 2.0 - r * 6.0 + tt * 0.8, r * 3.0)); L = c1 * (bd + sw * 0.35 * (1.0 - smoothstep(0.6, 0.9, r)) + exp(-r * r * 6.0) * (0.25 + 0.5 * hl)); }
        L *= 1.0 - smoothstep(0.96, 1.0, r); }
      else { // 493 a tell's wedge on the floor (the quad from its point along its middle: uv.x -1 the point .. 1 its reach; across x the wedge's width): feathered edges, a soft fill, light running outward; v_q.x its half angle, v_q.y the tell's progress 0..1, v_q.z 0 a tell, 1 the blow's flash; v_c its colour
        float hf = v_q.x, wq = sin(min(hf, 1.4)) * 1.06 + 0.04, pa = (u.x + 1.0) * 0.5, pc = u.y * wq, rn = length(vec2(pa, pc)), ag = atan(pc, max(pa, 0.0001)), fk = clamp(v_q.y, 0.0, 1.0);
        float dA = (hf - abs(ag)) * rn, inW = smoothstep(-0.004, 0.01, dA) * (1.0 - smoothstep(0.96, 1.0, rn)) * smoothstep(0.0, 0.05, rn);
        float ed = (exp(-sq(dA / 0.008)) + exp(-sq((rn - 0.975) / 0.01)) * step(0.0, dA)) * (1.0 - smoothstep(0.985, 1.0, rn)) * smoothstep(0.0, 0.05, rn), bands = pow(0.5 + 0.5 * sin((rn * 7.0 - tt * 2.2) * 6.2831853), 6.0);
        L = v_q.z < 0.5 ? col * (ed * (0.45 + 0.55 * fk) + inW * (0.05 + 0.2 * fk + bands * 0.22 * (1.0 - 0.5 * fk))) : mix(col, qWH, 0.35) * (inW * 0.55 + ed); } }
    /*</GB-FX>*/
    /*<SS-FX lights 408..411 (v463 SS: 20s5-sep-sky.js, the Sepulchre of Borrowed Hours' far views)>*/
    else if (v_k > 407.5 && v_k < 411.5) { float tt = u_t;
      if (v_k < 408.5) { // 408 shafts of light falling through dust (uv.x across -1..1, uv.y -1 the source .. 1 the foot): a few soft rays of their own widths and strengths, breathing slowly, widening as they fall, motes glinting in them; v_q.x seed, v_q.y the breathing's pace; v_c its colour
        float sd = v_q.x * 17.0, yb = (u.y + 1.0) * 0.5, w = mix(0.35, 1.0, yb), x = u.x / w, acc = 0.0;
        for (int i = 0; i < 5; i++) { float fi = float(i), cx = (h1(vec2(fi, sd)) - 0.5) * 1.3, ww = 0.14 + 0.3 * h1(vec2(fi + 3.0, sd)), br = 0.35 + 0.65 * n2(vec2(fi * 3.1 + sd, tt * 0.12 * (0.5 + v_q.y)));
          acc += exp(-sq((x - cx) / ww)) * br; }
        float dust = 0.75 + 0.35 * n2(vec2(x * 3.0 + sd, yb * 4.0 - tt * 0.08)), mo = pow(n2(vec2(x * 26.0 + sd, yb * 30.0 - tt * 0.35)), 14.0) * 5.0;
        float fall = smoothstep(0.0, 0.12, yb) * (1.0 - smoothstep(0.45, 1.0, yb)) * (1.0 - smoothstep(0.75, 1.0, abs(x)));
        L = col * (acc * 0.26 + 0.2 + mo * acc * 0.18) * dust * fall; }
      else if (v_k < 409.5) { // 409 a dial's light (a disc quad: uv radius 1 the dial's own): v_q.z < 1 a great stopped dial, a light going slowly round its bezel, the hour ticks glimmering after it, the stopped hand (v_q.y its angle, clockwise from twelve) faintly violet; v_q.z > 1 a borrowed hour, a little clock face of light, its ring and ticks, one hand turning at its own pace; v_q.x seed
        float an = atan(u.x, -u.y), sd = v_q.x * 13.0;
        if (v_q.z < 1.0) { float ring = exp(-sq((r - 0.93) / 0.035)), sw = pow(0.5 + 0.5 * cos(an - tt * 0.25 - sd), 16.0), sw2 = pow(0.5 + 0.5 * cos(an + tt * 0.11 + sd * 2.0), 30.0);
          float tick = exp(-sq((r - 0.72) / 0.06)) * pow(max(0.0, cos(an * 12.0)), 30.0);
          float dh = abs(mod(an - v_q.y + 3.14159265, 6.2831853) - 3.14159265), hand = exp(-sq(dh * max(r, 0.05) / 0.018)) * smoothstep(0.04, 0.1, r) * (1.0 - smoothstep(0.6, 0.68, r));
          L = col * (ring * (0.1 + 0.8 * sw + 0.5 * sw2) + tick * (0.12 + 0.6 * sw)) + vec3(0.62, 0.45, 1.0) * hand * (0.4 + 0.2 * sin(tt * 1.7 + sd)) + col * exp(-r * r * 3.0) * 0.04; }
        else { float ring = exp(-sq((r - 0.5) / 0.035)), ticks = exp(-sq((r - 0.4) / 0.025)) * pow(max(0.0, cos(an * 12.0)), 40.0), ha = tt * (0.5 + 1.5 * h1(vec2(sd, 2.0))) + sd;
          float dh = abs(mod(an - ha + 3.14159265, 6.2831853) - 3.14159265), hand = exp(-sq(dh * max(r, 0.03) / 0.025)) * (1.0 - smoothstep(0.32, 0.4, r));
          L = col * (exp(-r * r * 7.0) * 0.3 + ring * 0.85 + ticks * 0.7 + hand * 0.9) + vec3(1.0) * exp(-r * r * 260.0) * 0.8; }
        L *= 1.0 - smoothstep(0.88, 1.0, r); }
      else if (v_k < 410.5) { // 410 a current of time flowing through the void (uv.x along -1..1, uv.y across): a soft luminous river, folded and drawn into filaments that stream along it, rose where it thickens; v_q.x seed, v_q.y how much rose, v_q.z its pace
        float sd = v_q.x * 7.0, tf = tt * 0.03 * (0.5 + v_q.z); vec2 p = vec2(u.x * 1.6, u.y) + sd;
        float wx = n2(p * 1.3 + vec2(tf, 0.0)) * 0.6 + n2(p * 2.7 + vec2(3.1, -tf)) * 0.4;
        float f = n2(p * vec2(2.0, 3.0) + vec2(wx * 2.2 - tf * 3.0, wx)) * 0.6 + n2(p * vec2(4.3, 7.0) + vec2(-tf * 4.0, wx * 1.7)) * 0.3 + n2(p * 9.0 + wx * 3.0) * 0.1;
        float yc = 0.3 * sin(u.x * 2.2 + sd) + (wx - 0.5) * 0.5, band = exp(-sq((u.y - yc) / 0.38)), fil = pow(clamp(f, 0.0, 1.0), 2.6) * 2.4;
        float ends = (1.0 - smoothstep(0.5, 1.0, abs(u.x))) * (1.0 - smoothstep(0.7, 1.0, abs(u.y)));
        L = mix(col, vec3(1.0, 0.5, 0.78), smoothstep(0.45, 0.8, f) * v_q.y) * band * fil * ends * 0.55; }
      else { // 411 a glass sheen along a bridge (uv.x along -1..1, uv.y across): a bright band sliding along the glass, its edges catching it, sparks where it passes; v_q.x seed, v_q.y its pace
        float sd = v_q.x * 11.0, pos = fract(tt * 0.06 * (0.6 + v_q.y) + h1(vec2(sd, 1.0))) * 3.2 - 1.6;
        float band = exp(-sq((u.x - pos - u.y * 0.3) / 0.14)), edge = exp(-sq((abs(u.y) - 0.82) / 0.07)), sp = pow(n2(vec2(u.x * 36.0 + sd, tt * 0.8)), 10.0) * 3.0 * edge * (0.3 + band);
        float ends = 1.0 - smoothstep(0.9, 1.0, abs(u.x));
        L = col * (band * (0.25 + 0.6 * edge) + edge * 0.1 + sp) * ends * (1.0 - smoothstep(0.9, 1.0, abs(u.y))); } }
    /*</SS-FX>*/
    /*<AM-FX kinds 530..535 (v470 AM: 20s6f-aur-brood-gl.js, Rift 05's brood and its mini bosses: their tells, wind lanes, shots, shields and bursts). All laid over (solid: the Pale Aurora's snow is near white, where added light would not show), every edge feathered, glow only (no hard outline, no numbers); v_c its colour (a deeper ice blue on the snow, paler on the dark stone)>*/
    else if (v_k > 529.5 && v_k < 535.5) { float tt = u_t, an = atan(u.y, u.x), A = 0.0; vec3 C = col;
      if (v_k < 530.5) { // 530 a lane (uv.x -1 its source .. 1 its far end, uv.y across): v_q.x 0..1 a tell (rime creeping out from the source, its front bright, its rails lit, frost ferns down its middle), 1 + k its strike (a white crest racing down it, fading), 2 + s a wind lane at strength s (streaks of blown snow running along it, chevrons, its rails); v_q.y seed, v_q.z its length in its widths
        float xu = u.x * 0.5 + 0.5, ay = abs(u.y), asp = max(v_q.z, 1.0), x = xu * asp, side = 1.0 - smoothstep(0.55, 1.0, ay), ends = smoothstep(0.0, 0.06, xu) * (1.0 - smoothstep(0.88, 1.0, xu)), rail = exp(-sq((ay - 0.74) / 0.1)) * (1.0 - smoothstep(0.9, 1.0, ay));
        if (v_q.x < 1.0) { float k = clamp(v_q.x, 0.0, 1.0), front = 1.0 - smoothstep(k - 0.08, k + 0.03, xu), crest = exp(-sq((xu - k) / 0.045)) * side, frost = fbm(vec2(x * 3.0, u.y * 2.5) + v_q.y), fern = pow(abs(sin((x * 2.6 + ay * 1.8) * 3.1416)), 14.0) * exp(-sq(u.y / 0.5)) * front;
          A = (side * (0.12 + 0.3 * k) * (0.55 + 0.6 * frost) * front + rail * (0.2 + 0.5 * k) * (0.4 + 0.6 * front) + crest * (0.35 + 0.4 * k) + fern * 0.4 * (0.3 + 0.7 * k)) * ends; C = mix(col, vec3(1.0), crest * 0.45 + fern * 0.25); }
        else if (v_q.x < 2.0) { float k = clamp(v_q.x - 1.0, 0.0, 1.0), cr = exp(-sq((xu - k * 1.1) / 0.08)) * side; A = (cr * 0.85 + side * 0.35 * (1.0 - k)) * (1.0 - k * 0.7) * ends; C = mix(col, vec3(1.0), cr * 0.6); }
        else { float s = clamp(v_q.x - 2.0, 0.0, 1.0), sh = 0.0;
          for (int i = 0; i < 6; i++) { float fi = float(i), yy = (h1(vec2(fi, v_q.y + 1.0)) - 0.5) * 1.3, ph = fract(x * 0.3 - tt * (0.8 + 0.35 * h1(vec2(fi, 3.0))) + h1(vec2(fi, 7.0))), str = exp(-sq((u.y - yy - 0.1 * sin(x * 1.7 + tt * 3.0 + fi)) / 0.08)) * smoothstep(0.0, 0.3, ph) * (1.0 - smoothstep(0.45, 0.95, ph)); sh = max(sh, str); }
          float chev = pow(max(0.0, 1.0 - abs(fract(x * 0.7 - ay * 0.5 - tt * 1.5) - 0.5) * 5.0), 2.0) * exp(-sq(u.y / 0.5)), fl = 0.6 + 0.4 * fbm(vec2(x * 1.2 - tt * 2.2, u.y * 2.0) + v_q.y);
          A = (side * 0.13 * fl + sh * 0.55 + chev * 0.28 + rail * 0.28) * s * ends; C = mix(col, vec3(1.0), sh * 0.4); } }
      else if (v_k < 531.5) { // 531 a ring tell (uv a unit disc): v_q.x 0..1 rime ferns growing in from the rim toward the middle as the blow nears, the rim lit, a pale pool; 1 + k its strike (a frost ring racing out, a flash fading); v_q.y seed
        float fe = 1.0 - smoothstep(0.88, 1.0, r);
        if (v_q.x < 1.0) { float k = clamp(v_q.x, 0.0, 1.0), inner = 0.92 - k * 0.85, sa = mod(an + v_q.y, 1.0472) - 0.5236, reach = smoothstep(inner - 0.1, inner + 0.03, r), spoke = exp(-sq(sa * r / 0.03)) * reach, twig = exp(-sq((abs(sa) * r - 0.05 - 0.4 * (r - inner)) / 0.025)) * reach * step(0.0, r - inner);
          float rim = exp(-sq((r - 0.86) / 0.07)), fr = fbm(u * 4.0 + v_q.y), pul = 0.85 + 0.15 * sin(tt * (6.0 + 14.0 * k));
          A = ((0.1 + 0.22 * k) * (0.6 + 0.5 * fr) + reach * 0.2 + spoke * 0.45 + twig * 0.25 + rim * (0.3 + 0.45 * k) * pul) * fe; C = mix(col, vec3(1.0), spoke * 0.4 + rim * 0.25); }
        else { float k = clamp(v_q.x - 1.0, 0.0, 1.0), band = exp(-sq((r - (0.2 + 0.75 * k)) / 0.09)), fl = (1.0 - smoothstep(0.0, 0.9, r)) * sq(1.0 - k); A = (band * 0.8 + fl * 0.45) * (1.0 - k) * fe; C = mix(col, vec3(1.0), band * 0.5 + fl * 0.4); } }
      else if (v_k < 532.5) { // 532 a cone tell (uv a unit disc about its apex): v_q.x 0..1 frost filling it from the apex, streaks drawn in toward the apex, its sides lit, its far arc; 1 + k the cut (a crescent sweeping across, dying); v_q.y its middle angle, v_q.z its half spread
        float da = abs(mod(an - v_q.y + 3.1416, 6.2832) - 3.1416), spr = v_q.z, inA = 1.0 - smoothstep(spr - 0.06, spr + 0.03, da), fe = 1.0 - smoothstep(0.86, 1.0, r), ap = smoothstep(0.0, 0.1, r), sides = exp(-sq((da - spr) * max(r, 0.05) / 0.035)) * fe * ap;
        if (v_q.x < 1.0) { float k = clamp(v_q.x, 0.0, 1.0), fill = 1.0 - smoothstep(k - 0.06, k + 0.02, r), arc = exp(-sq((r - 0.86) / 0.06)) * inA, st = pow(fbm(vec2(an * 7.0 + v_q.y * 3.0, r * 3.0 + tt * 2.4)), 3.0) * 2.0;
          A = (inA * fe * ap * ((0.1 + 0.2 * k) * (0.6 + st * 0.6) + fill * 0.18) + sides * (0.3 + 0.4 * k) + arc * (0.25 + 0.4 * k)); C = mix(col, vec3(1.0), sides * 0.35 + arc * 0.3); }
        else { float k = clamp(v_q.x - 1.0, 0.0, 1.0), sw = (da / max(spr, 0.05)) * sign(mod(an - v_q.y + 3.1416, 6.2832) - 3.1416), cr = exp(-sq((sw - (1.0 - 2.0 * k)) / 0.25)) * inA * smoothstep(0.25, 0.6, r) * fe; A = (cr * 0.9 + inA * fe * ap * 0.15 * (1.0 - k)) * (1.0 - k * 0.8); C = mix(col, vec3(1.0), cr * 0.6); } }
      else if (v_k < 533.5) { // 533 an ice dart (uv.x -1 its tail .. 1 its tip, uv.y across): a faceted spike, its lit face and its shadowed face, a bright ridge and a dark rim, a short frost trail behind; v_q.x its width share
        float x = u.x, hw = 0.62 * clamp((1.0 - x) / 1.2, 0.0, 1.0) * smoothstep(-0.35, -0.15, x) * max(0.4, v_q.x), ay = abs(u.y), body = 1.0 - smoothstep(hw - 0.06, hw + 0.01, ay), rim = exp(-sq((ay - hw) / 0.045)) * step(-0.25, x);
        float trail = exp(-sq(u.y / 0.16)) * smoothstep(-1.0, -0.25, x) * (1.0 - smoothstep(-0.25, -0.1, x)), ridge = exp(-sq(u.y / 0.05)) * body;
        vec3 lit = mix(col, vec3(1.0), 0.65), shd = col * 0.62; C = u.y < 0.0 ? lit : shd; C = mix(C, vec3(1.0), ridge * 0.8); C = mix(C, vec3(0.09, 0.12, 0.22), rim * 0.75 * (1.0 - body * 0.6));
        A = max(body * 0.95, rim * 0.7) + trail * 0.4 * (1.0 - body); if (trail > body) C = mix(col, vec3(1.0), 0.45); }
      else if (v_k < 534.5) { // 534 a ball (uv a unit disc, its body 0.6 of it): v_q.x 0 a snowball (white, blue-shaded, a dark rim, glints), 1 a frost orb (pale ice round a green heart), 2 a veil bolt (green-white, soft, wisps); a soft halo of its colour round it
        float rb = 0.6, d = r / rb, body = 1.0 - smoothstep(0.9, 1.0, d), z = sqrt(max(0.0, 1.0 - d * d)); vec3 N = vec3(u / rb, z); float lam = clamp(dot(N, normalize(vec3(-0.5, -0.65, 0.6))), 0.0, 1.0), rimD = exp(-sq((d - 0.95) / 0.06)), halo = exp(-sq(max(0.0, r - rb) / 0.18)) * (1.0 - body);
        if (v_q.x < 0.5) { C = mix(vec3(0.5, 0.66, 0.84), vec3(1.0), smoothstep(0.0, 0.85, lam)); C += vec3(0.3) * pow(n2(u * 18.0 + v_q.y), 8.0) * body; C = mix(C, vec3(0.12, 0.15, 0.24), rimD * 0.8); A = max(body, rimD * 0.8) + halo * 0.25; if (body < 0.5) C = mix(C, col, 1.0 - rimD); }
        else if (v_q.x < 1.5) { float hh = exp(-d * d * 3.0); C = mix(mix(col * 0.75, vec3(1.0), lam * 0.7), vec3(0.45, 1.0, 0.75), hh * 0.6); C = mix(C, vec3(0.1, 0.14, 0.24), rimD * 0.6); A = max(body * 0.92, rimD * 0.7) + halo * 0.35; if (body < 0.5) C = mix(C, col, 1.0 - rimD); }
        else { float w = fbm(vec2(an * 2.0 - tt * 3.0, r * 4.0) + v_q.y); C = mix(col, vec3(1.0), exp(-d * d * 2.5) * 0.8); A = body * (0.7 + 0.3 * w) + halo * (0.4 + 0.3 * w); } }
      else { // 535 v_q.x 0..1 a lantern's shield round a monster (uv a unit disc: a shell of hexagonal frost cells shimmering, its rim bright), 1 + k a frost burst at age k (spikes of rime driven out from the middle, a ring racing out, a flash: a slam, a landing, a shatter), 2 + s a thread of frost light from a lantern (uv.x -1 the lantern .. 1 the shielded one, pulses running along it)
        if (v_q.x < 1.0) { float s = clamp(v_q.x, 0.0, 1.0), fe = 1.0 - smoothstep(0.9, 1.0, r); vec2 h = u * 6.0; vec2 hc = vec2(h.x + h.y * 0.577, h.y * 1.155); vec2 hf = fract(hc) - 0.5; float cell = smoothstep(0.38, 0.5, max(abs(hf.x), abs(hf.y))), shell = exp(-sq((r - 0.8) / 0.12)), pul = 0.7 + 0.3 * sin(tt * 3.0 + an * 2.0 + v_q.y);
          A = (shell * (0.3 + 0.35 * cell) * pul + (1.0 - smoothstep(0.0, 0.82, r)) * 0.08 + exp(-sq((r - 0.86) / 0.04)) * 0.35) * s * fe; C = mix(col, vec3(1.0), shell * cell * 0.5); }
        else if (v_q.x < 2.0) { float k = clamp(v_q.x - 1.0, 0.0, 1.0), fe = 1.0 - smoothstep(0.9, 1.0, r), sp = 0.0;
          for (int i = 0; i < 9; i++) { float fi = float(i), ra = fi * 0.698 + h1(vec2(fi, v_q.y)) * 0.5 + v_q.y, len = (0.45 + 0.45 * h1(vec2(fi, v_q.y + 4.0))) * smoothstep(0.0, 0.25, k), dd = abs(mod(an - ra + 3.1416, 6.2832) - 3.1416) * r, w = 0.07 * (1.0 - r / max(len, 0.01)); sp = max(sp, step(r, len) * smoothstep(w + 0.02, w * 0.3, dd) * smoothstep(0.05, 0.15, r)); }
          float ring = exp(-sq((r - (0.15 + 0.8 * k)) / 0.07)) * (1.0 - k), fl = (1.0 - smoothstep(0.0, 0.7, r)) * sq(1.0 - k);
          A = (sp * 0.9 * (1.0 - smoothstep(0.55, 1.0, k)) + ring * 0.7 + fl * 0.5) * fe; C = mix(col, vec3(1.0), sp * 0.55 + fl * 0.4); }
        else { float s = clamp(v_q.x - 2.0, 0.0, 1.0), xu = u.x * 0.5 + 0.5, th = exp(-sq(u.y / 0.18)), pl = pow(0.5 + 0.5 * sin(xu * 14.0 - tt * 6.0 + v_q.y), 6.0), ends = smoothstep(0.0, 0.12, xu) * (1.0 - smoothstep(0.88, 1.0, xu));
          A = th * (0.3 + 0.5 * pl) * s * ends; C = mix(col, vec3(1.0), pl * th * 0.4); } }
      float a = clamp(A * v_c.a, 0.0, 0.9); gl_FragColor = vec4(C * a, a); return; }
    /*</AM-FX>*/
    /*<YM-FX kinds 590..596 (v472 YM: 20u6f-yug-brood-gl.js, Rift 06's brood and its mini bosses: their tells, beams of current, shots, spore clouds and bursts). All added light over the Engine's dark hull, every edge feathered, glow only (no hard outline, no numbers); v_c its colour (violet current, teal coolant, amber heat, rose spores)>*/
    else if (v_k > 589.5 && v_k < 596.5) { float tt = u_t, an = atan(u.y, u.x);
      if (v_k < 590.5) { // 590 a lane (uv.x -1 its source .. 1 its far end, uv.y across): v_q.x 0..1 a tell (current crawling out from the source: a bright front, lit rails, filaments flickering down its middle), 1 + k its strike (a white surge racing down it, fading); v_q.y seed, v_q.z its length in its widths
        float xu = u.x * 0.5 + 0.5, ay = abs(u.y), x = xu * max(v_q.z, 1.0), side = 1.0 - smoothstep(0.5, 1.0, ay), ends = smoothstep(0.0, 0.05, xu) * (1.0 - smoothstep(0.86, 1.0, xu)), rail = exp(-sq((ay - 0.72) / 0.09)) * (1.0 - smoothstep(0.9, 1.0, ay)), fil = 0.0;
        for (int i = 0; i < 2; i++) { float fi = float(i), yy = (n2(vec2(x * 1.6 + fi * 7.0 + v_q.y, floor(tt * 12.0) + fi * 3.0)) - 0.5) * 1.1; fil = max(fil, exp(-sq((u.y - yy) / 0.06))); }
        if (v_q.x < 1.0) { float k = clamp(v_q.x, 0.0, 1.0), front = 1.0 - smoothstep(k - 0.06, k + 0.02, xu), crest = exp(-sq((xu - k) / 0.04)) * side, pul = 0.75 + 0.25 * sin(tt * (8.0 + 16.0 * k) + x);
          L = (col * (side * (0.08 + 0.2 * k) * front + rail * (0.18 + 0.45 * k) * (0.4 + 0.6 * front) * pul + fil * front * side * (0.25 + 0.45 * k)) + vec3(1.0) * crest * (0.3 + 0.4 * k)) * ends; }
        else { float k = clamp(v_q.x - 1.0, 0.0, 1.0), cr = exp(-sq((xu - k * 1.1) / 0.08)) * side; L = (col * (side * 0.4 * (1.0 - k) + fil * side * 0.6) + vec3(1.0) * cr * 0.7) * (1.0 - k * 0.75) * ends; } }
      else if (v_k < 591.5) { // 591 a ring tell (uv a unit disc): v_q.x 0..1 current closing in from the rim (arcs crawling round it, a hex mesh lighting toward the middle as the blow nears), 1 + k its strike (a ring of current racing out, a flash fading); v_q.y seed
        float fe = 1.0 - smoothstep(0.86, 1.0, r);
        if (v_q.x < 1.0) { float k = clamp(v_q.x, 0.0, 1.0), inner = 0.9 - k * 0.8, reach = smoothstep(inner - 0.12, inner + 0.02, r); vec2 h = u * 5.0, hc = vec2(h.x + h.y * 0.577, h.y * 1.155), hf = abs(fract(hc) - 0.5); float cell = smoothstep(0.4, 0.5, max(hf.x, hf.y));
          float rim = exp(-sq((r - 0.84) / 0.06)), arc = pow(n2(vec2(an * 6.0 + v_q.y, floor(tt * 10.0))), 4.0) * exp(-sq((r - 0.84) / 0.12)) * 2.0, pul = 0.8 + 0.2 * sin(tt * (7.0 + 15.0 * k));
          L = (col * ((0.05 + 0.14 * k) + cell * reach * (0.18 + 0.3 * k) + rim * (0.3 + 0.45 * k) * pul + arc * (0.3 + 0.4 * k)) + vec3(1.0) * (rim * 0.15 + arc * 0.2) * k) * fe; }
        else { float k = clamp(v_q.x - 1.0, 0.0, 1.0), band = exp(-sq((r - (0.2 + 0.75 * k)) / 0.08)), fl = (1.0 - smoothstep(0.0, 0.85, r)) * sq(1.0 - k); L = (col * (band * 0.8 + fl * 0.4) + vec3(1.0) * (band * 0.35 + fl * 0.35)) * (1.0 - k) * fe; } }
      else if (v_k < 592.5) { // 592 a cone tell (uv a unit disc about its apex): v_q.x 0..1 filling from the apex, streaks drawn along it, its sides lit, its far arc; 1 + k the spray (a crescent racing out, dying); v_q.y its middle angle, v_q.z its half spread
        float da = abs(mod(an - v_q.y + 3.1416, 6.2832) - 3.1416), spr = v_q.z, inA = 1.0 - smoothstep(spr - 0.06, spr + 0.03, da), fe = 1.0 - smoothstep(0.86, 1.0, r), ap = smoothstep(0.0, 0.1, r), sides = exp(-sq((da - spr) * max(r, 0.05) / 0.035)) * fe * ap;
        if (v_q.x < 1.0) { float k = clamp(v_q.x, 0.0, 1.0), fill = 1.0 - smoothstep(k - 0.06, k + 0.02, r), arc = exp(-sq((r - 0.86) / 0.06)) * inA, st = pow(fbm(vec2(an * 7.0 + v_q.y * 3.0, r * 3.0 - tt * 2.4)), 3.0) * 2.0;
          L = col * (inA * fe * ap * ((0.06 + 0.16 * k) * (0.6 + st * 0.6) + fill * 0.14) + sides * (0.3 + 0.4 * k) + arc * (0.25 + 0.4 * k)) + vec3(1.0) * (sides * 0.12 + arc * 0.12) * k; }
        else { float k = clamp(v_q.x - 1.0, 0.0, 1.0), cr = exp(-sq((r - k) / 0.12)) * inA * fe; L = (col * (cr * 0.8 + inA * fe * ap * 0.15 * (1.0 - k)) + vec3(1.0) * cr * 0.3) * (1.0 - k * 0.8); } }
      else if (v_k < 593.5) { // 593 a beam of current (uv.x -1 .. 1 along, uv.y across): three jagged filaments flickering between its ends, a soft glow round them, white-hot cores; v_q.x its strength, v_q.y seed, v_q.z its length in its widths (the jag's scale)
        float xu = u.x * 0.5 + 0.5, x = xu * max(v_q.z, 1.0), ends = smoothstep(0.0, 0.04, xu) * (1.0 - smoothstep(0.96, 1.0, xu)) * (1.0 - smoothstep(0.85, 1.0, abs(u.y))), env0 = sin(clamp(xu, 0.0, 1.0) * 3.1416), s = clamp(v_q.x, 0.0, 1.5), fl = 0.0, cor = 0.0;
        for (int i = 0; i < 3; i++) { float fi = float(i), ph = floor(tt * 14.0 + fi * 0.37), yy = ((n2(vec2(x * 1.3 + fi * 5.1 + v_q.y, ph)) - 0.5) * 1.1 + (n2(vec2(x * 4.1 - fi * 2.3, ph + 3.0)) - 0.5) * 0.4) * env0, d = abs(u.y - yy);
          fl = max(fl, exp(-sq(d / (0.08 - fi * 0.018)))); cor = max(cor, exp(-sq(d / 0.025))); }
        L = (col * (fl * 0.85 + exp(-sq(u.y / 0.55)) * 0.3) + vec3(1.0) * cor * 0.8) * ends * s * (0.85 + 0.15 * sin(tt * 40.0 + v_q.y)); }
      else if (v_k < 594.5) { // 594 a shot (uv a unit disc, its core 0.4 of it): v_q.x 0 a bolt of current (a white-hot core in its colour, arcs flicking out of it, a soft halo), 1 a blob of coolant (a glassy drop, its highlight); v_q.y seed
        float d = r / 0.4, core = exp(-d * d * 1.6), halo = exp(-r * 3.2) * 0.6, fe = 1.0 - smoothstep(0.8, 1.0, r);
        if (v_q.x < 0.5) { float ph = floor(tt * 18.0 + v_q.y), arcs = 0.0; for (int i = 0; i < 3; i++) { float fi = float(i), a0 = h1(vec2(ph, fi + v_q.y)) * 6.2832, da = abs(mod(an - a0 - (n2(vec2(r * 6.0, ph + fi)) - 0.5) * 1.2 + 3.1416, 6.2832) - 3.1416) * r; arcs = max(arcs, exp(-sq(da / 0.03)) * (1.0 - smoothstep(0.3, 0.95, r)) * step(0.15, r)); }
          L = (col * (halo + core * 0.6 + arcs * 0.7) + vec3(1.0) * (core * 0.9 + arcs * 0.35)) * fe; }
        else { float z = sqrt(max(0.0, 1.0 - d * d)), body = 1.0 - smoothstep(0.85, 1.0, d), lam = clamp(dot(vec3(u / 0.4, z), normalize(vec3(-0.5, -0.6, 0.6))), 0.0, 1.0), hl = pow(lam, 18.0);
          L = (col * (halo * 0.8 + body * (0.35 + 0.4 * lam)) + vec3(1.0) * (hl * 0.9 * body + core * 0.25)) * fe; } }
      else if (v_k < 595.5) { // 595 a burst of current at age v_q.x (0..1: forks of lightning thrown out from the middle, a ring racing out, a flash: a slam, a landing, a hatching); v_q.y seed
        float k = clamp(v_q.x, 0.0, 1.0), fe = 1.0 - smoothstep(0.88, 1.0, r), fk = 0.0, ph = floor(tt * 16.0);
        for (int i = 0; i < 7; i++) { float fi = float(i), ra = fi * 0.8976 + h1(vec2(fi, v_q.y)) * 0.6 + v_q.y, len = (0.45 + 0.5 * h1(vec2(fi, v_q.y + 4.0))) * smoothstep(0.0, 0.3, k), wob = (n2(vec2(r * 7.0 + fi * 3.0, ph + fi)) - 0.5) * 0.9 * r, dd = abs(mod(an - ra + 3.1416, 6.2832) - 3.1416) * r - wob * 0.3; fk = max(fk, (1.0 - smoothstep(len - 0.08, len, r)) * exp(-sq(dd / 0.03)) * smoothstep(0.03, 0.12, r)); }
        float ring = exp(-sq((r - (0.12 + 0.8 * k)) / 0.07)) * (1.0 - k), fl = (1.0 - smoothstep(0.0, 0.6, r)) * sq(1.0 - k);
        L = (col * (fk * 0.8 * (1.0 - smoothstep(0.5, 1.0, k)) + ring * 0.7 + fl * 0.5) + vec3(1.0) * (fk * 0.4 * (1.0 - k) + fl * 0.45)) * fe; }
      else { // 596 a cloud of spores (uv a unit disc: the cloud's reach): slow billows of rose mist turning over themselves, brighter motes drifting up through it, its rim soft; v_q.x its strength (0..1), v_q.y seed
        float s = clamp(v_q.x, 0.0, 1.0), fe = 1.0 - smoothstep(0.55, 1.0, r), b = fbm(vec2(an * 1.6 + tt * 0.25 + v_q.y, r * 2.4 - tt * 0.35)) * 0.7 + fbm(u * 2.2 + vec2(tt * 0.15, -tt * 0.2) + v_q.y) * 0.5, mo = 0.0;
        for (int i = 0; i < 6; i++) { float fi = float(i); vec2 c0 = vec2(h1(vec2(fi, v_q.y)) - 0.5, fract(h1(vec2(fi + 3.0, v_q.y)) - tt * (0.08 + 0.06 * h1(vec2(fi, 9.0)))) * 2.0 - 1.0) * vec2(1.4, 1.6); mo = max(mo, exp(-dot(u - c0, u - c0) / 0.004)); }
        L = (col * (smoothstep(0.35, 1.0, b) * 0.55 + 0.08) + mix(col, vec3(1.0), 0.6) * mo * 0.6) * fe * s; } }
    /*</YM-FX>*/
    /*<LM-FX kinds 640..647 (v474 LM: 20zb5-lib-brood-gl.js, Rift 07's brood and its mini bosses: their tells, shots, ink pools, bursts, the seraphlings' holy fire, dash streaks, the teetering shelves' fall lines and the false folios' glint). All laid over (solid: the Library's floors are parchment, white marble and near-white cloud, where added light would not show), every edge feathered, glow only (no hard outline, no numbers); v_c its colour (ink violet, deep gold, burgundy, holy amber)>*/
    else if (v_k > 639.5 && v_k < 647.5) { float tt = u_t, an = atan(u.y, u.x), A = 0.0; vec3 C = col;
      float cel = step(99.5, v_q.y); vec3 PRL = vec3(1.0, 0.92, 0.97), LIL = vec3(0.82, 0.73, 1.0);   // v539 LP: seed + 100 a celestial tell (pink light: soft, no script, pearl inside, lilac rim, motes)
      if (v_k < 640.5) { // 640 a lane (uv.x -1 its source .. 1 its far end, uv.y across): v_q.x 0..1 a tell (an ink stroke written out from the source: a wash filling behind a bright nib, rails of script dashes), 1 + k its strike (a stroke racing down it, fading), 2 + s a teetering shelf's fall line at strength s (a soft band, chevrons drifting the way it falls); v_q.y seed, v_q.z its length in its widths
        float xu = u.x * 0.5 + 0.5, ay = abs(u.y), x = xu * max(v_q.z, 1.0), side = 1.0 - smoothstep(0.55, 1.0, ay), ends = smoothstep(0.0, 0.05, xu) * (1.0 - smoothstep(0.86, 1.0, xu));
        float rail = exp(-sq((ay - 0.74) / (0.08 + 0.06 * cel))) * mix(0.45 + 0.55 * step(0.38, n2(vec2(x * 5.0 + v_q.y, floor(u.y * 2.0 + 1.0) * 7.0))), 0.6, cel);
        if (v_q.x < 1.0) { float k = clamp(v_q.x, 0.0, 1.0), front = 1.0 - smoothstep(k - 0.05, k + 0.02, xu), nib = exp(-sq((xu - k) / 0.03)) * side, wash = 0.75 + 0.5 * fbm(vec2(x * 1.6 + v_q.y, u.y * 1.4 + tt * 0.6));
          A = (side * (0.1 + 0.24 * k) * front * wash + rail * (0.22 + 0.42 * k) * (0.35 + 0.65 * front) + nib * (0.5 + 0.35 * k)) * ends; C = mix(col, mix(vec3(1.0, 0.97, 0.9), PRL, cel), nib * (0.25 + 0.4 * cel) + cel * side * front * 0.35); }
        else if (v_q.x < 2.0) { float k = clamp(v_q.x - 1.0, 0.0, 1.0), cr = exp(-sq((xu - k * 1.1) / 0.08)) * side; A = (side * 0.42 * (1.0 - k) + cr * 0.65) * (1.0 - k * 0.7) * ends * (1.0 - 0.25 * cel); C = mix(col, mix(vec3(1.0, 0.97, 0.9), PRL, cel), cr * (0.25 + 0.4 * cel)); }
        else { float s = clamp(v_q.x - 2.0, 0.0, 1.0), chev = smoothstep(0.6, 0.8, fract(x * 0.9 - ay * 0.55 - tt * 1.4)) * (1.0 - smoothstep(0.65, 0.95, ay)); A = (side * 0.14 + rail * 0.3 + chev * 0.32) * s * ends; } }
      else if (v_k < 641.5) { // 641 a ring tell (uv a unit disc): v_q.x 0..1 a band of script round the rim, a wash creeping in toward the middle as the blow nears; 1 + k its strike (an ink splash ring racing out, the wash fading); v_q.y seed
        float fe = 1.0 - smoothstep(0.86, 1.0, r);
        if (cel > 0.5) { // (celestial: a feathered rose rim, a pearl wash rising to the middle, a lilac haze at the edge, a few motes twinkling; its strike a soft pearl ring)
          vec2 mc = vec2(an * 2.546 + v_q.y, r * 6.0 - tt * 0.8); float mh = h1(floor(mc) + v_q.y), mt = step(0.82, mh) * exp(-dot(fract(mc) - 0.5, fract(mc) - 0.5) / 0.018) * (0.5 + 0.5 * sin(tt * 7.0 + mh * 40.0)) * (1.0 - smoothstep(0.75, 0.95, r));
          if (v_q.x < 1.0) { float k = clamp(v_q.x, 0.0, 1.0), band = exp(-sq((r - 0.8) / 0.1)), wash = 1.0 - smoothstep(0.0, 0.85, r), haze = exp(-sq((r - 0.93) / 0.06));
            A = ((0.05 + 0.1 * k) * (1.0 - smoothstep(0.7, 0.95, r)) + band * (0.26 + 0.32 * k) + wash * k * k * 0.3 + haze * 0.12 + mt * 0.4) * fe; C = mix(mix(col, LIL, haze * 0.7), PRL, clamp(wash * k * 0.8 + mt, 0.0, 1.0)); }
          else { float k = clamp(v_q.x - 1.0, 0.0, 1.0), band = exp(-sq((r - (0.25 + 0.7 * k)) / 0.1)), fl = (1.0 - smoothstep(0.0, 0.8, r)) * sq(1.0 - k); A = (band * 0.5 + fl * 0.3) * (1.0 - k) * fe; C = mix(col, PRL, fl * 0.7 + band * 0.3); } }
        else if (v_q.x < 1.0) { float k = clamp(v_q.x, 0.0, 1.0), inner = 0.9 - k * 0.82, reach = smoothstep(inner - 0.14, inner + 0.02, r), band = exp(-sq((r - 0.82) / 0.07)), dash = step(0.36, n2(vec2(an * 7.0 + v_q.y + tt * 0.4, floor(r * 10.0)))), lines = exp(-sq((fract(r * 5.0 - tt * 0.3) - 0.5) / 0.12)) * reach;
          A = ((0.05 + 0.12 * k) + reach * (0.12 + 0.24 * k) + band * (0.3 + 0.4 * k) * (0.5 + 0.5 * dash) + lines * 0.08) * fe; }
        else { float k = clamp(v_q.x - 1.0, 0.0, 1.0), rr0 = 0.2 + 0.75 * k + (n2(vec2(an * 5.0, v_q.y)) - 0.5) * 0.08, band = exp(-sq((r - rr0) / 0.08)), fl = (1.0 - smoothstep(0.0, 0.85, r)) * sq(1.0 - k); A = (band * 0.75 + fl * 0.4) * (1.0 - k) * fe; C = mix(col, vec3(1.0, 0.97, 0.9), fl * 0.2); } }
      else if (v_k < 642.5) { // 642 a cone tell (uv a unit disc about its apex): v_q.x 0..1 filling from the apex, pages' streaks along it, its sides and far arc inked; 1 + k the throw (a crescent racing out); v_q.y its middle angle, v_q.z its half spread
        float da = abs(mod(an - v_q.y + 3.1416, 6.2832) - 3.1416), spr = v_q.z, inA = 1.0 - smoothstep(spr - 0.06, spr + 0.03, da), fe = 1.0 - smoothstep(0.86, 1.0, r), ap = smoothstep(0.0, 0.1, r), sides = exp(-sq((da - spr) * max(r, 0.05) / 0.035)) * fe * ap;
        if (v_q.x < 1.0) { float k = clamp(v_q.x, 0.0, 1.0), fill = 1.0 - smoothstep(k - 0.06, k + 0.02, r), arc = exp(-sq((r - 0.86) / 0.06)) * inA, st = pow(fbm(vec2(an * 7.0 + v_q.y * 3.0, r * 3.0 - tt * 2.0)), 3.0) * 2.0;
          A = inA * fe * ap * ((0.07 + 0.16 * k) * (0.6 + st * 0.6) + fill * 0.16) + sides * (0.3 + 0.4 * k) + arc * (0.25 + 0.4 * k); }
        else { float k = clamp(v_q.x - 1.0, 0.0, 1.0), cr = exp(-sq((r - k) / 0.12)) * inA * fe; A = (cr * 0.75 + inA * fe * ap * 0.15 * (1.0 - k)) * (1.0 - k * 0.8); } }
      else if (v_k < 643.5) { // 643 a shot (uv: x along its flight): v_q.x 0 a page dart (a folded paper arrowhead, its crease, an inked rim, a soft wake of its colour), 1 a bead of holy light (a white-gold core, four soft rays, a halo); v_q.y seed
        float fe = 1.0 - smoothstep(0.8, 1.0, r);
        if (v_q.x < 0.5) { float hw = (0.62 - u.x) * 0.5, inside = smoothstep(0.0, 0.05, hw - abs(u.y)) * step(-0.52, u.x), rim = inside * (1.0 - smoothstep(0.0, 0.07, hw - abs(u.y))), crease = exp(-sq(u.y / 0.03)) * inside, wake = exp(-sq(u.y / 0.22)) * smoothstep(-1.0, -0.2, u.x) * (1.0 - smoothstep(-0.3, 0.2, u.x));
          vec3 paper = mix(vec3(0.98, 0.95, 0.86), vec3(0.85, 0.78, 0.62), step(0.0, u.y) * 0.5 + crease * 0.4); C = mix(mix(col, paper, inside), vec3(0.16, 0.11, 0.2), rim * 0.85); A = (inside * 0.95 + wake * 0.35 * (1.0 - inside) + exp(-r * 3.0) * 0.15 * (1.0 - inside)) * fe; }
        else { float core = exp(-sq(r / 0.18)), ray = pow(max(abs(cos(an * 2.0 + tt * 3.0 + v_q.y)), 0.0), 18.0) * exp(-r * 2.6), halo = exp(-r * 3.4); C = mix(mix(col, LIL, smoothstep(0.35, 0.8, r) * 0.6), PRL, core * 0.85 + ray * 0.35); A = (core * 0.9 + ray * 0.35 + halo * 0.35) * fe; } }   // (v539 LP: a bead of celestial pink light)
      else if (v_k < 644.5) { // 644 a pool of ink on the floor (uv a unit disc, squashed by its quad): a ragged blot, its rim darker, a wet violet gloss, a few drips round it; v_q.x its strength (0..1), v_q.y seed
        float s = clamp(v_q.x, 0.0, 1.0), edge0 = 0.72 + 0.16 * fbm(vec2(an * 1.6 + v_q.y, v_q.y)) + 0.05 * sin(an * 5.0 + v_q.y), body = 1.0 - smoothstep(edge0 - 0.07, edge0, r), dr = 0.0;
        for (int i = 0; i < 4; i++) { float fi = float(i); vec2 c0 = vec2(cos(fi * 1.9 + v_q.y), sin(fi * 1.9 + v_q.y)) * (0.8 + 0.12 * h1(vec2(fi, v_q.y))); dr = max(dr, 1.0 - smoothstep(0.05, 0.11, length(u - c0))); }
        float gloss = exp(-sq((r - edge0 * 0.55) / 0.12)) * smoothstep(0.2, 0.9, n2(vec2(an * 2.0 + v_q.y, tt * 0.3))) * body;
        C = mix(col, vec3(0.62, 0.48, 0.95), gloss * 0.6); A = (body * (0.62 + 0.25 * smoothstep(edge0 - 0.2, edge0, r)) + dr * 0.55) * s; }
      else if (v_k < 645.5) { // 645 a burst at age v_q.x (0..1; uv a unit disc): v_q.z 0 a splash of ink (drops thrown out, a ring, spatters), 1 a flash of gold light (rays, a ring, a soft flash); v_q.y seed
        float k = clamp(v_q.x, 0.0, 1.0), fe = 1.0 - smoothstep(0.88, 1.0, r), ring = exp(-sq((r - (0.12 + 0.8 * k)) / 0.07)) * (1.0 - k), fl = (1.0 - smoothstep(0.0, 0.6, r)) * sq(1.0 - k), sp = 0.0;
        if (v_q.z < 0.5) { for (int i = 0; i < 8; i++) { float fi = float(i), ra = fi * 0.785 + h1(vec2(fi, v_q.y)) * 0.6 + v_q.y, rd = (0.25 + 0.6 * h1(vec2(fi, v_q.y + 4.0))) * smoothstep(0.0, 0.45, k); vec2 c0 = vec2(cos(ra), sin(ra)) * rd; sp = max(sp, 1.0 - smoothstep(0.05, 0.1 + 0.04 * (1.0 - k), length(u - c0))); }
          A = (sp * 0.8 * (1.0 - smoothstep(0.6, 1.0, k)) + ring * 0.55 + fl * 0.5) * fe; }
        else { for (int i = 0; i < 6; i++) { float fi = float(i), ra = fi * 1.047 + v_q.y, dd = abs(mod(an - ra + 3.1416, 6.2832) - 3.1416) * r; sp = max(sp, exp(-sq(dd / 0.04)) * (1.0 - smoothstep(0.3, 0.95 * smoothstep(0.0, 0.3, k), r))); }
          A = (sp * 0.6 * (1.0 - k) + ring * 0.65 + fl * 0.55) * fe; C = mix(col, vec3(1.0, 0.98, 0.9), fl * 0.5 + sp * 0.3); } }
      else if (v_k < 646.5) { // 646 holy fire (uv.x -1 .. 1 across its column, uv.y -1 its top .. 1 its foot): a column of celestial pink light falling, streaks running down it, a pool of light where it lands; v_q.x 0..1 its life, v_q.y seed
        // (v539 LP: celestial pink light: rose at its feathered edges, a pearl white-pink core, a faint lilac halo, fine motes drifting down (v_q.z 1 lowFx: none), a soft pool where it lands)
        float k = sin(3.1416 * clamp(v_q.x, 0.0, 1.0)), yy = u.y * 0.5 + 0.5, w = 0.3 + 0.1 * yy, vis = smoothstep(0.0, 0.3, yy) * (1.0 - smoothstep(0.84, 0.93, yy)), col0 = exp(-sq(u.x / w)) * vis, core = exp(-sq(u.x / (w * 0.3))) * smoothstep(0.08, 0.4, yy) * (1.0 - smoothstep(0.85, 0.93, yy)), halo = exp(-sq(u.x / 0.72)) * vis;
        float st = smoothstep(0.6, 0.92, fbm(vec2(u.x * 3.0 + v_q.y, yy * 2.5 - tt * 3.0))), pool = exp(-(sq(u.x / 0.8) + sq((yy - 0.9) / 0.07)));
        vec2 mc = vec2(u.x * 6.0, yy * 14.0 - tt * 4.0); float mh = h1(floor(mc) + v_q.y), mt = step(0.86, mh) * exp(-dot(fract(mc) - 0.5, fract(mc) - 0.5) / 0.02) * vis * (1.0 - smoothstep(0.2, 1.0, abs(u.x))) * (1.0 - step(0.5, v_q.z));
        C = mix(LIL, col, clamp(col0 * 1.4 + pool, 0.0, 1.0)); C = mix(C, PRL, clamp(core * 0.85 + pool * 0.35 + mt * 0.8, 0.0, 1.0)); A = (halo * 0.1 + col0 * (0.32 + 0.22 * st) + core * 0.38 + pool * 0.45 + mt * 0.5) * k; }
      else { // 647 v_q.x 0..1 a dash streak (uv.x -1 its tail .. 1 its head, uv.y across: speed lines tapering back), 2 + s a glint at strength s (a four-pointed twinkle, a soft bloom); v_q.y seed
        if (v_q.x < 1.0) { float s = clamp(v_q.x, 0.0, 1.0), xu = u.x * 0.5 + 0.5, ln = 0.0; for (int i = 0; i < 3; i++) { float fi = float(i), yy = (h1(vec2(fi, v_q.y)) - 0.5) * 1.2; ln = max(ln, exp(-sq((u.y - yy) / (0.07 + 0.05 * xu))) * smoothstep(0.1 + 0.25 * h1(vec2(fi + 3.0, v_q.y)), 1.0, xu)); }
          A = (ln * 0.55 + exp(-sq(u.y / 0.45)) * 0.18 * xu) * s * (1.0 - smoothstep(0.92, 1.0, xu)) * smoothstep(0.0, 0.2, xu); }
        else { float s = clamp(v_q.x - 2.0, 0.0, 1.0), st = exp(-abs(u.x) * 9.0) * exp(-abs(u.y) * 2.2) + exp(-abs(u.y) * 9.0) * exp(-abs(u.x) * 2.2), bl = exp(-r * 3.5); C = mix(col, vec3(1.0, 0.99, 0.94), st); A = (st * 0.9 + bl * 0.35) * s * (1.0 - smoothstep(0.85, 1.0, r)); } }
      float a = clamp(A * v_c.a, 0.0, 0.9); gl_FragColor = vec4(C * a, a); return; }
    /*</LM-FX>*/
    /*<HM-FX kinds 720..726 (v476 HM: 20zi5-moon-brood-gl.js, Rift 08's brood and its mini bosses: their tells, shots, tide pools, bursts, dash streaks and burrow furrows). All laid over (solid: the Moon's floors are pale regolith, dark moonstone and white marble), every edge feathered, glow only (no hard outline, no numbers); v_c its colour (each land's own: deep indigo and moonstone on the pale lands, pale moonlight on the dark)>*/
    else if (v_k > 719.5 && v_k < 726.5) { float tt = u_t, an = atan(u.y, u.x), A = 0.0; vec3 C = col; vec3 WH = vec3(0.97, 0.98, 1.0);
      if (v_k < 720.5) { // 720 a lane (uv.x -1 its source .. 1 its far end, uv.y across): v_q.x 0..1 a tell (a band of moonlight filling out from the source behind a bright crescent front, two soft rails, dust drifting along it), 1 + k its strike (a streak racing down it, the band fading); v_q.y seed, v_q.z its length in its widths
        float xu = u.x * 0.5 + 0.5, ay = abs(u.y), x = xu * max(v_q.z, 1.0), side = 1.0 - smoothstep(0.6, 1.0, ay), ends = smoothstep(0.0, 0.06, xu) * (1.0 - smoothstep(0.88, 1.0, xu));
        float rail = exp(-sq((ay - 0.78) / 0.1)), dust = smoothstep(0.55, 0.85, fbm(vec2(x * 1.3 - tt * 0.8 + v_q.y, u.y * 1.6)));
        if (v_q.x < 1.0) { float k = clamp(v_q.x, 0.0, 1.0), front = 1.0 - smoothstep(k - 0.04, k + 0.02, xu), cres = exp(-sq((xu - k + sq(u.y) * 0.05) / 0.025)) * side;
          A = (side * (0.1 + 0.26 * k) * front * (0.8 + 0.4 * dust) + rail * (0.25 + 0.4 * k) * (0.4 + 0.6 * front) + cres * (0.45 + 0.4 * k)) * ends; C = mix(col, WH, cres * 0.3); }
        else { float k = clamp(v_q.x - 1.0, 0.0, 1.0), cr = exp(-sq((xu - k * 1.1) / 0.07)) * side; A = (side * 0.4 * (1.0 - k) * (0.8 + 0.4 * dust) + cr * 0.7) * (1.0 - k * 0.7) * ends; C = mix(col, WH, cr * 0.35); } }
      else if (v_k < 721.5) { // 721 a ring tell (uv a unit disc): v_q.x 0..1 the tell, v_q.z its kind: 0 a landing (the leaper's soft shadow growing in the middle as it falls, a rim of light), 1 a pull (streaks spiralling in), 2 water (ripples running in), 3 an eruption (cracks of light spreading from the middle); 1 + k its strike (0 / 3 a shock of dust racing out with grit, 1 a flare with rays, 2 a splash ring); v_q.y seed
        float fe = 1.0 - smoothstep(0.86, 1.0, r), sty = v_q.z, band = exp(-sq((r - 0.84) / 0.07));
        if (v_q.x < 1.0) { float k = clamp(v_q.x, 0.0, 1.0), wash = (0.06 + 0.14 * k) * fe, mot = 0.0;
          if (sty < 0.5) { float sh = 1.0 - smoothstep(0.05 + 0.5 * k, 0.2 + 0.62 * k, r); mot = sh * (0.25 + 0.5 * k); C = mix(col, col * 0.45, sh * 0.6); }
          else if (sty < 1.5) { float sp = smoothstep(0.6, 0.95, fract(an * 0.9549 + r * 1.6 + tt * 0.9 + v_q.y)) * smoothstep(0.08, 0.3, r); mot = sp * (0.2 + 0.25 * k); }
          else if (sty < 2.5) { float rp = exp(-sq((fract(r * 3.0 + tt * 0.9) - 0.5) / 0.14)) * smoothstep(0.05, 0.3, r); mot = rp * (0.12 + 0.2 * k); }
          else { float ck = 0.0; for (int i = 0; i < 6; i++) { float fi = float(i), ra = fi * 1.047 + h1(vec2(fi, v_q.y)) * 0.7, dd = abs(mod(an - ra - (n2(vec2(r * 5.0, fi + v_q.y)) - 0.5) * 0.9 + 3.1416, 6.2832) - 3.1416) * r; ck = max(ck, exp(-sq(dd / 0.025)) * (1.0 - smoothstep(k * 0.85, k * 0.85 + 0.06, r))); } mot = ck * 0.75; C = mix(col, WH, ck * 0.3); }
          A = (wash + band * (0.3 + 0.45 * k) + mot) * fe; }
        else { float k = clamp(v_q.x - 1.0, 0.0, 1.0), rr0 = 0.18 + 0.78 * k + (n2(vec2(an * 5.0, v_q.y)) - 0.5) * 0.08, ring = exp(-sq((r - rr0) / 0.08)), fl = (1.0 - smoothstep(0.0, 0.8, r)) * sq(1.0 - k), gr = 0.0;
          if (sty < 0.5 || sty > 2.5) { for (int i = 0; i < 8; i++) { float fi = float(i), ra = fi * 0.785 + h1(vec2(fi, v_q.y)) * 0.6, rd = (0.3 + 0.6 * h1(vec2(fi, v_q.y + 4.0))) * smoothstep(0.0, 0.5, k); gr = max(gr, 1.0 - smoothstep(0.03, 0.07, length(u - vec2(cos(ra), sin(ra)) * rd))); } }
          else if (sty < 1.5) { for (int i = 0; i < 6; i++) { float fi = float(i), dd = abs(mod(an - fi * 1.047 - v_q.y + 3.1416, 6.2832) - 3.1416) * r; gr = max(gr, exp(-sq(dd / 0.04)) * (1.0 - smoothstep(0.3, 0.95 * smoothstep(0.0, 0.3, k), r))); } }
          else { ring *= 0.8 + 0.4 * n2(vec2(an * 9.0, v_q.y)); }
          A = (ring * 0.7 + fl * 0.4 + gr * 0.55 * (1.0 - k)) * (1.0 - k) * fe; C = mix(col, WH, fl * 0.3 + gr * 0.2); } }
      else if (v_k < 722.5) { // 722 a cone tell (uv a unit disc about its apex): v_q.x 0..1 filling from the apex, its sides and far arc lit like a crescent blade's edge; 1 + k the sweep (a crescent of light sweeping across it from one side to the other); v_q.y its middle angle, v_q.z its half spread
        float da = mod(an - v_q.y + 3.1416, 6.2832) - 3.1416, spr = v_q.z, inA = 1.0 - smoothstep(spr - 0.06, spr + 0.03, abs(da)), fe = 1.0 - smoothstep(0.86, 1.0, r), ap = smoothstep(0.0, 0.1, r), sides = exp(-sq((abs(da) - spr) * max(r, 0.05) / 0.035)) * fe * ap;
        if (v_q.x < 1.0) { float k = clamp(v_q.x, 0.0, 1.0), fill = 1.0 - smoothstep(k - 0.06, k + 0.02, r), arc = exp(-sq((r - 0.86) / 0.05)) * inA, st = smoothstep(0.55, 0.85, fbm(vec2(an * 6.0 + v_q.y * 3.0, r * 3.0 - tt * 1.5)));
          A = inA * fe * ap * ((0.07 + 0.16 * k) * (0.7 + st * 0.5) + fill * 0.16) + sides * (0.25 + 0.35 * k) + arc * (0.35 + 0.45 * k); C = mix(col, WH, arc * 0.3); }
        else { float k = clamp(v_q.x - 1.0, 0.0, 1.0), sw = -spr + 2.0 * spr * smoothstep(0.0, 0.7, k), bl = exp(-sq((da - sw) * max(r, 0.1) / 0.12)) * inA * fe * smoothstep(0.25, 0.6, r), trail = smoothstep(sw, -spr, da) * inA * fe * ap;
          A = (bl * 0.8 + trail * 0.18 * (1.0 - k)) * (1.0 - smoothstep(0.7, 1.0, k)); C = mix(col, WH, bl * 0.45); } }
      else if (v_k < 723.5) { // 723 a shot (uv: x along its flight): v_q.x 0 an orb of moonlight (a white core, a pale halo, a crescent's sheen on it), 1 a bubble of tide (a glassy drop, its rim and highlight, a wake); v_q.y seed
        float fe = 1.0 - smoothstep(0.8, 1.0, r);
        if (v_q.x < 0.5) { float core = exp(-sq(r / 0.22)), halo = exp(-r * 3.4), cres = smoothstep(0.02, 0.0, abs(length(u - vec2(0.08, -0.06)) - 0.3)) * step(length(u - vec2(-0.05, 0.05)), 0.32), wake = exp(-sq(u.y / 0.18)) * smoothstep(-1.0, -0.2, u.x) * (1.0 - smoothstep(-0.25, 0.1, u.x));
          C = mix(col, WH, core * 0.85 + cres * 0.5); A = (core * 0.95 + halo * 0.45 + cres * 0.4 + wake * 0.3) * fe; }
        else { float d = r / 0.5, body = 1.0 - smoothstep(0.85, 1.0, d), rim = exp(-sq((d - 0.92) / 0.08)), hl = exp(-(sq(u.x + 0.16) + sq(u.y + 0.16)) / 0.006), wake = exp(-sq(u.y / 0.2)) * smoothstep(-1.0, -0.3, u.x) * (1.0 - smoothstep(-0.45, -0.1, u.x));
          C = mix(col, WH, rim * 0.5 + hl); A = (body * 0.38 + rim * 0.55 + hl * 0.9 + wake * 0.25) * fe; } }
      else if (v_k < 724.5) { // 724 a pool of tide water on the floor (uv a unit disc, squashed by its quad): a ragged silver-teal pool, ripples turning in it, glints, a soft darker rim; v_q.x its strength (0..1), v_q.y seed
        float s = clamp(v_q.x, 0.0, 1.0), edge0 = 0.74 + 0.14 * fbm(vec2(an * 1.6 + v_q.y, v_q.y)) + 0.04 * sin(an * 5.0 + v_q.y + tt), body = 1.0 - smoothstep(edge0 - 0.08, edge0, r);
        float rp = exp(-sq((fract(r * 3.5 - tt * 0.45 + 0.2 * n2(vec2(an * 2.0, v_q.y))) - 0.5) / 0.1)) * body, gli = smoothstep(0.82, 0.95, n2(u * 9.0 + vec2(tt * 0.7, v_q.y))) * body, lip = exp(-sq((r - edge0 + 0.05) / 0.05));
        C = mix(col, WH, rp * 0.35 + gli * 0.7); A = (body * 0.38 + rp * 0.18 + gli * 0.35 + lip * 0.3) * s; }
      else if (v_k < 725.5) { // 725 a burst at age v_q.x (0..1; uv a unit disc): v_q.z 0 a shock of moon dust (a ring of dust, grit thrown out, a soft flash), 1 a flare of moonlight (rays, a ring, a flash), 2 a splash (drops thrown out, a ring), 3 an implosion (a ring collapsing into the middle, then a flash); v_q.y seed
        float k = clamp(v_q.x, 0.0, 1.0), fe = 1.0 - smoothstep(0.88, 1.0, r), sty = v_q.z, sp = 0.0;
        if (sty > 2.5) { float rr0 = 0.95 * (1.0 - smoothstep(0.0, 0.6, k)), ring = exp(-sq((r - rr0) / (0.06 + 0.05 * (1.0 - k)))) * (1.0 - smoothstep(0.55, 0.65, k)), fl = (1.0 - smoothstep(0.0, 0.25 + 0.5 * (k - 0.6), r)) * smoothstep(0.55, 0.65, k) * (1.0 - smoothstep(0.75, 1.0, k));
          for (int i = 0; i < 7; i++) { float fi = float(i), ra = fi * 0.898 + v_q.y + k * 2.0, dd = abs(mod(an - ra + 3.1416, 6.2832) - 3.1416) * r; sp = max(sp, exp(-sq(dd / 0.03)) * smoothstep(rr0, rr0 + 0.3, r) * (1.0 - smoothstep(rr0 + 0.3, rr0 + 0.5, r))); }
          A = (ring * 0.75 + fl * 0.8 + sp * 0.4 * (1.0 - k)) * fe; C = mix(col, WH, fl * 0.6); }
        else { float ring = exp(-sq((r - (0.12 + 0.8 * k)) / 0.08)) * (1.0 - k), fl = (1.0 - smoothstep(0.0, 0.6, r)) * sq(1.0 - k);
          if (sty < 1.5 && sty > 0.5) { for (int i = 0; i < 6; i++) { float fi = float(i), ra = fi * 1.047 + v_q.y, dd = abs(mod(an - ra + 3.1416, 6.2832) - 3.1416) * r; sp = max(sp, exp(-sq(dd / 0.04)) * (1.0 - smoothstep(0.3, 0.95 * smoothstep(0.0, 0.3, k), r))); } C = mix(col, WH, fl * 0.5 + sp * 0.3); }
          else { for (int i = 0; i < 8; i++) { float fi = float(i), ra = fi * 0.785 + h1(vec2(fi, v_q.y)) * 0.6 + v_q.y, rd = (0.25 + 0.65 * h1(vec2(fi, v_q.y + 4.0))) * smoothstep(0.0, 0.45, k); sp = max(sp, 1.0 - smoothstep(0.04, 0.08 + 0.04 * (1.0 - k), length(u - vec2(cos(ra), sin(ra)) * rd))); }
            if (sty < 0.5) ring *= 0.7 + 0.5 * fbm(vec2(an * 3.0, r * 4.0 + v_q.y)); C = mix(col, WH, fl * 0.25); }
          A = (sp * 0.7 * (1.0 - smoothstep(0.6, 1.0, k)) + ring * 0.65 + fl * 0.5) * fe; } }
      else { // 726 v_q.x 0..1 a dash streak (uv.x -1 its tail .. 1 its head, uv.y across: speed lines tapering back), 2 + s a burrow's furrow at strength s (a ridge of dust heaving along it, lumps rolling forward, its edges soft); v_q.y seed
        float xu = u.x * 0.5 + 0.5;
        if (v_q.x < 1.0) { float s = clamp(v_q.x, 0.0, 1.0), ln = 0.0; for (int i = 0; i < 3; i++) { float fi = float(i), yy = (h1(vec2(fi, v_q.y)) - 0.5) * 1.2; ln = max(ln, exp(-sq((u.y - yy) / (0.07 + 0.05 * xu))) * smoothstep(0.1 + 0.25 * h1(vec2(fi + 3.0, v_q.y)), 1.0, xu)); }
          A = (ln * 0.55 + exp(-sq(u.y / 0.45)) * 0.18 * xu) * s * (1.0 - smoothstep(0.92, 1.0, xu)) * smoothstep(0.0, 0.2, xu); C = mix(col, WH, ln * 0.2); }
        else { float s = clamp(v_q.x - 2.0, 0.0, 1.0), lump = fbm(vec2(u.x * 3.0 - tt * 2.4 + v_q.y, u.y * 2.0)), ridge = exp(-sq(u.y / (0.4 + 0.2 * lump))), crest = exp(-sq((u.y + 0.15) / 0.12)) * smoothstep(0.45, 0.75, lump);
          C = mix(col, WH, crest * 0.4); A = (ridge * (0.35 + 0.3 * lump) + crest * 0.3) * s * smoothstep(0.0, 0.25, xu) * (1.0 - smoothstep(0.85, 1.0, xu)); } }
      float a = clamp(A * v_c.a, 0.0, 0.9); gl_FragColor = vec4(C * a, a); return; }
    /*</HM-FX>*/
    /*<HB-FX kinds 730..736 (v476 HB: 20zka-moon-titan-gl.js, the Moon Titan's fight in the Great Crater). All laid over (solid: the crater's floor is pale regolith, where added light would not show), every edge feathered, glow only (no hard outline, no numbers); v_c its colour.
      730 a landing circle (uv a unit disc): v_q.x 0..1 the tell (a soft band at the true edge, a second band closing in, a wash filling it), 1..2 the strike (a pale flash going out, fading); v_q.y seed; v_q.z 10 x mode + 4 + the heading (mode 0 the leap: the titan's broad shadow growing in it, shoulders and head to the heading; 1 a boulder's drop: a round shadow; 2 a plain ring);
      731 a lane (uv.x -1 its start .. 1 its end, uv.y across): v_q.x 0..1 the tell (a band filling out behind a bright front, rails, chevrons running its way), 1..2 the strike fading; v_q.y seed; v_q.z its length in its widths;
      732 a fan (uv a unit disc, its axis +x): v_q.x 0..1 the tell (a wash, its edges and far arc, droplets running out, a front), v_q.y seed, v_q.z its half-spread;
      733 sticky elixir pools in a fan (as 732): v_q.x how much is left 0..1, v_q.y seed, v_q.z its half-spread: glossy blobs, their rims lit, a wet glint;
      734 a fissure down a lane (as 731): v_q.x its age 0..1, v_q.y seed, v_q.z its length in its widths: a jagged dark seam, pale broken lips, side cracks, fading;
      735 a shockwave ring (uv a unit disc): v_q.x the ring's radius 0..1 + 10 x round(100 x its half-width), v_q.y seed, v_q.z its strength: a raised band of moon dust, its crest bright, billows trailing in;
      736 a fresh crater (uv a unit disc): v_q.x how fresh 0..1, v_q.y seed: a pale bowl of lit regolith, a bright rim of heaved regolith, rays of pale ejecta, fractures glowing warm moonlight (v476 HB-fix);
      737 the Selenarch's ring sweep, 738 its grinding edge (each described at its branch)>*/
    else if (v_k > 729.5 && v_k < 738.5) { float tt = u_t, an = atan(u.y, u.x), A = 0.0; vec3 C = col, WH = vec3(0.98, 0.98, 1.0), SH = vec3(0.05, 0.055, 0.09);
      if (v_k < 730.5) { float pg = v_q.x, tl = clamp(pg, 0.0, 1.0), af = clamp(pg - 1.0, 0.0, 1.0), md = floor(v_q.z / 10.0), hd = v_q.z - md * 10.0 - 4.0, fade = 1.0 - smoothstep(0.9, 1.0, r);
        if (pg <= 1.0) { float band = exp(-sq((r - 0.86) / 0.05)), close = exp(-sq((r - max(0.04, 1.0 - tl) * 0.86) / 0.035)) * step(0.03, 1.0 - tl), wash = smoothstep(0.9, 0.0, r) * (0.08 + 0.16 * tl) * (0.8 + 0.4 * fbm(u * 3.0 + v_q.y));
          float ca = cos(hd), sa = sin(hd); vec2 q = vec2(ca * u.x + sa * u.y, -sa * u.x + ca * u.y) / max(0.2, 0.22 + 0.7 * tl * tl); float sh = 0.0;
          if (md < 0.5) { float b = length(q / vec2(0.5, 0.62)), s1 = length((q - vec2(-0.08, 0.58)) / vec2(0.3, 0.28)), s2 = length((q - vec2(-0.08, -0.58)) / vec2(0.3, 0.28)), h = length((q - vec2(0.42, 0.0)) / vec2(0.2, 0.2)); sh = 1.0 - smoothstep(0.7, 1.05, min(min(b, h), min(s1, s2))); }
          else if (md < 1.5) sh = 1.0 - smoothstep(0.55, 0.95, length(q) / 0.7);
          float Al = clamp(band * (0.45 + 0.35 * tl) + close * (0.4 + 0.4 * tl) + wash, 0.0, 1.0), As = sh * (0.2 + 0.55 * tl); vec3 Cl = mix(col, WH, close * 0.45 + band * 0.2);
          A = Al + As * (1.0 - Al); C = (Cl * Al + SH * As * (1.0 - Al)) / max(A, 0.001); }
        else { float sp = exp(-sq((r - (0.2 + 0.75 * sqrt(af))) / (0.05 + 0.08 * af))); C = mix(col, WH, 0.6); A = (exp(-r * r * (3.0 + 10.0 * af)) * 0.55 + sp * 0.6) * (1.0 - af); }
        A *= fade; }
      if (v_k > 730.5 && v_k < 731.5) { float pg = v_q.x, md = step(1.0, pg), k = md > 0.5 ? clamp(2.0 - pg, 0.0, 1.0) : clamp(pg, 0.0, 1.0), asp = max(v_q.z, 1.0), xu = u.x * 0.5 + 0.5, x = xu * asp, ay = abs(u.y);
        float side = 1.0 - smoothstep(0.62, 1.0, ay), ends = smoothstep(0.0, 0.05, xu) * (1.0 - smoothstep(0.92, 1.0, xu)), rails = exp(-sq((ay - 0.8) / 0.08));
        float ch = fract(x * 0.55 - ay * 0.45 - tt * 1.4), chev = exp(-sq((ch - 0.5) / 0.08)) * (1.0 - smoothstep(0.5, 0.8, ay)), dust = smoothstep(0.5, 0.9, fbm(vec2(x * 1.2 - tt * 0.7 + v_q.y, u.y * 1.5)));
        if (md < 0.5) { float front = 1.0 - smoothstep(k * 1.08 - 0.08, k * 1.08, xu); A = (side * (0.16 + 0.22 * k) * (0.85 + 0.3 * dust) + rails * (0.35 + 0.35 * k) + chev * (0.2 + 0.25 * k)) * front * ends; C = mix(col, WH, chev * 0.45 + rails * 0.15); }
        else { A = (side * 0.45 + rails * 0.4) * k * ends; C = mix(col, WH, 0.35 * k); } }
      if (v_k > 731.5 && v_k < 732.5) { float tl = clamp(v_q.x, 0.0, 1.0), sp = max(0.05, v_q.z), aa = abs(an), ins = (1.0 - smoothstep(sp - 0.03, sp + 0.04, aa)) * (1.0 - smoothstep(0.9, 1.0, r)) * smoothstep(0.02, 0.1, r);
        float edges = exp(-sq((aa - sp) * max(r, 0.1) / 0.035)) * (1.0 - smoothstep(0.92, 1.0, r)) * smoothstep(0.05, 0.15, r), far = exp(-sq((r - 0.9) / 0.04)) * (1.0 - smoothstep(sp, sp + 0.05, aa)) * (0.25 + 0.75 * tl);
        float drop = pow(n2(vec2(an / sp * 4.0 + v_q.y, r * 9.0 - tt * (2.0 + 3.0 * tl))), 6.0) * ins, front = exp(-sq((r - (0.15 + 0.75 * tl)) / 0.05)) * ins;
        A = ins * (0.12 + 0.22 * tl) + edges * (0.45 + 0.3 * tl) + far * 0.5 + drop * 0.5 + front * 0.4; C = mix(col, WH, drop * 0.6 + front * 0.4 + edges * 0.2); }
      if (v_k > 732.5 && v_k < 733.5) { float k = clamp(v_q.x, 0.0, 1.0), sp = max(0.05, v_q.z), aa = abs(an), ins = (1.0 - smoothstep(sp * 0.92, sp * 1.08, aa)) * (1.0 - smoothstep(0.88, 1.0, r)) * smoothstep(0.03, 0.12, r);
        float f = fbm(u * 4.5 + v_q.y), g = fbm(u * 9.0 + v_q.y * 1.7 + tt * 0.05), blob = smoothstep(0.48, 0.56, f + 0.12 * g), rim = exp(-sq((f + 0.12 * g - 0.52) / 0.02)), gls = pow(max(0.0, g - 0.55) / 0.45, 3.0) * blob;
        C = mix(col * 0.45, col, 0.5 + 0.5 * g); C = mix(C, WH, rim * 0.6 + gls * 0.8); A = (blob * 0.62 + rim * 0.35 + 0.12) * ins * k; }
      if (v_k > 733.5 && v_k < 734.5) { float age = clamp(v_q.x, 0.0, 1.0), asp = max(v_q.z, 1.0), xu = u.x * 0.5 + 0.5, x = xu * asp, sd = v_q.y;
        float y0 = (fbm(vec2(x * 1.6 + sd, sd)) - 0.5) * 0.7, w = (0.08 + 0.06 * n2(vec2(x * 3.0, sd))) * (1.0 - 0.5 * age), d = abs(u.y - y0), core = 1.0 - smoothstep(w * 0.5, w, d), lip = exp(-sq((d - w * 1.2) / 0.06)) * step(w, d);
        float sc = smoothstep(0.03, 0.0, abs(fbm(vec2(x * 3.0, u.y * 3.0) + sd) - 0.5)) * exp(-sq((u.y - y0) / 0.5)) * 0.55, ends = smoothstep(0.0, 0.06, xu) * (1.0 - smoothstep(0.9, 1.0, xu)), k = 1.0 - smoothstep(0.55, 1.0, age);
        C = mix(SH, WH * 0.92, clamp(lip * 1.4, 0.0, 1.0)); A = max(max(core * 0.85, sc), lip * 0.45) * ends * k; }
      if (v_k > 734.5 && v_k < 735.5) { float rp = v_q.x, wq = floor(rp / 10.0), r0 = rp - wq * 10.0, hw = max(0.005, wq / 100.0), k = clamp(v_q.z, 0.0, 1.5), d = r - r0;
        float f = fbm(vec2(an * 6.0 + v_q.y, r * 12.0 - tt * 2.0)), body = exp(-sq(d / (hw * (1.0 + 0.4 * f)))), crest = exp(-sq((d - hw * 0.25) / (hw * 0.35))), trail = smoothstep(-hw * 4.0, -hw, d) * (1.0 - smoothstep(-hw, 0.0, d)) * smoothstep(0.4, 0.8, f);
        C = mix(col, WH, crest * 0.7); A = (body * 0.55 + crest * 0.4 + trail * 0.25) * k * (1.0 - smoothstep(0.96, 1.0, r)); }
      if (v_k > 736.5) { float pg = v_q.x, an2 = an, inA = step(-0.3, an2) + step(an2, -2.84), gq = floor(v_q.y / 10.0), g = v_q.y - gq * 10.0, gw = gq / 100.0, da = abs(mod(an2 - g + 9.4248, 6.2832) - 3.1416), gap = 1.0 - smoothstep(gw * 0.85, gw * 1.08, da);
        if (v_k < 737.5) { // (v476 HB: every kind its own if, not an else-if chain: SwiftShader drops deep branches) 737 the ring sweep (uv a unit disc, its radius 18 m): v_q.x 0..1 the tell (ripples of where it will roll across its arc, the gap a safe lane of mint light with its edges lit), 1 + r/18 rolling (a band of moonstone dust at r, the gap left open); v_q.y the gap's angle + 10 x round(100 x its half-width); v_q.z the band's half-width / 18
          float hw = max(0.01, v_q.z), arcK = min(1.0, inA) * (1.0 - smoothstep(0.97, 1.0, r)); vec3 MI = vec3(0.3, 0.85, 0.7);
          if (pg < 1.0) { float tl = clamp(pg, 0.0, 1.0), rip = exp(-sq((fract(r * 6.0 - tt * 0.5) - 0.5) / 0.08)) * smoothstep(0.1, 0.2, r) * (1.0 - smoothstep(0.35, 0.95, r)), lane = gap * smoothstep(0.15, 0.22, r) * (1.0 - smoothstep(0.75, 1.0, r)), ed = exp(-sq((da - gw) * max(r, 0.05) / 0.012)) * smoothstep(0.18, 0.25, r) * (1.0 - smoothstep(0.85, 1.0, r));
            float ch = exp(-sq((fract(r * 5.0 - tt * 1.2) - 0.5) / 0.1)) * lane;
            A = (rip * (0.18 + 0.25 * tl) * (1.0 - gap) * arcK) + lane * (0.18 + 0.12 * tl) + ch * 0.25 + ed * 0.55; C = mix(mix(col, WH, rip * 0.3), mix(MI, WH, ch * 0.5 + ed * 0.3), clamp((lane + ed) * 2.0, 0.0, 1.0)); }
          else { float r0 = pg - 1.0, d = r - r0, body = exp(-sq(d / hw)), crest = exp(-sq((d - hw * 0.3) / (hw * 0.35))), trail = smoothstep(-hw * 5.0, -hw, d) * (1.0 - smoothstep(-hw, 0.0, d)) * 0.3;
            A = (body * 0.6 + crest * 0.35 + trail) * (1.0 - gap) * arcK + gap * exp(-sq(d / (hw * 1.4))) * 0.25; C = mix(col, WH, crest * 0.6); C = mix(C, MI, gap); } }
        if (v_k > 737.5) { // 738 the grinding edge (uv.x 0 the boundary .. 1 the rim, as the quad's u is laid; uv.y along it): v_q.x 0..1 its tell, 1 + its live strength; v_q.y seed: a band of light bleeding toward the rim, teeth of moonstone dust along it, the boundary a soft line, chevrons drifting to the rim
          float live = step(1.0, pg), k = live > 0.5 ? 1.0 : clamp(pg, 0.0, 1.0), x = u.x, by = 1.0 - smoothstep(0.85, 1.0, abs(u.y)), band = smoothstep(-1.0, 1.0, x) * by, bnd = exp(-sq((x + 0.9) / 0.05)) * by * (0.6 + 0.4 * step(0.5, fract(u.y * 6.0 - tt * (live > 0.5 ? 2.0 : 0.6)))), teeth = smoothstep(0.55, 0.9, fbm(vec2(u.y * 9.0 + v_q.y, x * 2.0 - tt * (live > 0.5 ? 3.0 : 0.5)))) * smoothstep(0.2, 0.9, x) * by;
          float ch = exp(-sq((fract(x * 2.0 - tt * 1.4) - 0.5 - abs(u.y) * 0.0) / 0.08)) * by * live;
          A = (band * (0.12 + 0.18 * k) + bnd * (0.4 + 0.3 * k) + teeth * 0.35 * k + ch * 0.2) * (0.8 + 0.2 * sin(tt * 7.0)); C = mix(col, WH, teeth * 0.4 + bnd * 0.3); } }
      if (v_k > 735.5 && v_k < 736.5) { float fr = clamp(v_q.x, 0.0, 1.0), sd = v_q.y, f = fbm(u * 3.5 + sd), pr = r + 0.12 * (f - 0.5);
        float bowl = 1.0 - smoothstep(0.5, 0.62, pr), rim = exp(-sq((pr - 0.66) / 0.08)), lit = clamp(0.5 - 0.6 * (u.x * 0.6 + u.y * 0.8) / max(r, 0.01) * smoothstep(0.0, 0.3, r), 0.0, 1.0);
        float ray = pow(max(0.0, cos(an * 7.0 + sd * 5.0 + (f - 0.5) * 3.0)), 12.0) * smoothstep(0.62, 0.75, r) * (1.0 - smoothstep(0.75, 1.0, r)), fn = abs(fbm(u * 6.0 + sd * 2.0) - 0.5), fk = smoothstep(0.85, 0.2, r), frc = smoothstep(0.045, 0.0, fn) * fk, hal = smoothstep(0.16, 0.0, fn) * fk;
        /* (v476 HB-fix: lit fractured regolith, not a dark smudge: a pale bowl catching the light, its rim and ejecta bright, its fractures glowing warm moonlight) */
        vec3 GLW = vec3(1.0, 0.93, 0.74); C = mix(col, WH, 0.55 + 0.35 * lit); C = mix(C, WH, max(rim * (0.5 + 0.5 * lit), ray)); C = mix(C, GLW, clamp(frc + hal * 0.45, 0.0, 1.0));
        A = (bowl * (0.16 + 0.14 * lit) + rim * 0.5 + ray * 0.4 + frc * (0.55 + 0.3 * fr) + hal * 0.28) * fr * (1.0 - smoothstep(0.92, 1.0, r)); }
      float a = clamp(A * v_c.a, 0.0, 0.92); gl_FragColor = vec4(C * a, a); return; }
    /*</HB-FX>*/
    /*<AE-FX kinds 510..513 (v470 AE: 20s6e-aur-sky.js, 20s6d-aur-props.js, 20s6d2-aur-pieces.js: the Pale Aurora's sky, its blowing snow and frost). 510 and 512 added (over the dark sky), 511 and 513 laid over (solid: they must read on near-white snow); every edge feathered, glow only, no outline or numbers>*/
    else if (v_k > 509.5 && v_k < 519.5) { float tt = u_t;   /* v541 IR: 518 the 516 curtain laid over a bright sky (solid: a tinted veil, for the Whiteout Summit's white) */   /* v539 AB: 516 a great aurora curtain, 517 a floating aura ribbon (the Split Iceberg's sky and its air; added light) */
      if (v_k < 510.5) { // 510 a curtain of the aurora (uv.x along -1..1, uv.y -1 its top .. 1 under its hem): folded sheets of rays hanging from the dark, brightest along the hem (its colour), rose and violet toward the top; the folds drift, the rays flicker; v_q.x seed, v_q.y how much violet, v_q.z its pace
        float sd = v_q.x * 13.0, pc = 0.5 + v_q.z, xf = u.x + 0.18 * sin(u.x * 2.6 + tt * 0.11 * pc + sd) + 0.07 * sin(u.x * 7.1 - tt * 0.23 * pc + sd * 2.0);
        float hem = 0.5 + 0.12 * sin(u.x * 3.3 + tt * 0.09 * pc + sd * 1.3), dy = u.y - hem;
        float body = dy < 0.0 ? exp(dy * 2.4) : exp(-dy * dy / 0.004), rays = 0.3 + 0.7 * pow(n2(vec2(xf * 22.0 + sd, tt * 0.35 * pc)), 2.0) * (0.6 + 0.4 * n2(vec2(xf * 5.0 - sd, u.y * 1.5 - tt * 0.05)));
        float hemL = exp(-dy * dy / 0.0015) * 0.5, top = smoothstep(-0.3, -1.0, u.y);
        vec3 c2 = mix(col, vec3(0.62, 0.34, 0.85), clamp(v_q.y * (1.0 - smoothstep(-0.6, 0.35, u.y)), 0.0, 1.0));
        float ends = (1.0 - smoothstep(0.6, 1.0, abs(u.x))) * (1.0 - smoothstep(0.8, 1.0, u.y)) * (1.0 - top);
        L = c2 * (body * rays * 0.55 + hemL * rays) * ends + col * exp(-dy * dy / 0.05) * 0.05 * ends; }
      else if (v_k < 511.5) { // 511 blowing snow (laid over; uv.x along the wind -1..1, uv.y across): long thin streaks running downwind at their own speeds; v_q.x seed, v_q.y pace, v_q.z density; v_c its colour
        float sd = v_q.x * 7.0, xs = u.x * 2.4 - tt * (0.9 + v_q.y), A = 0.0;
        for (int i = 0; i < 3; i++) { float fi = float(i), sc = 5.0 + fi * 3.0, row = floor(u.y * sc + sd + fi * 3.1), fy = fract(u.y * sc + sd + fi * 3.1) - 0.5, sp = 0.6 + 0.8 * h1(vec2(row, fi + sd)), ph = h1(vec2(row + 3.0, fi));
          float sx = fract(xs * sp * (0.7 + fi * 0.3) + ph), streak = smoothstep(0.0, 0.35, sx) * (1.0 - smoothstep(0.45, 0.62, sx)), th = exp(-sq(fy / (0.09 - fi * 0.02)));
          A += streak * th * step(h1(vec2(row, fi + 9.0 + sd)), 0.55 + 0.4 * v_q.z) * (0.55 - fi * 0.12); }
        float fe = (1.0 - smoothstep(0.7, 1.0, abs(u.x))) * (1.0 - smoothstep(0.6, 1.0, abs(u.y)));
        float a = clamp(A * fe * v_c.a, 0.0, 0.85); gl_FragColor = vec4(col * a, a); return; }
      else if (v_k < 512.5) { // 512 a far moon behind thin cloud (a disc quad: uv radius 1): a soft core, a halo of ice crystals at 0.62; v_q.x the core's size, v_q.y the halo's strength
        float core = exp(-r * r / max(0.002, v_q.x * v_q.x)), halo = exp(-sq((r - 0.62) / 0.035)) * v_q.y, gw = exp(-r * 3.2) * 0.25;
        L = col * (core * 1.2 + gw) + mix(col, vec3(0.7, 0.85, 1.0), 0.5) * halo * 0.35 * (0.8 + 0.2 * sin(atan(u.y, u.x) * 3.0 + tt * 0.1)); L *= 1.0 - smoothstep(0.9, 1.0, r); }
      else if (v_k < 513.5) { // 513 frost blooming over the floor (laid over; a disc quad: uv radius 1 its reach): six arms of rime with their side twigs growing out to v_q.y (0..1) of the reach, a pale wash under them; v_q.x seed (its turn); v_c its colour
        float an = atan(u.y, u.x) + v_q.x, gr = max(0.05, v_q.y), a6 = abs(mod(an * 6.0 / 6.2831853 + 0.5, 1.0) - 0.5) * 1.0472, s = r * cos(a6), d = r * sin(a6);
        float arm = exp(-sq(d / 0.022)), tw = abs(fract((s - d * 1.732) / 0.13) - 0.5) * 0.13, twig = exp(-sq(tw / 0.011)) * (1.0 - smoothstep(0.0, 0.12 * (1.0 - s), d)) * step(0.08, s);
        float reach = 1.0 - smoothstep(gr - 0.12, gr, r), wash = (1.0 - smoothstep(0.0, 1.0, r / gr)) * 0.28;
        float A = (max(arm, twig * 0.7) * 0.85 + wash) * reach * (1.0 - smoothstep(0.88, 1.0, r)), a = clamp(A * v_c.a, 0.0, 0.8); gl_FragColor = vec4(mix(col, vec3(1.0), arm * 0.3) * a, a); return; }
      else if (v_k < 514.5) { // 514 (v536 AU) an avalanche off a far cliff (laid over; uv.x across -1..1, uv.y -1 its lip .. 1 its foot): snow pouring down in streams, spreading and billowing into a cloud at the foot; v_q.x seed, v_q.y pace, v_q.z its strength; v_c its colour
        float sd = v_q.x * 9.0, k = u.y * 0.5 + 0.5, wid = 0.22 + 0.78 * k * k, ax = abs(u.x) / wid;
        float fall = n2(vec2(u.x * 7.0 / wid + sd, u.y * 3.0 - tt * (1.1 + v_q.y))) * 0.6 + n2(vec2(u.x * 19.0 / wid - sd, u.y * 7.0 - tt * (2.0 + v_q.y))) * 0.4;
        float puff = n2(vec2(u.x * 2.6 + sd + tt * 0.07, u.y * 2.2 - tt * 0.35)) * 0.65 + n2(vec2(u.x * 6.0 - sd, u.y * 5.0 - tt * 0.6)) * 0.35;
        float body = (1.0 - smoothstep(0.45, 1.0, ax)) * smoothstep(-1.0, -0.82, u.y) * (1.0 - smoothstep(0.7, 1.0, u.y));
        float A = body * mix(smoothstep(0.3, 0.72, fall), 0.25 + 0.75 * smoothstep(0.25, 0.8, puff), smoothstep(0.15, 0.85, k));
        float a = clamp(A * v_c.a * v_q.z, 0.0, 0.9); gl_FragColor = vec4(mix(col, vec3(1.0), 0.35 * (1.0 - k)) * a, a); return; }
      else if (v_k < 515.5) { // 515 (v536 AU) glittering ice crystals adrift (a quad: uv -1..1): a lattice of cells, a crystal in some of them, drifting down and turning, each twinkling as a six-point star; v_q.x seed, v_q.y density 0..1, v_q.z cells across
        float nC = max(4.0, v_q.z); vec2 p = (u * 0.5 + 0.5) * nC; p.y -= tt * 0.06; p.x += 0.25 * sin(p.y * 0.6 + v_q.x * 5.0 + tt * 0.05);
        vec2 ci = floor(p), f = fract(p) - 0.5; float hc = h1(ci + v_q.x * 17.0), on = step(hc, v_q.y);
        vec2 d = f - (vec2(h1(ci + 3.1), h1(ci + 7.7)) - 0.5) * 0.5; float rr = length(d), an = atan(d.y, d.x) + tt * (0.2 + hc * 0.4), tw = pow(0.5 + 0.5 * sin(tt * (1.1 + 1.8 * hc) + hc * 40.0), 5.0);
        float star = exp(-rr * rr / 0.0016) + exp(-sq(rr * sin(an * 3.0) / 0.012)) * exp(-rr / 0.09) * 0.8;
        float fe = (1.0 - smoothstep(0.85, 1.0, abs(u.x))) * (1.0 - smoothstep(0.85, 1.0, abs(u.y)));
        L = col * star * (0.1 + 0.9 * tw) * on * fe; }
      else if (v_k < 516.5 || (v_k > 517.5 && v_k < 518.5)) { // 516 (v539 AB) a great aurora curtain (uv.x along -1..1, uv.y -1 its top .. 1 under its hem): two sheets folding one behind the other, rays hanging from each wavering hem, green at the hem, teal through it, violet then rose toward its top; folds travel along it and the rays shimmer; v_q.x seed, v_q.y how much violet, v_q.z its pace
        float own = step(5.0, v_q.z), sd = v_q.x * 11.0, pc = 0.4 + v_q.z - own * 10.0, sh = 0.6 + 0.4 * n2(vec2(u.x * 3.0 - sd, u.y * 1.4 - tt * 0.05 * pc)); vec3 A = vec3(0.0);
        for (int i = 0; i < 2; i++) { float fi = float(i), w = 1.0 - fi * 0.38;
          float xf = u.x * (1.0 + fi * 0.4) + 0.24 * sin(u.x * (2.1 + fi * 0.8) + tt * 0.07 * pc + sd + fi * 2.3) + 0.08 * sin(u.x * 6.3 - tt * 0.17 * pc + sd * 1.7 + fi);
          float hem = 0.42 - fi * 0.22 + 0.15 * sin(xf * 2.4 + tt * 0.05 * pc + sd + fi * 1.9) + 0.04 * sin(xf * 7.0 + tt * 0.12 * pc), dy = u.y - hem;
          float hg = 0.55 + 0.75 * n2(vec2(xf * 1.6 + sd + fi * 5.0, tt * 0.025 * pc)), h = clamp(-dy / (hg * 1.3), 0.0, 1.0);
          float body = dy < 0.0 ? exp(dy * 0.85 / hg) * (0.55 + 0.45 * exp(dy * 3.0)) : exp(-dy * dy / 0.004), hemL = exp(-dy * dy / 0.0011) * 0.8;
          float rays = 0.12 + 0.88 * pow(n2(vec2(xf * 20.0 + sd + fi * 7.0, tt * 0.25 * pc)), 2.0) * sh + 0.3 * pow(n2(vec2(xf * 55.0 - sd + fi * 3.0, tt * 0.5 * pc)), 3.0);
          vec3 c2 = mix(col, mix(vec3(0.3, 0.95, 0.85), col * 0.85 + 0.12, own), smoothstep(0.08, 0.45, h));   /* (v541 IR: v_q.z past 5: the curtain keeps its own colour through the body, no teal) */ c2 = mix(c2, vec3(0.62, 0.38, 1.0), smoothstep(0.35, 0.8, h) * v_q.y); c2 = mix(c2, vec3(0.95, 0.52, 0.78), smoothstep(0.8, 1.0, h) * 0.45 * v_q.y);
          A += (c2 * (body * rays * 0.8 + hemL * rays) + col * exp(-dy * dy / 0.02) * 0.12) * w; }
        float ends = (1.0 - smoothstep(0.5, 1.0, abs(u.x))) * (1.0 - smoothstep(0.82, 1.0, u.y)) * smoothstep(-1.0, -0.65, u.y);
        L = A * ends + col * exp(-sq(u.y - 0.4) / 0.09) * 0.05 * ends; if (v_k > 517.5) { float mL = max(max(L.r, L.g), L.b), aL = clamp(mL * 1.3 * v_c.a, 0.0, 0.8); gl_FragColor = vec4(L / max(mL, 0.001) * aL, aL); return; } }
      else { // 517 (v539 AB) a floating aura ribbon (uv.x along -1..1, uv.y across -1..1): a band of aurora light winding through the quad, a bright fringe along its lower edge, a veil of rays rising from it and fading, green to teal to violet along it, a pulse of light running down it; v_q.x seed, v_q.y how far it winds 0..1, v_q.z its pace
        float own = step(5.0, v_q.z), sd = v_q.x * 9.0, pc = 0.5 + v_q.z - own * 10.0, cy = v_q.y * (0.36 * sin(u.x * 2.3 + tt * 0.13 * pc + sd) + 0.14 * sin(u.x * 5.1 - tt * 0.21 * pc + sd * 1.3));
        float th = 0.26 + 0.07 * sin(u.x * 3.7 + tt * 0.17 * pc + sd * 0.7), d = (u.y - cy) / th - 0.3;
        float veil = d < 0.0 ? exp(d * 0.45) : exp(-d * d / 0.06), fringe = exp(-d * d / 0.05);
        float rays = 0.25 + 0.75 * pow(n2(vec2(u.x * 15.0 + sd, tt * 0.35 * pc)), 2.0) + 0.2 * pow(n2(vec2(u.x * 41.0 - sd, tt * 0.6 * pc)), 3.0), wave = 0.6 + 0.4 * sin(u.x * 6.0 - tt * 0.7 * pc + sd);
        vec3 c2 = mix(col, mix(vec3(0.36, 0.95, 0.88), col * 0.85 + 0.12, own), 0.5 + 0.5 * sin(u.x * 1.7 + sd)); c2 = mix(c2, vec3(0.64, 0.44, 1.0), clamp(-d * 0.32 + 0.1 + 0.3 * sin(u.x * 2.0 + sd + tt * 0.05), 0.0, 1.0));
        float ends = (1.0 - smoothstep(0.45, 1.0, abs(u.x))) * (1.0 - smoothstep(0.6, 1.0, abs(u.y)));
        L = (c2 * (veil * rays * 1.1 + fringe * rays * 1.5) * wave + col * exp(-d * d / 0.6) * 0.22) * ends; if (v_k > 518.5) { float mL = max(max(L.r, L.g), L.b), aL = clamp(mL * 1.1 * v_c.a, 0.0, 0.7); gl_FragColor = vec4(L / max(mL, 0.001) * aL, aL); return; } } }
    /*</AE-FX>*/
    /*<YE-FX kinds 570..575 (v472 YE: 20u6d-yug-props.js, 20u6d2-yug-pieces.js, 20u6e-yug-sky.js: the Yuggoth Engine's light: its void, its lightning, its coolant, steam, the meltdown's plasma, its live floor). All added light, every edge feathered, glow only (no outline, no numbers)>*/
    else if (v_k > 569.5 && v_k < 575.5) { float tt = u_t, an = atan(u.y, u.x);
      if (v_k < 570.5) { // 570 the void's current (a disc quad: uv radius 1): slow violet storm clouds turning, threads of current running through them, flickering; v_q.x seed, v_q.y the threads' strength, v_q.z its pace
        float sd = v_q.x * 17.0, pc = 0.4 + v_q.z, sw = an + r * 2.2 - tt * 0.03 * pc; vec2 q = vec2(cos(sw), sin(sw)) * r * 1.6 + vec2(sd, sd * 0.7);
        float cl = fbm(q * 1.3 + vec2(tt * 0.02 * pc, 0.0)), cl2 = fbm(q * 2.7 - vec2(0.0, tt * 0.03 * pc) + cl * 1.5);
        float th = 1.0 - smoothstep(0.0, 0.035, abs(cl2 - 0.5)), th2 = 1.0 - smoothstep(0.0, 0.015, abs(fbm(q * 5.0 + vec2(tt * 0.05, sd)) - 0.5)), fl = 0.6 + 0.4 * sin(tt * 2.3 + cl * 9.0 + sd);
        float body = smoothstep(0.35, 0.85, cl) * 0.45 + cl2 * 0.12, fe = 1.0 - smoothstep(0.55, 1.0, r);
        L = (col * 0.55 * body + mix(col, vec3(1.0), 0.55) * (th * 0.55 + th2 * 0.35) * v_q.y * fl) * fe; }
      else if (v_k < 571.5) { // 571 a bolt of lightning (uv.x -1 .. 1 along it, uv.y -1 .. 1 across its reach): a jagged white core re-forking twenty times a second, a fork off its middle, a halo of its colour; v_q.x seed, v_q.y its age 0..1 (it fades), v_q.z how far it may wander across (0..1)
        float sd = v_q.x * 31.0 + floor(tt * 20.0) * 3.7, x = u.x, env = 1.0 - x * x, wv = clamp(v_q.z, 0.05, 1.0);
        float y0 = ((n2(vec2(x * 5.0 + sd, sd)) - 0.5) * 1.1 + (n2(vec2(x * 15.0 - sd, 3.0)) - 0.5) * 0.4) * env * wv;
        float d = abs(u.y - y0), bx = -0.2 + 0.5 * h1(vec2(sd, 1.0)), bu = clamp((x - bx) / 0.55, 0.0, 1.0), bs = h1(vec2(sd, 2.0)) > 0.5 ? 1.0 : -1.0;
        float y1 = y0 + bs * bu * 0.55 * wv + (n2(vec2(x * 11.0, sd + 5.0)) - 0.5) * 0.25 * bu, d1 = abs(u.y - y1) + (1.0 - step(0.001, bu)) * 9.0;
        float k = (1.0 - clamp(v_q.y, 0.0, 1.0)) * (0.55 + 0.45 * step(0.3, h1(vec2(floor(tt * 30.0), v_q.x)))), ends = 1.0 - smoothstep(0.88, 1.0, abs(x));
        float core = exp(-sq(d / 0.045)) + exp(-sq(d1 / 0.03)) * (1.0 - bu) * 0.8, halo = exp(-d * 6.0) * 0.4 + exp(-d1 * 9.0) * 0.15 * (1.0 - bu);
        L = (mix(col, vec3(1.0), 0.8) * core + col * halo) * k * ends; }
      else if (v_k < 572.5) { // 572 coolant's glow (uv -1 .. 1 its rectangle): bright caustic veins drifting over a deep teal glow, bubbles rising; v_q.x seed, v_q.y the veins' strength, v_q.z the bubbles
        vec2 p = u * 2.4 + vec2(v_q.x * 7.0, 0.0); float c1 = fbm(p + vec2(tt * 0.12, -tt * 0.07)), c2 = fbm(p * 1.7 - vec2(tt * 0.09, tt * 0.05) + c1);
        float vein = 1.0 - smoothstep(0.0, 0.06, abs(c2 - 0.5)), b = pow(n2(vec2(u.x * 14.0 + v_q.x, u.y * 9.0 + tt * 0.8)), 18.0) * 4.0 * v_q.z;
        float fe = (1.0 - smoothstep(0.7, 1.0, abs(u.x))) * (1.0 - smoothstep(0.7, 1.0, abs(u.y)));
        L = (col * (0.18 + 0.25 * c1) + mix(col, vec3(1.0), 0.5) * vein * 0.6 * v_q.y + vec3(0.9, 1.0, 1.0) * b) * fe; }
      else if (v_k < 573.5) { // 573 a plume of steam (uv.x -1 .. 1 across, uv.y 1 its vent .. -1 its top): soft billows rising and spreading, thinning as they climb, a brighter core at the vent; v_q.x seed, v_q.y how far up it reaches (0..1), v_q.z its pace
        float h = (1.0 - u.y) * 0.5, reach = clamp(v_q.y, 0.05, 1.0), wdt = 0.25 + 0.75 * h, x = u.x / wdt;
        float f = fbm(vec2(x * 1.5 + v_q.x * 5.0, h * 3.0 - tt * (0.8 + v_q.z))), f2 = fbm(vec2(x * 3.0 - v_q.x, h * 6.0 - tt * (1.4 + v_q.z)) + f);
        float side = 1.0 - smoothstep(0.35, 1.0, abs(x) + (f - 0.5) * 0.4), top = 1.0 - smoothstep(reach - 0.25, reach, h + (f2 - 0.5) * 0.2), foot = smoothstep(0.0, 0.06, h);
        float A = side * top * foot * (0.35 + 0.65 * f2) * (1.0 - h * 0.55);
        L = mix(col, vec3(1.0), 0.4) * A * 0.75 + vec3(1.0) * exp(-sq(u.x / 0.18)) * exp(-h * 9.0) * 0.25 * reach; }
      else if (v_k < 574.5) { // 574 the meltdown's plasma (uv.x -1 .. 1 along its front, uv.y -1 just past the front .. 1 deep in it): a roiling wall of magenta and violet plasma, a white-hot crest licking up along its front; v_q.x seed, v_q.y its heat
        float y = u.y * 0.5 + 0.5, f = fbm(vec2(u.x * 3.0 + v_q.x, y * 2.0 - tt * 0.9)), f2 = fbm(vec2(u.x * 7.0 - tt * 0.6, y * 5.0 - tt * 1.8) + f * 1.3);
        float front = 0.18 + 0.08 * sin(u.x * 9.0 + tt * 4.0) + 0.06 * (f - 0.5), d = y - front;
        float body = smoothstep(-0.04, 0.12, d) * (0.55 + 0.45 * f2), crest = exp(-sq(d / 0.035)) * (0.6 + 0.4 * f2), lick = exp(-sq((d + 0.06 * f2) / 0.08)) * f2 * f2;
        float ends = 1.0 - smoothstep(0.9, 1.0, abs(u.x)), deep = 1.0 - 0.45 * smoothstep(0.3, 1.0, y);
        L = (mix(col, vec3(0.62, 0.22, 0.95), smoothstep(0.1, 0.8, y)) * body * deep * 0.8 * v_q.y + mix(col, vec3(1.0), 0.85) * (crest * 1.1 + lick * 0.5)) * ends; }
      else { // 575 a plate of live floor (uv -1 .. 1 its square): v_q.y 0 .. 1 a tell (an amber glow kindling in its seams), 1 + k live (threads of current crawling over it, k its strength); v_q.x seed; v_c its colour
        float sd = v_q.x * 13.0, ax = max(abs(u.x), abs(u.y)), fe = 1.0 - smoothstep(0.78, 1.0, ax), live = step(1.0, v_q.y), k = live > 0.5 ? clamp(v_q.y - 1.0, 0.0, 1.0) : clamp(v_q.y, 0.0, 1.0);
        float seam = exp(-sq((ax - 0.82) / 0.06)) + exp(-sq(abs(u.x) / 0.04)) * 0.4 + exp(-sq(abs(u.y) / 0.04)) * 0.4;
        float th = 1.0 - smoothstep(0.0, 0.05, abs(fbm(u * 2.6 + vec2(sd, floor(tt * 14.0) * 0.61)) - 0.5)), th2 = 1.0 - smoothstep(0.0, 0.03, abs(fbm(u * 5.0 - vec2(floor(tt * 18.0) * 0.43, sd)) - 0.5));
        L = live > 0.5 ? (col * (th * 0.8 + th2 * 0.5 + 0.12) + vec3(1.0) * th * th2 * 0.6) * k * fe : col * (seam * 0.7 + 0.1 * (1.0 - ax)) * k * fe * (0.75 + 0.25 * sin(tt * 18.0)); } }
    /*</YE-FX>*/
    /*<YS-FX kinds 576..580 (v537 YS: 20u6e-yug-sky.js: the storm over Rift 06's floating wrecks). 576 laid over, the rest added light; every edge feathered>*/
    else if (v_k > 575.5 && v_k < 580.5) { float tt = u_t;
      if (v_k < 576.5) { // 576 a bank of storm cloud (laid over; uv -1..1 its rectangle): dark billows rolling slowly, their tops catching a cold rim of light, lit from within when the lightning flashes; v_q.x seed, v_q.y the flash 0..1.5, v_q.z its pace; v_c its colour
        float sd = v_q.x * 11.0; vec2 p = u * vec2(2.2, 1.4) + vec2(sd - tt * 0.02 * (0.5 + v_q.z), sd * 0.6);
        float f = fbm(p), f2 = fbm(p * 2.1 + vec2(f * 1.7, -tt * 0.015));
        float shape = smoothstep(0.36, 0.7, f * 0.65 + f2 * 0.45 - 0.2 * sq(u.y) - 0.12 * sq(u.x));
        float fe = (1.0 - smoothstep(0.72, 1.0, abs(u.x))) * (1.0 - smoothstep(0.62, 1.0, abs(u.y)));
        float rim = smoothstep(0.55, 0.85, f2) * (1.0 - smoothstep(-0.6, 0.1, u.y));
        float fl = clamp(v_q.y, 0.0, 1.5), inner = fl * (0.3 + 0.7 * smoothstep(0.4, 0.8, f2));
        vec3 c2 = col * (0.8 + 0.6 * rim) + vec3(0.82, 0.86, 1.0) * inner * 0.75;
        float a = clamp(shape * fe * v_c.a, 0.0, 0.9); gl_FragColor = vec4(c2 * a, a); return; }
      else if (v_k < 577.5) { // 577 the sky lit by a strike (a disc quad: uv radius 1): a broad wash of light over the storm, brightest where it struck, mottled by the clouds it lights; v_q.x seed, v_q.y its strength
        float mt = fbm(u * 2.3 + vec2(v_q.x * 9.0, v_q.x * 4.0)), wash = exp(-r * r * 2.2) * (0.45 + 0.75 * smoothstep(0.3, 0.75, mt)) + exp(-r * 6.0) * 0.5;
        L = col * wash * clamp(v_q.y, 0.0, 1.5) * (1.0 - smoothstep(0.85, 1.0, r)); }
      else if (v_k < 578.5) { // 578 rain over the screen (uv -1..1): fine slanted streaks falling fast in two depths; v_q.x seed, v_q.y density 0..1, v_q.z the slant
        float A = 0.0;
        for (int i = 0; i < 2; i++) { float fi = float(i), sc = 10.0 + fi * 8.0; vec2 p = (u * 0.5 + 0.5) * vec2(sc * 1.4, sc); p.x += p.y * v_q.z; p.y -= tt * (6.0 + fi * 4.0);
          vec2 ci = floor(vec2(p.x, p.y / 3.0)), f = vec2(fract(p.x), fract(p.y / 3.0)); float hc = h1(ci + vec2(v_q.x * 13.0, fi * 7.0)), on = step(hc, v_q.y * (0.7 - fi * 0.2));
          float x0 = 0.2 + 0.6 * h1(ci + vec2(5.3, 1.7)), y0 = h1(ci + vec2(9.1, 2.3)) * 0.6, dx = abs(f.x - x0), sy = (f.y - y0) / 0.35;
          A += on * exp(-sq(dx / (0.05 - fi * 0.015))) * smoothstep(0.0, 0.25, sy) * (1.0 - smoothstep(0.55, 1.0, sy)) * (0.6 - fi * 0.25); }
        L = col * A; }
      else if (v_k < 579.5) { // 579 a searchlight's beam (uv.x across -1..1, uv.y -1 at its lamp .. 1 its far end): a soft cone widening and fading, dust drifting through it, a hot spot at the lamp; v_q.x seed, v_q.y its strength
        float k = u.y * 0.5 + 0.5, w = 0.12 + 0.88 * k, ax = abs(u.x) / w, cone = (1.0 - smoothstep(0.55, 1.0, ax)) * exp(-ax * ax * 1.5);
        float dust = 0.75 + 0.25 * n2(vec2(u.x * 6.0 / w + v_q.x * 5.0, k * 8.0 - tt * 0.6));
        L = (col * cone * dust * (1.0 - smoothstep(0.35, 1.0, k)) * smoothstep(0.0, 0.05, k) + vec3(1.0) * exp(-sq(u.x / 0.12)) * exp(-k * 14.0) * 0.4) * clamp(v_q.y, 0.0, 1.0); }
      else { // 580 a neon sign (uv -1..1 its panel): a tube round its edge and rows of glyphs inside, its haze spilling round it, buzzing and now and then flickering out; v_q.x seed, v_q.y how much it flickers 0..1, v_q.z its glyphs' rows
        float sd = v_q.x * 17.0, ax = abs(u.x), ay = abs(u.y), bx = max(ax, ay), tube = exp(-sq((bx - 0.78) / 0.035));
        float rows = max(1.0, floor(v_q.z + 0.5)), ry = (u.y * 0.5 + 0.5) * rows, ri = floor(ry), fy = fract(ry) - 0.5, gx = floor((u.x * 0.5 + 0.5) * 6.0);
        float gy = step(0.35, h1(vec2(gx + sd, ri))) * exp(-sq(fy / 0.16)) * step(ax, 0.62) * step(ay, 0.66), hz = exp(-bx * bx * 3.0) * 0.25;
        float fk = 1.0 - clamp(v_q.y, 0.0, 1.0) * step(0.9, h1(vec2(floor(tt * 9.0), sd))) * 0.85, bz = 0.92 + 0.08 * sin(tt * 60.0 + sd);
        L = (mix(col, vec3(1.0), 0.45) * (tube * 0.9 + gy * 0.8) + col * hz) * fk * bz * (1.0 - smoothstep(0.92, 1.0, bx)); } }
    /*</YS-FX>*/
    /*<LE-FX kinds 620..629 (v538 LS: 625..629 the dreamlike sky of 20zb4-lib-sky.js: 625 the kaleidoscope and 626 dream cloud laid over, 627 a sunburst, 628 a pastel veil, 629 bokeh added light) (v474 LE: 20zb3-lib-props.js, 20zb4-lib-sky.js: the Library of Unwritten Lives' light: the black moon's corona, the ink's drift, candle flames, lines of script light, rays from above). All added light, every edge feathered, glow only (no outline, no numbers)>*/
    else if (v_k > 619.5 && v_k < 629.5) { float tt = u_t, an = atan(u.y, u.x);
      if (v_k < 620.5) { // 620 the black moon's corona (a disc quad: uv radius 1; the moon's own disc at radius v_q.x stays dark): a thin bright rim just outside it, a halo, streamers combed out round it, slowly turning; v_q.y the rim, v_q.z the streamers
        float R0 = clamp(v_q.x, 0.1, 0.8), d = r - R0, fe = 1.0 - smoothstep(0.7, 1.0, r), outside = smoothstep(-0.006, 0.004, d);
        float rim = exp(-sq(d / 0.02)) * outside, halo = exp(-max(d, 0.0) * 9.0) * outside, sw = an + tt * 0.02;
        float st = pow(fbm(vec2(sw * 3.0, r * 2.0 - tt * 0.05)), 2.0) * 1.6 + pow(n2(vec2(sw * 11.0 + 3.0, tt * 0.1)), 3.0) * 0.6;
        L = (mix(col, vec3(1.0), 0.6) * rim * v_q.y + col * (halo * 0.35 + st * exp(-max(d, 0.0) * 3.2) * outside * v_q.z * 0.45)) * fe; }
      if (v_k > 620.5 && v_k < 621.5) { /* v476 HB-fix: separate ifs (SwiftShader drops deep else-if branches) */ // 621 the ink's drift (uv -1..1 its rectangle): slow billows of lit ink, threads of script light running along them, gold glints; v_q.x seed, v_q.y the threads, v_q.z its pace
        vec2 p = u * 1.8 + vec2(v_q.x * 7.0, 0.0); float pc = 0.4 + v_q.z, c1 = fbm(p + vec2(tt * 0.04 * pc, tt * 0.02)), c2 = fbm(p * 1.9 - vec2(tt * 0.03 * pc, 0.0) + c1 * 1.4);
        float body = smoothstep(0.4, 0.85, c1) * 0.5 + c2 * 0.15, th = 1.0 - smoothstep(0.0, 0.03, abs(c2 - 0.5)), dash = smoothstep(0.35, 0.5, fract(u.x * 6.0 + c1 * 4.0 - tt * 0.15 * pc));
        float gl = pow(n2(vec2(u.x * 23.0 + v_q.x, u.y * 17.0 - tt * 0.2)), 22.0) * 3.0, fe = (1.0 - smoothstep(0.6, 1.0, abs(u.x))) * (1.0 - smoothstep(0.6, 1.0, abs(u.y)));
        L = (col * body * 0.6 + mix(col, vec3(1.0, 0.9, 0.6), 0.6) * th * dash * v_q.y * 0.6 + vec3(1.0, 0.86, 0.5) * gl) * fe; }
      if (v_k > 621.5 && v_k < 622.5) { /* v476 HB-fix */ // 622 a candle flame (uv.x -1..1 across, uv.y -1 its tip .. 1 its wick): a teardrop swaying and flickering, a blue root, a white-gold heart, its colour at the rim; v_q.x seed, v_q.y the flicker, v_q.z whiter (a holy fire)
        float h = (1.0 - u.y) * 0.5, fl = 1.0 + v_q.y * 0.18 * (n2(vec2(tt * 9.0, v_q.x)) - 0.5), sway = (n2(vec2(tt * 3.0 + v_q.x, 1.0)) - 0.5) * 0.35 * h * h;
        float w = 0.62 * sqrt(max(0.0, h)) * (1.0 - smoothstep(0.55, 1.0, h / fl)) + 0.001, d = abs((u.x - sway) / w);
        float body = (1.0 - smoothstep(0.55, 1.0, d)) * smoothstep(0.0, 0.08, h) * (1.0 - smoothstep(0.85 * fl, fl, h)), core = (1.0 - smoothstep(0.0, 0.55, d)) * exp(-sq((h - 0.32) / 0.22));
        float root = exp(-sq((h - 0.08) / 0.07)) * (1.0 - smoothstep(0.2, 0.9, d)), halo = exp(-length(vec2(u.x - sway, (u.y + 0.2) * 0.7)) * 3.2) * 0.25;
        L = col * body * 0.85 + mix(vec3(1.0, 0.92, 0.7), vec3(1.0), v_q.z) * core * 1.2 + vec3(0.35, 0.45, 1.0) * root * 0.5 * (1.0 - v_q.z) + col * halo; }
      if (v_k > 622.5 && v_k < 623.5) { /* v476 HB-fix */ // 623 a line of script light (uv.x -1 its start .. 1 its end, uv.y across): a feathered band, runs of bright dashes like letters flowing along it, kindling from its ends (v_q.y 0..1 how near); v_q.x seed; v_q.z 1: chevrons running along it instead (a fall line)
        float k = clamp(v_q.y, 0.0, 1.0), ends = 1.0 - smoothstep(0.85, 1.0, abs(u.x)), band = exp(-sq(u.y / 0.45)), core = exp(-sq(u.y / 0.12)), kin = mix(smoothstep(0.75, 1.0, abs(u.x)), 1.0, k);
        float s = u.x * 9.0 - tt * 2.2 + v_q.x, chev = v_q.z > 0.5 ? exp(-sq((fract(u.x * 5.0 - abs(u.y) * 0.9 - tt * 1.6) - 0.5) / 0.12)) * band : 0.0;
        float glyph = step(0.35, n2(vec2(floor(s * 2.0), v_q.x))) * exp(-sq((fract(s) - 0.5) / 0.22)) * exp(-sq((u.y - 0.25 * (n2(vec2(floor(s * 2.0), 3.0)) - 0.5)) / 0.18));
        L = (col * (band * 0.35 + core * 0.4) + mix(col, vec3(1.0), 0.6) * (glyph * (1.0 - step(0.5, v_q.z)) + chev) * 0.8) * ends * kin; }
      if (v_k > 623.5 && v_k < 624.5) { /* v476 HB-fix */ // 624 rays of light falling from above (uv.x -1..1 across, uv.y -1 its top .. 1 its foot): soft shafts fanning a little, shimmering slowly, brightest at the top; v_q.x seed, v_q.y the fan
        float x = u.x / (0.55 + 0.45 * (u.y * 0.5 + 0.5) * v_q.y + 0.45 * (1.0 - v_q.y)), sh = pow(n2(vec2(x * 4.0 + v_q.x, tt * 0.12)), 2.0) * 0.8 + 0.2 * n2(vec2(x * 13.0 - tt * 0.07, v_q.x));
        float fe = (1.0 - smoothstep(0.55, 1.0, abs(x))) * (1.0 - smoothstep(0.55, 1.0, u.y)) * smoothstep(-1.0, -0.7, u.y);
        L = col * sh * fe * (0.8 - 0.35 * u.y); }
      if (v_k > 624.5 && v_k < 625.5) { // 625 the kaleidoscope (laid over; uv -1..1 its rectangle, the screen): eight mirrored segments slowly turning, petals, rings and drifting veils of soft pastel (rose, lilac, mint, gold) blended toward v_c, the mirror seams faintly lit; v_q.x seed, v_q.y brightness 0 (deep, subtle) .. 1 (bright), v_q.z the rectangle's width over its height
        vec2 p = u * vec2(max(0.2, v_q.z), 1.0); float rr = length(p), sec = 0.7853982, a0 = atan(p.y, p.x) + tt * 0.012 + v_q.x * 6.0, a = mod(a0, sec); a = abs(a - sec * 0.5);
        vec2 q = rr * vec2(cos(a), sin(a)); float z = rr * 1.4 - tt * 0.035;
        float f = fbm(q * 2.6 + vec2(v_q.x * 3.0, z)), pet = 0.5 + 0.5 * cos(a * 16.0 + rr * 7.0 - tt * 0.07 + f * 3.0), rg = 0.5 + 0.5 * cos(rr * 11.0 - tt * 0.09 + f * 4.0), lace = pow(0.5 + 0.5 * cos(a * 40.0 - rr * 18.0 + f * 6.0), 6.0);
        float k = f * 0.55 + pet * 0.22 + rg * 0.13 + lace * 0.1, hue = k * 1.2 + rr * 0.3 - tt * 0.008 + v_q.x;
        vec3 pc = mix(0.5 + 0.5 * cos(6.2831853 * (hue + vec3(0.0, 0.33, 0.67))), vec3(1.0, 0.93, 0.84), 0.5);
        float seam = (exp(-sq((sec * 0.5 - a) / 0.012)) + exp(-sq(a / 0.008)) * 0.6) * smoothstep(0.08, 0.5, rr) * (0.6 + 0.4 * pet), br = clamp(v_q.y, 0.0, 1.0);
        vec3 c2 = mix(col, pc, 0.5 + 0.25 * br) * mix(0.45, 1.0, br) + vec3(1.0, 0.9, 0.72) * (seam * (0.08 + 0.1 * br) + lace * pet * 0.06);
        float a2 = clamp(v_c.a * (0.5 + 0.5 * k) * (0.7 + 0.3 * (1.0 - smoothstep(0.2, 1.4, rr))), 0.0, 0.6); gl_FragColor = vec4(c2 * a2, a2); return; }
      if (v_k > 625.5 && v_k < 626.5) { // 626 a bank of dream cloud (laid over; uv -1..1 its rectangle): soft round billows drifting, their tops lit cream, their undersides tinted pastel (rose to lilac to mint along it); v_q.x seed, v_q.y the tint's hue, v_q.z its pace; v_c its body colour
        float sd = v_q.x * 11.0; vec2 p = u * vec2(2.0, 1.3) + vec2(sd - tt * 0.015 * (0.5 + v_q.z), sd * 0.7);
        float f = fbm(p), f2 = fbm(p * 2.0 + vec2(f * 1.5, -tt * 0.01));
        float shape = smoothstep(0.4, 0.62, f * 0.7 + f2 * 0.4 - 0.28 * sq(u.y) - 0.16 * sq(u.x)), fe = (1.0 - smoothstep(0.7, 1.0, abs(u.x))) * (1.0 - smoothstep(0.6, 1.0, abs(u.y)));
        float tp = smoothstep(0.45, 0.8, f2) * (1.0 - smoothstep(-0.5, 0.3, u.y)), und = smoothstep(-0.2, 0.8, u.y);
        vec3 tint = mix(0.5 + 0.5 * cos(6.2831853 * (v_q.y + u.x * 0.15 + f * 0.3 + vec3(0.0, 0.33, 0.67))), vec3(1.0), 0.5);
        vec3 c2 = mix(col, col * tint, und * 0.55) + vec3(1.0, 0.97, 0.9) * tp * 0.3;
        float a = clamp(shape * fe * v_c.a, 0.0, 0.92); gl_FragColor = vec4(c2 * a, a); return; }
      if (v_k > 626.5 && v_k < 627.5) { // 627 a dream sunburst (a disc quad: uv radius 1): soft rays round its heart turning slowly, each tinted its own pastel, shimmering, fading outward; v_q.x seed, v_q.y the rays' count, v_q.z the hue's spread
        float n = max(6.0, v_q.y), a = an + tt * 0.01, ry = 0.5 + 0.5 * cos(a * n + 1.7 * n2(vec2(a * 2.0 + v_q.x, tt * 0.05))), ry2 = 0.5 + 0.5 * cos(a * n * 2.0 - tt * 0.03 + v_q.x);
        float sh = pow(ry, 3.0) * 0.7 + pow(ry2, 6.0) * 0.3, fade = exp(-r * 2.4) * (1.0 - smoothstep(0.7, 1.0, r)), heart = exp(-r * r * 30.0);
        vec3 pc = mix(0.5 + 0.5 * cos(6.2831853 * (0.3 * v_q.z * sin(a * 3.0 + tt * 0.02) + v_q.x + vec3(0.0, 0.33, 0.67))), vec3(1.0), 0.5);
        L = mix(col, pc, 0.6) * sh * fade * 0.8 + col * heart * 0.5; }
      if (v_k > 627.5 && v_k < 628.5) { // 628 a pastel veil (uv -1..1 its rectangle, the band along uv.x): a soft ribbon of light waving slowly, its colours running through rose, lilac, mint and gold along it, its folds brighter, now and then a shimmer running through; v_q.x seed, v_q.y the shimmer 0..1
        float sd = v_q.x * 7.0, y0 = 0.35 * (n2(vec2(u.x * 1.3 + sd, tt * 0.04)) - 0.5) + 0.15 * sin(u.x * 3.0 + tt * 0.1 + sd), d = u.y - y0;
        float band = exp(-sq(d / 0.32)), fold = pow(n2(vec2(u.x * 9.0 - tt * 0.12, sd)), 3.0), sw = exp(-sq((fract(u.x * 0.5 - tt * 0.05 + sd) - 0.5) / 0.08)) * clamp(v_q.y, 0.0, 1.0);
        vec3 pc = mix(0.5 + 0.5 * cos(6.2831853 * (u.x * 0.35 + tt * 0.01 + sd + vec3(0.0, 0.33, 0.67))), vec3(1.0), 0.45);
        float fe = (1.0 - smoothstep(0.65, 1.0, abs(u.x))) * (1.0 - smoothstep(0.7, 1.0, abs(u.y)));
        L = mix(col, pc, 0.7) * band * (0.6 + 0.4 * fold) * (0.55 + sw * 0.9) * fe; }
      if (v_k > 628.5) { // 629 a field of dream bokeh (uv -1..1 its rectangle): soft round motes of pastel light drifting up and swaying, each pulsing, a brighter rim on each; v_q.x seed, v_q.y density 0..1, v_q.z the rectangle's width over its height
        vec2 P0 = (u * 0.5 + 0.5) * vec2(max(0.2, v_q.z), 1.0) * 6.0; vec3 C = vec3(0.0);
        for (int i = 0; i < 2; i++) { float fi = float(i), sc = 1.0 + fi * 0.8; vec2 p = P0 * sc + vec2(0.0, tt * (0.06 + fi * 0.05)), ci = floor(p), f = fract(p);
          float hc = h1(ci + vec2(v_q.x * 13.0, fi * 7.0)); if (hc > clamp(v_q.y, 0.0, 1.0) * 0.5) continue;
          vec2 c0 = vec2(0.25 + 0.5 * h1(ci + 3.1), 0.25 + 0.5 * h1(ci + 7.7)) + vec2(0.12 * sin(tt * 0.4 + hc * 30.0), 0.0); float rad = (0.1 + 0.16 * h1(ci + 9.3)) / (1.0 + fi * 0.3), d = length(f - c0) / rad;
          float disc = (1.0 - smoothstep(0.75, 1.0, d)) * (0.55 + 0.45 * smoothstep(0.4, 0.95, d)), pu = 0.6 + 0.4 * sin(tt * (0.6 + hc * 2.0) + hc * 40.0);
          vec3 pc = mix(0.5 + 0.5 * cos(6.2831853 * (hc * 3.0 + vec3(0.0, 0.33, 0.67))), vec3(1.0), 0.5);
          C += mix(col, pc, 0.7) * disc * pu * (0.5 - fi * 0.15); }
        L = C; } }
    /*</LE-FX>*/
    /*<HE-FX kinds 700..704 (v476 HE: 20zi3-moon-props.js, 20zi3b-moon-pieces.js, 20zi4-moon-sky.js: the Hollow Moon's light: a fracture of moonlight, the galaxy's band, Gaia's air, the silver tide's crest, a geode's pull). All added light, every edge feathered, glow only (no outline, no numbers)>*/
    else if (v_k > 699.5 && v_k < 704.5) { float tt = u_t, an = atan(u.y, u.x);
      if (v_k < 700.5) { // 700 a fracture of moonlight (uv.x -1 its start .. 1 its end, uv.y across): a feathered band, a jagged crack of white light along its middle, kindling from its ends inward (v_q.y 0..1 how near); v_q.x seed
        float k = clamp(v_q.y, 0.0, 1.0), sd = v_q.x * 13.0, x = u.x, y0 = ((n2(vec2(x * 4.0 + sd, sd)) - 0.5) * 0.5 + (n2(vec2(x * 13.0 - sd, 2.0)) - 0.5) * 0.18) * (1.0 - x * x);
        float d = abs(u.y - y0), core = exp(-sq(d / 0.07)), halo = exp(-d * 4.0) * 0.35, band = exp(-sq(u.y / 0.5)), th = 1.0 - k * 1.15, kin = smoothstep(th - 0.12, th, abs(x)), ends = 1.0 - smoothstep(0.86, 1.0, abs(x));
        float sp = pow(n2(vec2(x * 30.0 - tt * 3.0, sd)), 10.0) * 2.0;
        L = (col * (band * 0.22 + halo) * (0.4 + 0.6 * k) + mix(col, vec3(1.0), 0.7) * core * (0.55 + 0.6 * k + sp)) * ends * kin * (1.0 - smoothstep(0.75, 1.0, abs(u.y))); }
      if (v_k > 700.5 && v_k < 701.5) { // 701 the galaxy's band (uv -1..1 its rectangle, the band along uv.x): a soft milky glow, dark dust lanes winding through it, clusters of stars; v_q.x seed, v_q.y the dust lanes
        vec2 p = u * vec2(3.0, 1.5) + vec2(v_q.x * 7.0, 0.0); float c1 = fbm(p + vec2(tt * 0.004, 0.0)), c2 = fbm(p * 2.3 - c1);
        float band = exp(-sq(u.y / (0.42 + 0.18 * (c1 - 0.5)))), lane = smoothstep(0.45, 0.7, c2) * exp(-sq((u.y - 0.08 * sin(u.x * 3.0 + v_q.x)) / 0.18)) * v_q.y;
        float st = pow(n2(u * vec2(90.0, 45.0) + v_q.x), 24.0) * 3.0 + pow(n2(u * vec2(37.0, 19.0) - v_q.x), 18.0) * 1.2 * band, fe = (1.0 - smoothstep(0.65, 1.0, abs(u.x))) * (1.0 - smoothstep(0.7, 1.0, abs(u.y)));
        L = (col * band * (0.35 + 0.45 * c1) * (1.0 - lane * 0.85) + mix(col, vec3(1.0), 0.6) * st * band) * fe; }
      if (v_k > 701.5 && v_k < 702.5) { // 702 Gaia's air (a disc quad: uv radius 1; her disc at radius v_q.x): a thin bright limb of blue air, brightest on her sunlit side (v_q.y the sun's angle), a soft halo; v_q.z its strength
        float R0 = clamp(v_q.x, 0.2, 0.9), d = r - R0, side = 0.4 + 0.6 * max(0.0, cos(an - v_q.y)), limb = exp(-sq(d / 0.025)) * side, halo = exp(-max(d, 0.0) * 7.0) * smoothstep(-0.02, 0.0, d) * (0.25 + 0.5 * side);
        L = (mix(col, vec3(1.0), 0.4) * limb + col * halo * 0.6) * v_q.z * (1.0 - smoothstep(0.8, 1.0, r)); }
      if (v_k > 702.5 && v_k < 703.5) { // 703 the silver tide's crest (uv.x -1..1 across, uv.y -1 above .. 1 below, the crest at 0): a wavering bright crest line, caustic light netting the water under it, foam sparkles; v_q.x seed, v_q.y the caustics, v_q.z the quad's width in tiles (the waves' scale)
        float wv = max(1.0, v_q.z), x = u.x * wv, y0 = 0.12 * sin(x * 1.9 + tt * 2.0) + 0.09 * sin(x * 0.7 - tt * 1.3 + v_q.x), d = u.y - y0;
        float crest = exp(-sq(d / 0.06)), glowA = exp(-abs(d) * 5.0) * 0.4, below = smoothstep(-0.02, 0.15, d) * (1.0 - smoothstep(0.3, 1.0, d));
        vec2 p = vec2(x * 1.6, u.y * 2.2 - tt * 0.3); float c1 = fbm(p + vec2(tt * 0.15, 0.0)), net = 1.0 - smoothstep(0.0, 0.05, abs(fbm(p * 1.8 + c1 * 1.2) - 0.5));
        float foam = pow(n2(vec2(x * 7.0 - tt * 1.6, v_q.x)), 14.0) * 3.0 * exp(-sq(d / 0.08)), fe = 1.0 - smoothstep(0.92, 1.0, abs(u.x));
        L = (mix(col, vec3(1.0), 0.6) * (crest * 0.9 + foam) + col * (glowA + net * below * 0.45 * v_q.y)) * fe; }
      if (v_k > 703.5) { // 704 a pull (a disc quad: uv radius 1 its reach): rings of pale light drifting inward to the heart and brightening there, a soft rim at its reach; v_q.x seed, v_q.y strength, v_q.z pace
        float ph = fract(r * 3.0 + tt * (0.25 + v_q.z) + v_q.x), rings = exp(-sq((ph - 0.5) / 0.12)) * (0.3 + 0.7 * r) * (1.0 - smoothstep(0.85, 1.0, r)), rim = exp(-sq((r - 0.93) / 0.035)), heart = exp(-r * r / 0.02);
        L = col * (rings * 0.35 + rim * 0.5 + heart * 0.6) * v_q.y * (0.85 + 0.15 * sin(an * 5.0 + tt)) * (1.0 - smoothstep(0.97, 1.0, r)); } }
    /*</HE-FX>*/
    else if (v_k > 135.5 && v_k < 140.5) { // (v420 GC) the Gate of Cancer's light (20o-rift-gate-cancer.js, 20o1-cancer-props.js). v_c its colour
      float tt = u_t, an = atan(u.y, u.x);
      if (v_k < 136.5) { // 136 the arena's carved lunar rings (its quad the arena's ellipse: uv a unit disc): the gold-inlaid rings at 0.3 and 0.86 and the carved ring at 0.58, light running round each in slow pulses, a soft pool on the sigil at the heart; v_q.x strength, v_q.y seed, v_q.z the sigil's glow
        for (int i = 0; i < 3; i++) { float fi = float(i), rr = i == 0 ? 0.3 : (i == 1 ? 0.58 : 0.86), d = (r - rr) / 0.0065, run = pow(0.5 + 0.5 * sin(an * (2.0 + fi * 2.0) - tt * (0.35 - 0.22 * fi) + v_q.y + fi * 1.7), 7.0), gold = i == 1 ? 0.0 : 1.0;
          L += mix(col, vec3(1.0, 0.86, 0.5), gold * 0.7) * (exp(-d * d * 0.5) * (0.2 + 0.8 * run) + exp(-abs(d) * 0.2) * 0.1 * (0.4 + run)) + vec3(1.0, 0.95, 0.85) * exp(-d * d * 1.5) * pow(run, 4.0) * 0.6 * gold; }
        L = L * v_q.x + col * exp(-r * r / 0.012) * 0.5 * v_q.z; L *= 1.0 - smoothstep(0.94, 1.0, r); }
      else if (v_k < 138.5) { // 138 light pouring through a doorway, from its source (uv.y -1) fanning toward uv.y 1: rays stirring, dust glittering in it; v_q.x the opening's width at the source (of the quad's), v_q.y seed, v_q.z dust
        float h = u.y * 0.5 + 0.5, w = mix(max(v_q.x, 0.05), 1.0, h), x = u.x / w, rays = 0.5 + 0.5 * fbm(vec2(x * 5.0 + v_q.y, h * 0.7 - tt * 0.12)), core = exp(-x * x * 2.2), side = 1.0 - smoothstep(0.55, 1.0, abs(x)), fall = pow(1.0 - h, 1.3) * smoothstep(0.0, 0.08, h);
        float dust = pow(n2(vec2(u.x * 24.0 + v_q.y, u.y * 15.0 - tt * 0.7)), 16.0) * 5.0 * v_q.z;
        L = (col * (core * 0.6 + 0.4) * rays + mix(col, vec3(1.0), 0.65) * core * core * 0.45 * (1.0 - h)) * side * fall + vec3(1.0, 0.97, 1.0) * dust * side * (1.0 - h) * smoothstep(0.0, 0.1, h); }
      else if (v_k < 139.5) { // 139 a moon's halo: a corona round a disc of radius v_q.x (uv), a faint ring of ice light at 1.9 times it, slow rays; v_q.y seed, v_q.z strength
        float d = max(r - v_q.x, 0.0), ry = 0.7 + 0.3 * fbm(vec2(an * 4.0 + v_q.y, r * 2.0 - tt * 0.05));
        L = (col * (exp(-d / (v_q.x * 0.3)) * 0.8 + exp(-d / (v_q.x * 1.3)) * 0.3) * ry + mix(col, vec3(1.0), 0.5) * exp(-sq((r - v_q.x * 1.9) / (v_q.x * 0.07))) * 0.16) * smoothstep(v_q.x * 0.93, v_q.x, r) * v_q.z; L *= 1.0 - smoothstep(0.82, 1.0, r); }
      else { // 140 a pearl's light: a soft core, an iridescent sheen turning round it (rose, aqua, gold) and a bright point; v_q.x its turn, v_q.y seed, v_q.z the sheen
        float hue = an + tt * v_q.x + v_q.y; vec3 ir = mix(vec3(1.0), 0.5 + 0.5 * cos(vec3(0.0, 2.1, 4.2) + hue * 2.0 + r * 6.0), 0.55);
        L = col * exp(-r * r * 5.0) * 0.8 + ir * exp(-sq((r - 0.42) / 0.16)) * 0.35 * v_q.z + vec3(1.0) * exp(-r * r * 60.0) * 0.6; L *= 1.0 - smoothstep(0.8, 1.0, r); } }
    else if ((v_k > 75.5 && v_k < 77.5) || (v_k > 78.5 && v_k < 79.5)) { // (v415 EA) Earth's light
      if (v_k < 76.5) { // a crystal's light (as kind 73: eaCSet): its inner glow by its thickness (v_c.r), glints on its edges and twinkles on its facets,
        // v_c.b a band of golden light climbing it (0..1 of its height; 0 none), v_c.g its charge: light flooding up from the root, its fractures white-hot
        eaCSet(u); float cov = clamp(eaSil + 0.5, 0.0, 1.0);
        if (cov > 0.003) { float th = clamp(eaTh / (eaRR * 2.0), 0.0, 1.0), zn = eaMD < 0.5 ? eaQ.z : eaQ.z + 0.5, gl = v_c.r, ch = v_c.g, bd = v_c.b, ab = eaMD < 0.5 ? smoothstep(0.06, 0.14, eaQ.z) : 1.0, fh = h1(floor(eaN1.xy * 23.0 + 50.0) + eaN1.z * 3.7);
          float ed = 1.0 - smoothstep(0.3, 1.8, eaEd), tw = pow(0.5 + 0.5 * sin(u_t * (2.0 + fh * 3.0) + fh * 40.0 + eaSD), 18.0), sp = pow(max(dot(eaN1.xyz, eaHv), 0.0), 10.0);
          L = mix(vec3(0.8, 0.4, 0.06), vec3(1.0, 0.72, 0.3), th) * gl * (0.06 + 0.7 * th * th) * 0.6 * ab + vec3(1.0, 0.91, 0.72) * ed * (0.22 * gl + 0.7 * tw * (0.3 + gl)) * ab + vec3(1.0, 0.96, 0.86) * tw * sp * 0.7;
          if (bd > 0.001) L += vec3(1.0, 0.82, 0.42) * exp(-sq((zn - bd) / 0.11)) * (0.55 + 0.65 * th) * 1.2 * ab;
          if (ch > 0.001) { float cr = abs(n3(eaQ * vec3(14.0, 14.0, 4.0) / max(eaRR * 5.0, 0.3) + eaSD) - 0.5); L += vec3(1.0, 0.78, 0.32) * (1.0 - smoothstep(ch * 1.15 - 0.18, ch * 1.15, zn)) * (0.3 + 0.6 * ch) * (0.45 + 0.55 * th) * ab + vec3(1.0, 0.97, 0.88) * (1.0 - smoothstep(0.012, 0.035, cr)) * smoothstep(0.15, 0.85, ch) * 1.3 * ab; }
          L *= cov; } }
      else if (v_k < 77.5) { // floor fissures in light (v_q.x its form): 0 the six-pointed pattern (eaHex; the quad its radius x 1.18; v_q.y seed, v_q.z the trace 0..1),
        // its tracing heads bright; 1 an impact's cracks (eaWeb: v_q.z rays + 0.99 x their reach). v_c.r the heat (white-hot -> gold -> amber -> a dull red as it
        // cools), v_c.g a pulse; a white-gold core, amber round it, embers flickering along it
        float md = v_q.x, ht = v_c.r; vec2 dd;
        if (md < 0.5) { vec2 hx = eaHex(u * 1.18, v_q.z, v_q.y); dd = vec2(hx.x, 0.5); L = vec3(1.0, 0.86, 0.5) * exp(-hx.y / 0.03) * 0.9 + vec3(0.85, 0.5, 0.1) * exp(-hx.y / 0.09) * 0.4; }
        else dd = eaWeb(u * 1.1, v_q.y, floor(v_q.z + 0.0001), fract(v_q.z) / 0.99);
        float d = dd.x, w = 0.005 + 0.008 * (1.0 - dd.y); vec2 eg = floor(u * 34.0 + v_q.y); float em = step(0.8, h1(eg)) * pow(0.5 + 0.5 * sin(u_t * (5.0 + 6.0 * h1(eg + 3.3)) + h1(eg + 1.7) * 30.0), 3.0);
        vec3 hot = mix(vec3(0.5, 0.1, 0.02), mix(vec3(0.95, 0.52, 0.1), vec3(1.0, 0.95, 0.78), smoothstep(0.55, 1.0, ht)), smoothstep(0.08, 0.5, ht));
        L += hot * exp(-sq(d / w)) * 1.1 + mix(vec3(0.85, 0.45, 0.08), hot, 0.4) * exp(-d / 0.028) * 0.45 * (0.4 + 0.6 * ht) + vec3(0.85, 0.5, 0.1) * exp(-d / 0.1) * 0.12 * ht + vec3(1.0, 0.72, 0.28) * em * exp(-d / 0.014) * (0.3 + 0.7 * ht);
        L *= (1.0 - smoothstep(0.88, 1.0, r)) * (1.0 + v_c.g); }
      else { // 79 shock light (v_q.x its form): 0 a shockwave across the floor (a ring at 0.8 of its quad; v_q.z its width, of the radius; v_q.y seed; v_c its colour):
        // a sharp bright crest, pressure ripples trailing inside it, a faint halo ahead; 1 an impact flash (v_q.y seed, v_q.z its age 0..1): a white-gold core, a
        // burst of sharp rays, a soft halo, a flat streak
        if (v_q.x < 0.5) { float an = atan(u.y, u.x), rr = r / 0.8 + (n2(vec2(an * 5.0, v_q.y)) - 0.5) * 0.025, w = max(v_q.z, 0.02), x = (1.0 - rr) / w;
          float crest = exp(-sq((rr - 1.0) / (w * 0.22))), rip = (0.5 + 0.5 * cos(x * 10.0 - 1.0)) * exp(-max(x, 0.0) * 1.1) * step(0.0, x) * smoothstep(0.0, 0.25, x), ahead = exp(-max(rr - 1.0, 0.0) / 0.03) * step(1.0, rr);
          L = (col * (crest + rip * 0.4 + ahead * 0.25) + vec3(1.0, 0.97, 0.88) * pow(crest, 3.0) * 0.55) * (0.75 + 0.5 * n2(vec2(an * 12.0, v_q.y + u_t * 2.0))) * (1.0 - smoothstep(0.92, 1.0, r)); }
        else { float ag = clamp(v_q.z, 0.0, 1.0), an = atan(u.y, u.x), ry = pow(abs(cos(an * 4.0 + v_q.y)), 30.0) + 0.7 * pow(abs(cos(an * 7.0 - v_q.y * 2.0)), 50.0);
          L = vec3(1.0, 0.98, 0.9) * exp(-r * r * 40.0 / (1.0 + ag * 2.0)) * (1.0 - ag) * 1.4 + col * exp(-r * 3.2) * 0.6 * (1.0 - ag * ag) + mix(col, vec3(1.0, 0.95, 0.8), 0.5) * ry * exp(-r * (2.0 + 3.0 * ag)) * (1.0 - ag) * 0.9
            + mix(col, vec3(1.0), 0.4) * exp(-abs(u.y) * 28.0) * exp(-abs(u.x) * 2.5) * (1.0 - ag) * 0.5;
          L *= 1.0 - smoothstep(0.85, 1.0, r); } } }
    else if (v_k > 54.5 && v_k < 55.5) { // (v404 DK) a cut's light (as kind 54): violet energy brightening toward the sharp edge, a crisp violet-white
      // edge line with a halo outside it, streaks racing along it, a crimson filament inside; v_q.x span, v_q.y tail strength, v_q.z thickness
      vec3 B = dcr(u, v_q.x, v_q.z); float d = B.x, v = clamp(B.y, 0.0, 1.0), sl = atan(u.y, u.x) * r, al = mix(1.0, v_q.y, v) * B.z, st = fbm(vec2(sl * 7.0 + t * 6.0, d * 3.0)), e = clamp(1.0 - d, 0.0, 1.0), inb = step(0.0, d) * (1.0 - smoothstep(0.8, 1.05, d));
      L = (mix(vec3(0.43, 0.16, 0.66), vec3(0.65, 0.36, 1.0), e) * (0.1 + 0.7 * pow(e, 2.2)) * inb + vec3(0.94, 0.88, 1.0) * exp(-sq(d / 0.06)) * 1.1 + vec3(0.65, 0.36, 1.0) * exp(-max(-d, 0.0) * 9.0) * step(d, 0.0) * 0.4
        + vec3(0.8, 0.6, 1.0) * smoothstep(0.55, 0.85, st) * inb * e * 0.6 + vec3(0.82, 0.09, 0.25) * exp(-sq((d - 0.3) / 0.04)) * (0.55 + 0.45 * sin(sl * 18.0 + t * 9.0)) * 0.75) * al; }
    else if (v_k > 80.5 && v_k < 81.5) { // (v415 EB) a rock's light (kind 80's cast, the same values): mode 0 the boulder's veins burning (ramped by the heat), a warm halo
      // round them, its entry's hot side; mode 1 the stone's gold seam glowing with the heat, its gold flecks glinting as it turns
      float md = floor(v_q.z), ht = fract(v_q.z) / 0.9, sd = floor(v_q.y), en = fract(v_q.y) / 0.9; vec3 P, N; vec4 Hc = ebCast(u * 1.12, md, v_q.x, sd, P, N);
      if (Hc.x > 0.5) {
        if (md < 0.5) { vec3 V = ebVein(P, sd, Hc.z, Hc.w); float pu = 0.8 + 0.2 * sin(u_t * 3.0 + n3(P * 3.0) * 9.0), fr = pow(1.0 - max(N.z, 0.0), 2.5);
          L = ramp(0.55 + 0.35 * pu + 0.35 * ht) * V.x * (0.45 + 0.6 * ht) + vec3(0.9, 0.36, 0.05) * V.y * (0.04 + 0.26 * ht) + ramp(0.5 + 0.35 * en) * en * smoothstep(0.2, 0.95, N.y + 0.2) * fr * 0.6; }
        else { float sg = abs(dot(P, normalize(vec3(1.0, 0.35 * sin(sd), 0.3))) - 0.12 * sin(sd * 2.1) + (n3(P * 6.0) - 0.5) * 0.06); vec3 gq = floor(P * 9.0), gh = ebH(gq + sd), gf = P * 9.0 - gq - 0.5 - (gh - 0.5) * 0.5;
          float fl = step(0.86, gh.x) * (1.0 - smoothstep(0.06, 0.16, length(gf))), tw = pow(max(dot(normalize(N + (gh - 0.5) * 1.2), normalize(vec3(-0.5, -0.62, 1.6))), 0.0), 40.0);
          L = vec3(1.0, 0.72, 0.25) * (exp(-sq(sg / 0.032)) * (0.22 + 0.9 * ht) + exp(-sq(sg / 0.07)) * 0.3 * ht) + vec3(1.0, 0.9, 0.6) * fl * tw * 1.5; }
        L *= smoothstep(0.0, 0.03, Hc.y); } }
    else if (v_k > 82.5 && v_k < 83.5) { // (v415 EB) light in the floor (uv a unit disc squashed by its quad; v_q.y seed). Mode 0 (v_q.z) a crater's cracks: nine warped radial
      // cracks branching, a cellular web round the middle, spread out to v_q.z's fraction / 0.9, cooling with v_q.x (1 white-hot .. 0 a dull red). Mode 1 the quicksand's
      // light: amber in the gaps between its plates (v_q.x how open), its Celestial gold veins with light running inward (v_q.z's fraction / 0.9 their strength)
      float md = floor(v_q.z), fq = fract(v_q.z) / 0.9, sd = v_q.y, an = atan(u.y, u.x), ht = v_q.x;
      if (md < 0.5) {
        float wa = an + 0.42 * (fbm(vec2(r * 2.6, sd)) - 0.5) + 0.1 * (n2(vec2(r * 11.0, sd + 3.0)) - 0.5), sc = wa / 6.2831853 * 9.0 + sd, id = floor(sc + 0.5), dd = abs(sc - id) * 6.2831853 / 9.0 * r;
        float ln = 0.5 + 0.5 * h1(vec2(id, sd)), w = (0.008 + 0.022 * max(0.0, 1.0 - r / ln)) * smoothstep(0.0, 0.08, r), reach = ln * fq, cut = 1.0 - smoothstep(-0.12, 0.0, r - reach);
        float cr = exp(-sq(dd / max(w, 0.003))) * cut * smoothstep(0.03, 0.12, r);
        float sc2 = (an + 0.5 * (fbm(vec2(r * 3.3, sd + 7.0)) - 0.5)) / 6.2831853 * 23.0 + sd * 2.0, id2 = floor(sc2 + 0.5), dd2 = abs(sc2 - id2) * 6.2831853 / 23.0 * r, r0 = 0.2 + 0.45 * h1(vec2(id2, sd + 1.0));
        float br = exp(-sq(dd2 / 0.007)) * step(0.45, h1(vec2(id2, sd + 2.0))) * smoothstep(r0, r0 + 0.04, r) * (1.0 - smoothstep(-0.08, 0.06, r - r0 - 0.3 * fq)) * smoothstep(0.3, 0.6, fq);
        vec4 ce = ebCell(u * 7.0 + sd); float wr = 1.0 - smoothstep(-0.1, 0.05, r - 0.42 * fq), web = exp(-sq(ce.x / 0.045)) * wr;
        float k = max(cr, max(br * 0.8, web * 0.85)), hal = (exp(-sq(dd / max(w * 4.0, 0.012))) * cut + exp(-sq(ce.x / 0.14)) * wr) * 0.22;
        L = ramp(clamp(0.38 + 0.7 * ht * (1.1 - 0.6 * r), 0.0, 1.1)) * k + vec3(0.85, 0.32, 0.05) * hal * (0.3 + 0.7 * ht) + ramp(0.5 + 0.5 * ht) * exp(-r * r * 30.0) * 0.5 * ht;
        L *= 1.0 - smoothstep(0.9, 1.0, r); }
      else { vec3 Lq = vec3(0.0);
        if (ht > 0.0) { vec4 ce = ebCell(u * 4.6 + sd); Lq += vec3(1.0, 0.62, 0.16) * (exp(-sq(ce.x / (0.012 + 0.03 * ht))) * 0.9 + exp(-sq(ce.x / 0.06)) * 0.25) * ht; }
        if (fq > 0.0) { float wa = an + 0.5 * (fbm(vec2(r * 2.2, sd + 5.0)) - 0.5), sc = wa / 6.2831853 * 9.0 + sd, id = floor(sc + 0.5), dd = abs(sc - id) * 6.2831853 / 9.0 * r, pl = fract(-r * 0.8 + u_t * 0.35 + id * 0.37);
          Lq += vec3(1.0, 0.75, 0.3) * (exp(-sq(dd / 0.006)) * 0.55 + exp(-sq(dd / 0.022)) * 0.15) * smoothstep(0.1, 0.25, r) * fq * (0.45 + 1.2 * exp(-sq((pl - 0.5) / 0.06))); }
        L = Lq * (1.0 - smoothstep(0.82, 0.97, r)); } }
    else if (v_k > 97.5 && v_k < 98.5) { // (v417 GH, Fault Line) the light in its crack (as kind 97: ghCr): amber deep in its core, white-gold while the heat v_q.z is high, a soft haze over
      // the lips, its side cracks lit, embers flickering along it; v_c its colour
      vec4 K = ghCr(u, v_q); float ht = clamp(v_q.z, 0.0, 1.5), d = abs(K.x), hw = max(K.z, 0.002), fl = 0.75 + 0.25 * n2(vec2(K.w * 6.0 - t * 3.0, 1.7)), em = step(0.86, h1(floor(vec2(K.w * 16.0, u.y * 5.0)))) * pow(0.5 + 0.5 * sin(u_t * 7.0 + K.w * 40.0), 4.0);
      L = (eramp(0.3 + 0.62 * ht, col) * exp(-sq(d / (hw * 0.85))) * 1.1 + col * exp(-d / 0.07) * 0.3 * ht + col * exp(-max(K.y, 0.0) / 0.01) * 0.5 * ht * step(0.004, K.z) + vec3(1.0, 0.8, 0.4) * em * exp(-d / 0.02) * 0.6) * fl * min(1.0, ht * 1.4);
      L *= 1.0 - smoothstep(0.85, 1.0, abs(u.y)); }
    else if (v_k > 87.5 && v_k < 88.5) { // (v415 TI, Titan) glowing earth fractures on the floor (a unit disc squashed to it): ember light along the cracks out to the front v_q.x, hottest just behind it; v_q.y seed, v_q.z heat; v_c its colour
      vec3 cr = ttnCr(u, v_q.y, 1.0); float an = atan(u.y, u.x), lt = 1.0 - smoothstep(v_q.x - 0.12, v_q.x, r), band = exp(-sq((r - v_q.x) / 0.07)) * step(r, v_q.x + 0.05), fl = 0.8 + 0.2 * n2(vec2(r * 7.0 - t * 2.0, an * 4.0 + v_q.y));
      float k = (cr.x + 0.55 * cr.y) * lt, temp = v_q.z * (0.3 + 0.62 * k + 0.55 * band * cr.x) * (1.0 - 0.3 * r) * fl;
      L = eramp(temp, col) * min(1.0, k * 1.4 + band * cr.x * 0.8) + col * exp(-sq(cr.z / 0.07)) * lt * 0.1 * v_q.z * (1.0 - r);
      L *= 1.0 - smoothstep(0.9, 1.0, r); }
    else if (v_k > 90.5 && v_k < 91.5) { // (v415 TI, Titan) the amber summoning sigil (a unit disc on the floor, turned by its quad): drawn on from the middle out as v_q.x goes 0..1; v_q.y seed, v_q.z heat; v_c its colour
      float m = ttnSig(u, v_q.y), an = atan(u.y, u.x), rv = smoothstep(r - 0.12, r + 0.02, v_q.x * 1.12), fl = 0.84 + 0.16 * n2(vec2(an * 3.0 + v_q.y, t * 2.3)), core = exp(-m * m), halo = exp(-m * m / 14.0);
      L = (col * 0.4 * halo + mix(col, vec3(1.0, 0.92, 0.72), 0.55) * core * 0.8 + vec3(1.0, 0.97, 0.88) * core * core * 0.5) * v_q.z * fl * rv + col * 0.16 * (1.0 - r) * rv * v_q.z;
      L *= 1.0 - smoothstep(0.95, 1.0, r); }
    else if (v_k > 112.5 && v_k < 116.5) { // (v417 MH, Mercury's Hammer) its light: 113 a swing's (the quad as kind 112: the steel face's bright edge sweeping round at the head's
      // outer radius, warm, fading back along the trail, a flash at the head; v_q.x span, v_q.y the band's inner radius, v_q.z strength); 114 the magical grip (uv.x along the
      // handle, uv.y across: bands of amber light wrapped round it like fingers, flowing, a soft halo; v_q.x strength, v_q.y seed); 116 the impact's cracks lit amber (the quad
      // as kind 115: out to v_q.x, hottest near the middle, cooling with v_q.z; v_q.y seed)
      if (v_k < 113.5) { float an = atan(u.y, u.x); if (an < -0.35) an += 6.2831853; float x = an / max(v_q.x, 0.05), lead = smoothstep(-0.12, 0.0, an), tail = pow(max(0.0, 1.0 - x), 2.2);
        float band = smoothstep(v_q.y - 0.06, v_q.y + 0.05, r) * (1.0 - smoothstep(0.94, 1.0, r)), eg = exp(-sq((r - 0.955) / 0.022)), fl = 0.7 + 0.3 * n2(vec2(r * 40.0, an * 3.0 - t * 2.0));
        L = (col * band * 0.28 + mix(col, vec3(1.0, 0.95, 0.85), 0.6) * eg * 1.1) * lead * tail * fl * v_q.z + vec3(1.0, 0.92, 0.75) * exp(-sq(an / 0.12)) * (eg + 0.25 * band) * 0.35 * v_q.z; }
      else if (v_k < 114.5) { float fl = n2(vec2(u.x * 5.0 - t * 1.5, v_q.y)), bands = 0.0;
        for (int i = 0; i < 4; i++) { float fi = float(i), xc = -0.56 + fi * 0.37 + 0.05 * sin(t * 3.0 + fi * 1.7), w = (u.x - xc - u.y * 0.35) / 0.075; bands += exp(-w * w) * (1.0 - smoothstep(0.5, 0.95, abs(u.y))); }
        float halo = exp(-(u.x * u.x * 1.4 + u.y * u.y * 2.6) * 2.0), core = exp(-u.y * u.y * 30.0) * (1.0 - smoothstep(0.55, 1.0, abs(u.x)));
        L = (col * halo * 0.45 + mix(col, vec3(1.0, 0.92, 0.7), 0.5) * bands * (0.7 + 0.5 * fl) + vec3(1.0, 0.85, 0.5) * core * 0.3) * v_q.x * (1.0 - smoothstep(0.8, 1.0, max(abs(u.x), abs(u.y)))); }
      else if (v_k > 115.5) { vec3 K = mhCrk(u, v_q.y); float rr = r + 0.04 * (n2(u * 6.0 + v_q.y) - 0.5), reach = 1.0 - smoothstep(v_q.x - 0.1, v_q.x + 0.02, rr), temp = v_q.z * (1.0 - 0.55 * rr) * (0.85 + 0.15 * n2(u * 9.0 - t));
        L = eramp(temp * K.x, col) * K.x * reach + col * 0.14 * v_q.z * (1.0 - smoothstep(0.0, 0.45, rr)) * reach; L *= 1.0 - smoothstep(0.86, 1.0, r); } }
    else if (v_k > 69.5 && v_k < 70.5) { // (v412 LM) Light Strong's light: v_q.x 0 a lantern's light spilling on the floor (uv a unit disc squashed by its quad; v_q.y
      // its turn, v_q.z its flicker seed): warm at its middle, v_c outward, hexagonal, the soft shadows of its six rods radiating; 1 / 2 a mirror's left / right
      // half breaking up into glints (as kind 69: its frame's wire, rims and bead lit, its face faint)
      if (v_q.x < 0.5) { float an = atan(u.y, u.x) - v_q.y, hx = mod(an, 1.0471976) - 0.5235988, rr = r * mix(1.0, 0.866 / cos(hx), 0.5), fk = 1.0 + 0.07 * sin(u_t * 17.0 + v_q.z * 3.0) + 0.05 * sin(u_t * 29.3 + v_q.z), sh = smoothstep(0.7, 1.0, cos(6.0 * an)) * smoothstep(0.1, 0.5, rr);
        L = mix(vec3(1.0, 0.93, 0.9), col, smoothstep(0.0, 0.55, rr)) * exp(-rr * rr * 2.6) * (1.0 - 0.38 * sh) * fk * (1.0 - smoothstep(0.8, 1.0, r)); }
      else { vec2 p = vec2(u.x * 48.0, u.y * 88.0); float dO = lmAr(p, 42.0, 84.0), dI = lmAr(p, 29.0, 71.0), mk = (1.0 - smoothstep(-0.7, 0.7, dO)) * (v_q.x < 1.5 ? 1.0 - smoothstep(-0.5, 0.5, p.x) : smoothstep(-0.5, 0.5, p.x)), fr = smoothstep(-0.6, 0.6, dI);
        float fw = clamp(dI / max(dI - dO, 0.01), 0.0, 1.0), wire = exp(-sq(lmAr(p, 37.5, 79.5) / 1.3)), rim = exp(-sq(dO / 1.5)) + exp(-sq(dI / 1.2));
        L = (col * fr * (0.3 + 0.4 * exp(-sq((fw - 0.84) / 0.12))) + vec3(1.0, 0.94, 0.97) * (wire * 0.85 + rim * 0.5) * fr + vec3(1.0, 0.85, 0.93) * (1.0 - fr) * 0.22) * mk; } }
    else if (v_k > 58.5 && v_k < 59.5) { // (v404 DK) an eclipse's corona round a dark disc of radius 0.42: a thin silver ring at the limb, streamers of
      // silver-violet light flickering out of it, fine rays at v_q.x >= 1; v_q.y seed, v_q.z its pulse
      float an = atan(u.y, u.x), h = max(r - 0.42, 0.0), st = fbm(vec2(an * 3.0 + v_q.y, h * 4.0 - t * 0.5)), st2 = fbm(vec2(an * 9.0 - v_q.y, h * 9.0 - t * 1.1)), reach = 0.1 + 0.36 * st * st + 0.12 * st2;
      L = vec3(0.93, 0.9, 0.98) * exp(-sq((r - 0.425) / 0.018)) * 1.1 + mix(vec3(0.65, 0.36, 1.0), vec3(0.93, 0.9, 0.98), exp(-h * 8.0)) * exp(-h / max(reach, 0.02)) * smoothstep(0.4, 0.43, r) * (0.55 + 0.45 * st2) * 0.8;
      if (v_q.x > 0.5) L += vec3(0.9, 0.86, 1.0) * pow(0.5 + 0.5 * cos(an * 16.0 + v_q.y * 3.0), 12.0) * exp(-h * 3.5) * smoothstep(0.41, 0.44, r) * 0.55;
      L *= (1.0 + 0.4 * v_q.z) * (1.0 - smoothstep(0.85, 1.0, r)); }
    else if (v_k > 41.5 && v_k < 44.5) { // (v402, Sunflare light)
      if (v_k < 42.5) { // its corona (the heart fills the inner 0.43): curved crescent strips of rose light turning, at v_q.x >= 2 a second
        // ring of thinner magenta-and-lavender strips curling the other way, at 3 fine pearl-and-gold rays; a soft halo where it leaves
        // the heart, all of it flickering like plasma. v_q.y its turn (seconds), v_q.z the tick's pulse
        float an = atan(u.y, u.x), T2 = v_q.y, u1 = clamp((r - 0.42) / 0.46, 0.0, 1.0), a1 = an - 0.42 * pow(u1, 1.3) - T2 * 0.25, c1 = 0.5 + 0.5 * cos(a1 * 12.0);
        float fl = 0.7 + 0.6 * fbm(vec2(an * 4.0 + T2 * 0.4, r * 5.0 - u_t * 0.8)), env = sin(3.1416 * min(1.0, u1 * 1.15 + 0.05)) * (1.0 - 0.45 * u1) * smoothstep(0.36, 0.5, r);
        L = mix(vec3(1.0, 0.36, 0.8), vec3(0.91, 0.24, 0.67), u1) * pow(c1, 5.0) * env * 1.1 * fl + vec3(1.0, 0.83, 0.93) * pow(c1, 40.0) * env * 0.55;
        if (v_q.x > 1.5) { float u2 = clamp((r - 0.44) / 0.52, 0.0, 1.0), a2 = an + 0.32 * pow(u2, 1.3) + T2 * 0.42 + 1.0, id = mod(floor(a2 * 18.0 / 6.2832 + 0.5), 3.0);
          L += mix(vec3(0.91, 0.24, 0.67), vec3(0.84, 0.77, 1.0), step(0.5, id) * step(id, 1.5)) * pow(0.5 + 0.5 * cos(a2 * 18.0), 9.0) * sin(3.1416 * u2) * (1.0 - 0.3 * u2) * 0.65 * fl; }
        if (v_q.x > 2.5) { float a3 = an - T2 * 0.12, hh = h1(vec2(floor(a3 * 40.0 / 6.2832 + 0.5), 3.7)), u3 = clamp((r - 0.4) / (0.3 + 0.26 * hh), 0.0, 1.0);
          L += mix(vec3(1.0, 0.96, 0.99), vec3(1.0, 0.89, 0.63), step(0.83, hh)) * pow(0.5 + 0.5 * cos(a3 * 40.0), 14.0) * (1.0 - u3) * smoothstep(0.36, 0.44, r) * 0.6; }
        L += vec3(1.0, 0.36, 0.8) * exp(-sq((r - 0.44) / 0.14)) * 0.3 + vec3(1.0, 0.5, 0.85) * exp(-r * r * 3.0) * 0.22;
        L *= (1.0 + 0.35 * v_q.z) * edge; }
      else if (v_k < 43.5) { // its shaft (uv.y -1 at the heart .. 1 at the floor): a cone of light 0.36 as wide at its top, blush in its middle,
        // rose at its edges with a brighter rim down each side, strands of light flowing down it. v_q.x the tick's pulse, v_q.z gold strands
        float v = u.y * 0.5 + 0.5, hf = mix(0.36, 1.0, v), xs = u.x / hf, q = abs(xs);
        float vy = (0.25 + 0.75 * smoothstep(0.0, 0.3, v)) * (1.0 - smoothstep(0.72, 1.0, v)), k = exp(-q * q * 2.4) * (1.0 - smoothstep(0.82, 1.0, q)), rim = exp(-sq((q - 0.8) / 0.08)) * 0.35;
        float st = smoothstep(0.42, 0.8, fbm(vec2(xs * 9.0, v * 2.2 - u_t * 0.55))), fine = pow(n2(vec2(xs * 26.0 + 7.0, v * 1.5 - u_t * 0.9)), 4.0);
        vec3 c = mix(vec3(1.0, 0.83, 0.93), vec3(1.0, 0.56, 0.86), min(1.0, q * 2.0)); c = mix(c, vec3(1.0, 0.36, 0.8), clamp(q * 2.0 - 1.0, 0.0, 1.0)); c = mix(c, vec3(1.0, 0.89, 0.63), v_q.z * fine);
        L = c * ((k * 0.55 + rim) * (0.7 + 0.7 * st) + k * fine * 0.6) * vy * (1.0 + 0.2 * v_q.x) * step(q, 1.0); }
      else { // a heart drawn in light: its outline (v_q.x the line's half width), shown from its point round to v_q.y of the way up both
        // sides (1.1: all of it), and v_q.z of a halo glowing out from it
        vec2 p = hmap(u); float d = hsd(p), up = abs(atan(p.x, 0.55 - p.y)) / 3.1416, w = max(v_q.x, 0.01), sh = 1.0 - smoothstep(v_q.y - 0.05, v_q.y, up);
        L = mix(col, vec3(1.0), 0.75 * exp(-sq(d / (w * 0.4)))) * exp(-sq(d / w)) * sh + col * v_q.z * exp(-max(d, 0.0) * 7.0) * (d > 0.0 ? 1.0 : 0.35);
        L *= 1.0 - smoothstep(0.88, 1.0, max(abs(u.x), abs(u.y))); } }
    else if (v_k > 47.5 && v_k < 51.5) { // (v404 LT) Light's light: 48 a heart of light, 50 a star of light, 51 a column of light
      if (v_k < 48.5) { // a heart filled with soft light (pearl at its heart, blush, the quad's colour out to the rim), v_q.y the fill's strength; its rim
        // line (v_q.x its half width); v_q.z 0..3 nested outlines inside it, + 10 a halo outside
        vec2 p = hmap(u); float d = hsd(p), w = max(v_q.x, 0.004), ins = 1.0 - smoothstep(-0.012, 0.01, d), rc = length(p - vec2(-0.02, 0.56)), nn = mod(v_q.z, 10.0);
        L = mix(vec3(1.0, 0.96, 0.99), mix(vec3(1.0, 0.83, 0.93), col, smoothstep(0.12, 0.5, rc)), smoothstep(0.0, 0.25, rc)) * ins * v_q.y * (0.4 + 0.6 * exp(-rc * rc * 5.0) + 0.35 * smoothstep(-0.12, 0.0, d));
        L += mix(col, vec3(1.0), 0.7 * exp(-sq(d / (w * 0.45)))) * exp(-sq(d / w));
        for (int k = 1; k < 4; k++) { float fk = float(k); if (fk > nn + 0.5) break; float s = 1.0 - 0.2 * fk; vec2 c0 = vec2(0.0, 0.5); float dk = hsd((p - c0) / s + c0) * s; L += mix(col, vec3(1.0), 0.6 * exp(-sq(dk / (w * 0.4)))) * exp(-sq(dk / (w * 0.85))) * 0.8; }
        if (v_q.z > 9.5) L += col * exp(-max(d, 0.0) * 13.0) * (1.0 - ins) * 0.4 * (1.0 - smoothstep(0.6, 0.95, r));
        L *= 1.0 - smoothstep(0.86, 1.0, max(abs(u.x), abs(u.y))); }
      else if (v_k < 50.5) { // a five-pointed star of light (a point up, turned by v_q.y): v_q.z 0 a little star (a pearl body, the quad's colour at its edge, a
        // soft glow, v_q.x the glow's strength); v_q.z > 0 the Wish star's outline or wave (its profile wprof, a point toward +u.x, its edge at 0.8 of
        // the quad): a pearl leading edge (v_q.z its width), a rose band inside, a translucent candy body of v_q.x, a halo; drawn round from the
        // point to v_q.y of the way (1 all)
        float ca = cos(v_q.y), sa = sin(v_q.y); vec2 p = vec2(u.x * ca - u.y * sa, -(u.x * sa + u.y * ca));
        if (v_q.z < 0.001) { float d = sd5(p, 0.62, 0.42), ins = 1.0 - smoothstep(-0.02, 0.02, d); L = mix(vec3(1.0, 0.97, 0.99), col, smoothstep(0.05, 0.55, length(p) / 0.62)) * ins + col * exp(-max(d, 0.0) * 9.0) * (1.0 - ins) * v_q.x; }
        else { float q = r / (0.8 * wprof(atan(u.y, u.x))), w = v_q.z, an = mod(atan(u.y, u.x), 6.2832) / 6.2832, sh = v_q.y > 0.999 ? 1.0 : 1.0 - smoothstep(v_q.y - 0.012, v_q.y, an);
          L = (vec3(1.0, 0.97, 0.99) * exp(-sq((q - 0.985) / w)) * 1.2 + col * exp(-sq((q - 0.94) / (w * 2.5))) * 0.65 + mix(col, vec3(1.0, 0.56, 0.86), 0.5) * smoothstep(0.3, 0.92, q) * (1.0 - smoothstep(0.96, 1.02, q)) * 0.3 * v_q.x + col * exp(-max(q - 1.0, 0.0) * 14.0) * step(1.0, q) * 0.2) * sh; }
        L *= 1.0 - smoothstep(0.86, 1.0, max(abs(u.x), abs(u.y))); }
      else { // a column of light (uv.x across, uv.y along: -1 its top .. 1 its foot): a soft halo, a rose body with a brighter limb, a pearl middle,
        // currents winding down it (v_q.x of them, 1..3), fine strands streaming down; v_q.y its length in half widths (so the currents keep
        // their shape on any column), v_q.z its ends' feather (0 none .. 1)
        float x = u.x, ax = abs(x), v = u.y * 0.5 + 0.5, yy = v * max(v_q.y, 1.0), s = t * 1.5, body = exp(-ax * ax * 3.0) * (1.0 - smoothstep(0.7, 1.0, ax)), limb = exp(-sq((ax - 0.56) / 0.08)) * (1.0 - smoothstep(0.66, 0.86, ax)), core = exp(-sq(x / 0.13));
        float cu = smoothstep(0.42, 0.82, fbm(vec2(x * 3.0 + 1.7, yy * 0.9 - s))) * 0.6 + pow(0.5 + 0.5 * sin(yy * 2.2 - s * 3.0 + asin(clamp(x / 0.7, -1.0, 1.0)) * 2.0), 6.0) * body * 0.7;
        if (v_q.x > 1.5) cu += pow(0.5 + 0.5 * sin(yy * 2.2 - s * 3.0 - asin(clamp(x / 0.7, -1.0, 1.0)) * 2.0 + 3.1416), 8.0) * body * 0.5;
        if (v_q.x > 2.5) cu += smoothstep(0.55, 0.9, fbm(vec2(x * 8.0 + 5.0, yy * 1.8 - s * 2.4))) * 0.4;
        float st = pow(n2(vec2(x * 24.0 + 3.0, yy * 0.5 - s * 1.6)), 6.0) * body, fe = v_q.z > 0.0 ? smoothstep(0.0, 0.12 * v_q.z, v) * (1.0 - smoothstep(1.0 - 0.18 * v_q.z, 1.0, v)) : 1.0;
        L = (col * exp(-ax * ax * 1.6) * 0.3 + col * body * (0.5 + 0.4 * cu) + mix(col, vec3(1.0, 0.85, 0.94), 0.5) * limb * 0.45 + vec3(1.0, 0.95, 0.98) * core * (0.75 + 0.25 * cu) + vec3(1.0, 0.88, 0.95) * st * 0.6) * fe * (1.0 - smoothstep(0.88, 1.0, ax)); } }
    else if (v_k > 25.5) { // (v361, water light)
      if (v_k < 26.5) { // caustic light: v_q.z > 0.5 on a sphere of water (the web of light inside it, a specular glint, its rim
        // glowing), else on the floor (a pool of rippling light fading out); v_q.x strength, v_q.y seed
        if (v_q.z > 0.5) { vec3 n = vec3(u, sqrt(max(0.0, 1.0 - r * r))); float cs = caus(n.xy / (0.55 + n.z) * 5.5 + vec2(v_q.y * 3.0 - 250.0), t * 0.5);
          float lit = clamp(dot(n, vec3(-0.5, -0.62, 0.6)) * 1.1, 0.0, 1.0), sd = clamp(dot(n, vec3(-0.45, -0.56, 0.69)), 0.0, 1.0), spec = pow(sd, 160.0) + 0.25 * pow(sd, 24.0), spec2 = pow(clamp(dot(n, vec3(0.42, 0.5, 0.76)), 0.0, 1.0), 60.0);
          L = (mix(col, vec3(1.0), 0.55) * cs * 1.0 * (0.35 + 0.65 * smoothstep(1.0, 0.25, r)) + col * exp(-r * r * 3.0) * 0.22) * (1.0 - smoothstep(0.82, 0.99, r)) + vec3(1.0) * (spec * 1.2 + spec2 * 0.35) * (1.0 - smoothstep(0.88, 0.99, r));
          L += mix(col, vec3(0.8, 1.0, 1.0), 0.45) * exp(-sq((r - 0.93) / 0.07)) * 0.6; L *= v_q.x; }
        else { float fall = exp(-r * r * 2.2) * (1.0 - smoothstep(0.7, 1.0, r)), cs = caus(u * vec2(7.5, 7.5) + vec2(v_q.y * 3.0 - 250.0), t * 0.45);
          L = (mix(col, vec3(1.0), 0.4) * cs * 1.1 + col * 0.12) * fall * v_q.x; } }
      else if (v_k < 27.5) { // foam and spray: a churning white cloud breaking into droplets as it spreads (v_q.z 0..1)
        vec2 w = u + 0.3 * vec2(fbm(u * 2.0 + v_q.y) - 0.5, fbm(u * 2.0 + v_q.y + 4.0) - 0.5); float rr = length(w), an = atan(w.y, w.x), f = fbm(w * 3.2 + vec2(v_q.y, -t * 0.7)), g = fbm(vec2(an * 4.0 + v_q.y, rr * 5.0 - t * 1.5));
        float dns = exp(-rr * rr * (2.2 + 1.5 * v_q.z)) * smoothstep(0.32 + 0.25 * v_q.z, 0.78, f) * (1.0 - 0.6 * v_q.z * exp(-rr * rr * 6.0));
        vec2 cg = vec2(an * 7.0 + v_q.y, rr * 9.0 - t * 2.5 - v_q.z * 4.0), ci = floor(cg), cf = fract(cg) - 0.5 - (vec2(h1(ci + 3.1), h1(ci + 7.7)) - 0.5) * 0.5, df = cf * vec2(1.0, 1.6) / max(0.25, rr * 1.2);
        float drops = step(0.72, h1(ci)) * (1.0 - smoothstep(0.06, 0.16, length(cf * vec2(rr * 4.0 + 0.6, 1.0)))) * smoothstep(0.15, 0.4, rr) * (1.0 - smoothstep(0.7, 0.95, rr));
        vec2 bc = w * 6.0 + vec2(v_q.y * 3.0, t * 0.8), bi = floor(bc), bf = fract(bc) - 0.5 - (vec2(h1(bi + 2.2), h1(bi + 6.6)) - 0.5) * 0.4; float br = 0.12 + 0.18 * h1(bi + 4.4), bd = length(bf), bub = step(0.6, h1(bi + 8.8)) * (exp(-sq((bd - br) / 0.035)) * 0.8 + exp(-dot(bf + br * 0.45, bf + br * 0.45) * 900.0)) * exp(-rr * rr * 2.5);
        float cell = 1.0 - smoothstep(0.0, 0.5, abs(fbm(w * 7.0 + v_q.y * 2.0) - 0.5) * 3.0);
        L = (mix(col, vec3(1.0), 0.6) * dns * (0.6 + 0.35 * cell) + vec3(0.92, 1.0, 1.0) * drops * (0.6 + 0.6 * g) + vec3(0.85, 1.0, 1.0) * bub * 0.7) * v_q.x * (1.0 - smoothstep(0.75, 1.0, r)); }
      else if (v_k < 28.5) { // a ripple spreading on the water or the floor (quad 1.3 times its radius): a bright wavering crest,
        // smaller wavelets behind it, glints where the crest catches the light; v_q.x strength, v_q.z thickness
        float rr = r * 1.3, th = max(0.03, v_q.z), d = rr - 1.0, nn = fbm(vec2(atan(u.y, u.x) * 2.5 + v_q.y, rr * 3.0 - t * 0.6)), crest = exp(-sq((d + (nn - 0.5) * 0.05) / (th * 0.6))) * 0.8, tr = 0.0;
        for (int k = 1; k < 4; k++) { float fk = float(k); tr += exp(-sq((d + fk * th * 1.25 + (nn - 0.5) * 0.06) / (th * 0.45))) * (0.45 / fk); }
        L = (mix(col, vec3(1.0), 0.45) * (crest + tr) + col * step(rr, 1.0) * exp(-sq(d / (th * 4.0))) * 0.15 + vec3(1.0) * smoothstep(0.68, 0.88, nn) * crest * 0.8) * v_q.x * (1.0 - smoothstep(1.12, 1.28, rr)); }
/*<W>*/      else if (v_k > 32.5) { // (v370, wind light)
        if (v_k < 34.5) { // a blade of wind's light: a sharp luminous line along its outer edge, a soft halo outside it, the light fading
          // inward, bright streaks racing along it, glints; as kind 33
          vec4 B = wbl(u, v_q.x, v_q.z); float d = B.x, rr = r, md = floor(v_q.x / 10.0), along = md < 0.5 ? pow(clamp(1.0 - B.y, 0.0, 1.0), 1.1) : md < 1.5 ? 1.0 - smoothstep(0.75, 1.0, B.y) : 1.0;
          float inb = step(0.0, d + 0.01) * step(d, 1.0), prof = clamp(1.0 - d, 0.0, 1.0), edgeL = exp(-sq((rr - 0.794) / 0.0085)) * step(rr, 0.81) * smoothstep(-0.2, 0.15, 1.0 - d), halo = exp(-max(rr - 0.8, 0.0) * 45.0) * step(0.8, rr) * 0.3;
          float s1 = smoothstep(0.55, 0.85, fbm(vec2(B.w * 4.0 - t * 3.5, d * 7.0 + v_q.y))) * prof * inb, s2 = fbm(vec2(B.w * 1.5 - t * 1.2, d * 2.0 - v_q.y));
          vec2 gc = vec2(B.w * 9.0 - t * 2.0, d * 2.5), gi = floor(gc), gf = fract(gc) - 0.5; float gl = step(0.78, h1(gi + v_q.y)) * exp(-dot(gf, gf) * 70.0) * prof * inb;
          L = (mix(col, vec3(1.0), 0.4) * pow(prof, 1.5) * inb * (0.5 + 0.5 * s2) + vec3(0.9, 1.0, 0.96) * edgeL * 1.15 + mix(col, vec3(1.0), 0.65) * s1 * 0.55 + col * halo + vec3(1.0) * gl * 0.9) * along * B.z; }
        else if (v_k < 35.5) { // a sphere of turbulent air (quad 1.15 times its radius): translucent at its heart, ribbons of wind crossing
          // round it on three turning axes (the far side's fainter), a bright pressure front at its limb, wisps; v_q.x its core's light,
          // v_q.y seed, v_q.z spin
          vec2 w = u * 1.15; float rr = length(w), z = sqrt(max(0.0, 1.0 - rr * rr)), ins = 1.0 - smoothstep(0.975, 1.0, rr), tt = t * v_q.z, bands = 0.0, stk = 0.0; vec3 pf = vec3(w, z), pb = vec3(w, -z);
          for (int k = 0; k < 3; k++) { float fk = float(k), th = 1.15 + fk * 0.42, ph = tt * (0.8 + fk * 0.35) * (k == 1 ? -1.0 : 1.0) + fk * 2.1 + v_q.y * 3.0;
            vec3 ax = normalize(vec3(cos(ph) * sin(th), sin(ph) * sin(th) * 0.8, cos(th))), e1 = normalize(cross(ax, vec3(0.31, 0.0, 0.95))), e2 = cross(ax, e1);
            for (int s = 0; s < 2; s++) { vec3 p = s == 0 ? pf : pb; float wt = s == 0 ? 1.0 : 0.38, dd = dot(p, ax), psi = atan(dot(p, e2), dot(p, e1)), seg = smoothstep(-0.35, 0.6, sin(psi + tt * 3.0 * (1.0 + fk * 0.3) + fk * 2.0)), bw = 0.1 + 0.035 * fk;
              float b = exp(-sq(dd / bw)) * seg, eb = exp(-sq((dd - bw * 0.85) / (bw * 0.22))) * seg; bands += (b * 0.45 + eb * 0.85) * wt; stk += smoothstep(0.58, 0.88, fbm(vec2(psi * 3.0 - tt * 5.0, dd * 12.0 + fk * 3.0))) * b * wt; } }
          float tb = fbm3(vec3(w * 2.6, tt * 0.6 + v_q.y)), wisp = smoothstep(0.55, 0.78, tb) * 0.35 * ins * (0.4 + 0.6 * (1.0 - z)), front = exp(-sq((rr - 0.985) / 0.022)) + exp(-sq((rr - 0.93) / 0.07)) * 0.28, halo = exp(-max(rr - 1.0, 0.0) * 22.0) * step(1.0, rr) * 0.3;
          float fres = pow(1.0 - z, 2.2) * ins, core = v_q.x * (exp(-rr * rr * 24.0) * 1.2 + exp(-rr * rr * 5.0) * 0.3);
          L = (col * fres * 0.42 + mix(col, vec3(1.0), 0.45) * bands * ins * 1.25 + mix(col, vec3(1.0), 0.55) * stk * ins * 0.7 + mix(col, vec3(1.0), 0.3) * wisp + mix(col, vec3(1.0), 0.62) * front * 0.95 + col * halo + vec3(1.0, 1.0, 0.98) * core) * (1.0 - smoothstep(1.07, 1.15, rr)); }
        else if (v_k < 37.5) { // a funnel of wind (uv.y 1 its foot .. -1 its top; v_q.x its foot's width, v_q.y seed, v_q.z spin): three layers
          // of ribbons wound round it at different speeds, gaps between them, the far side fainter, sharp bright crests, white pressure
          // streaks, its silhouette denser, specks of debris carried round, its top fraying away
          float h = (1.0 - u.y) * 0.5; vec2 fw = wfun(h, v_q.x, t); float x = (u.x - fw.x) / fw.y, ax = abs(x), cx = clamp(x, -0.999, 0.999), th = asin(cx), z = sqrt(1.0 - cx * cx), tt = t * v_q.z;
          float env = smoothstep(0.0, 0.07, h) * (1.0 - smoothstep(0.78, 1.0, h + (fbm(vec2(u.x * 3.0, t * 0.7 + v_q.y)) - 0.5) * 0.3)) * (1.0 - smoothstep(0.9, 1.04, ax)), acc = 0.0, wh = 0.0;
          for (int k = 0; k < 3; k++) { float fk = float(k), n = 2.0 + fk, sp = (2.2 + fk * 1.3) * (1.0 + 0.6 * (1.0 - h)), tw = 1.5 + fk * 0.55;
            for (int s = 0; s < 2; s++) { float phh = s == 0 ? th : 3.14159 - th, wt = s == 0 ? (0.45 + 0.55 * z) : 0.32 * (0.5 + 0.5 * z), p = phh * n + h * tw * 6.2832 - tt * sp + fk * 1.7 + v_q.y, sn = sin(p);
              float band = smoothstep(0.25, 0.85, sn), edge = exp(-sq((sn - 0.93) / 0.055)), st = smoothstep(0.5, 0.85, fbm(vec2(p * 1.3, h * 10.0 - tt * 1.5 + fk * 4.0)));
              acc += (band * 0.32 + edge * 0.6) * wt * (1.0 - fk * 0.18); wh += st * band * wt; } }
          float limb = exp(-sq((1.0 - ax) / 0.12)) * 0.4; vec2 dc = vec2(th * 3.0 + tt * 1.5, h * 16.0 - tt * 1.2), di = floor(dc), df = fract(dc) - 0.5; float sp2 = step(0.86, h1(di + v_q.y)) * exp(-dot(df, df) * 80.0) * z;
          L = (mix(col, vec3(0.55, 0.95, 0.95), 0.35 * h) * acc + vec3(0.92, 1.0, 0.97) * wh * 0.65 + mix(col, vec3(1.0), 0.5) * limb + vec3(1.0, 0.95, 0.8) * sp2 * 0.8) * env; }
        else { // a ribbon of wind's light (uv.x along, uv.y across; as kind 39): a sharp luminous edge line, the light fading inward,
          // bright streaks racing along it
          float e = v_q.x > 0.5 ? (u.y + 1.0) * 0.5 : abs(u.y), af = 1.0 - smoothstep(0.65, 1.0, abs(u.x)), st = fbm(vec2(u.x * 2.0 - t * v_q.z, u.y * 3.0 + v_q.y)), cut = 1.0 - smoothstep(0.93, 1.0, e);
          L = (mix(col, vec3(1.0), 0.35) * pow(e, 2.0) * cut * 0.45 + vec3(0.92, 1.0, 0.97) * exp(-sq((e - 0.9) / 0.05)) * 0.95 + mix(col, vec3(1.0), 0.6) * smoothstep(0.55, 0.85, st) * cut * e * 0.7) * af; } }
/*</W>*/      else if (v_k > 31.5 && v_k < 32.5) { // (v368) a ring of flowing water-light (an annulus at uv radius 0.8 in a tilted ellipse
        // quad), smooth-edged, its streaks and glints racing round it with its spin; v_q.x = side (0 the far half, 1 the near, 2
        // all) + thickness (fraction), v_q.z spin
        float side = floor(v_q.x), th = max(0.02, fract(v_q.x)), d = (r - 0.8) / th, prof = exp(-d * d * 2.2), an = atan(u.y, u.x), sp = an + t * v_q.z;
        float half2 = side > 1.5 ? 1.0 : side > 0.5 ? smoothstep(-0.12, 0.12, u.y) : 1.0 - smoothstep(-0.12, 0.12, u.y);
        float fl = fbm(vec2(sp * 2.0 + v_q.y, d * 0.6 + 3.0)), fl2 = fbm(vec2(sp * 5.0 - v_q.y, d * 1.2)), cs = 0.5 + 0.5 * sin(sp * 6.0 + fl * 4.0);
        vec2 gc = vec2(sp * 6.0 / 3.14159, d * 0.5), gi = floor(gc), gf = fract(gc) - 0.5; float gl = step(0.7, h1(gi + v_q.y)) * exp(-dot(gf, gf) * 60.0) * (0.5 + 0.5 * sin(t * 7.0 + h1(gi) * 30.0));
        L = (mix(col, vec3(0.75, 1.0, 1.0), 0.25 + 0.35 * cs * fl) * prof * (0.55 + 0.6 * fl2) + vec3(1.0) * exp(-d * d * 9.0) * 0.35 * (0.6 + 0.4 * cs) + vec3(1.0) * gl * prof * 1.2) * half2 * (1.0 - smoothstep(0.92, 1.0, r)); }
      else if (v_k > 29.5 && v_k < 30.5) { // (v364) a cloud of bubbles rising (v_q.z its rise speed): each a thin bright ring with
        // a pearly sheen and a specular dot, wobbling up, fading at the cloud's edge
        float ev = (1.0 - smoothstep(0.55, 1.0, r)), Lb = 0.0; vec3 cb = vec3(0.0);
        for (int k = 0; k < 2; k++) { float fk = float(k), sc2 = 5.0 + fk * 3.0; vec2 bc = u * sc2 + vec2(v_q.y * 7.0 + fk * 3.3 + sin(t * 2.0 + u.y * 4.0 + fk) * 0.15, t * v_q.z * (1.0 + fk * 0.5)), bi = floor(bc), bf = fract(bc) - 0.5 - (vec2(h1(bi + 1.7 + fk), h1(bi + 3.9 + fk)) - 0.5) * 0.45;
          float rad = 0.1 + 0.2 * h1(bi + 7.3 + fk), d = length(bf), on = step(0.55, h1(bi + 5.1 + fk)), ring = exp(-sq((d - rad) / (0.05 + rad * 0.2))) * 0.8, dot2 = exp(-dot(bf + vec2(rad * 0.4, rad * 0.45), bf + vec2(rad * 0.4, rad * 0.45)) * 1400.0), fillb = (1.0 - smoothstep(rad * 0.7, rad, d)) * 0.08;
          float hue = h1(bi + 9.7 + fk); cb += on * (mix(col, vec3(1.0, 0.85, 0.98), 0.25 * hue) * (ring * 0.75 + fillb) + vec3(1.0) * dot2 * 0.9); }
        L = cb * ev * v_q.x; }
      else if (v_k > 30.5 && v_k < 31.5) { // (v364) shafts of light falling through water (uv.y along, -1 top .. 1 bottom): soft
        // rays swaying slowly, brightest at the top, fading out below and at the sides
        float y01 = u.y * 0.5 + 0.5, rays = 0.0; for (int k = 0; k < 4; k++) { float fk = float(k); rays += pow(0.5 + 0.5 * sin(u.x * (6.0 + fk * 4.3) + y01 * (0.8 + fk * 0.5) + t * (0.35 + fk * 0.17) + v_q.y * (1.0 + fk)), 6.0) * (0.6 - fk * 0.1); }
        float env = (1.0 - smoothstep(0.55, 1.0, abs(u.x))) * smoothstep(0.0, 0.18, y01) * (1.0 - smoothstep(0.35, 1.0, y01)) * (0.55 + 0.45 * fbm(vec2(u.x * 3.0 + t * 0.2, y01 * 2.0 + v_q.y)));
        L = mix(col, vec3(0.85, 1.0, 1.0), 0.35) * rays * env * v_q.x; }
      else { // the light on a stream of water (uv.x along): caustic glimmer, a glossy highlight with racing glints, a soft inner glow
        float al = u.x * 0.5 + 0.5, ay = abs(u.y), cs = caus(vec2(al * 3.2 - t * 0.2 * v_q.z, u.y * 0.8) * 6.28 + vec2(v_q.y * 3.0 - 250.0), t * 0.6);
        float env = (1.0 - smoothstep(0.2, 1.0, ay)) * smoothstep(0.0, 0.24, al) * (1.0 - smoothstep(0.76, 1.0, al)), sp = smoothstep(0.72, 0.95, n2(vec2(al * 30.0 - t * v_q.z * 2.0, u.y * 6.0 + v_q.y)));
        vec2 gc = vec2(al * 10.0 - t * v_q.z * 0.9, u.y * 2.5 + v_q.y), gi = floor(gc), gf = fract(gc) - 0.5 - (vec2(h1(gi + 1.3), h1(gi + 5.9)) - 0.5) * 0.6; float tw = 0.5 + 0.5 * sin(t * 9.0 + h1(gi) * 40.0), gl = step(0.78, h1(gi + 9.1)) * tw * (exp(-dot(gf, gf) * 260.0) + 0.5 * exp(-gf.x * gf.x * 900.0) * exp(-gf.y * gf.y * 60.0) + 0.5 * exp(-gf.y * gf.y * 900.0) * exp(-gf.x * gf.x * 60.0));
        L = (mix(col, vec3(0.7, 1.0, 1.0), 0.45) * cs * 0.4 + mix(col, vec3(1.0), 0.6) * exp(-sq((u.y + 0.35) / 0.14)) * (0.25 + 0.75 * sp) * 0.5 + col * exp(-u.y * u.y * 3.0) * 0.12 + mix(col, vec3(0.7, 1.0, 1.0), 0.5) * exp(-sq((ay - 0.6) / 0.2)) * 0.22 + vec3(1.0) * gl * 0.9) * env * v_q.x; } }
    else if (v_k > 22.5) { // (v356) a vortex of energy in the quad's colour (as kind 14: log-spiral arms round a bright eye; v_q.z its turn)
      float rr = r, an = atan(u.y, u.x), sw = an + v_q.z * t + 2.4 * log(rr + 0.08), arms = 0.5 + 0.5 * cos(3.0 * sw);
      vec2 sp = vec2(cos(sw), sin(sw)) * (0.5 + rr * 2.6); float f = fbm(sp * 1.5 + vec2(v_q.y, -t * 0.6) + rr * 2.0), g = fbm(sp * 4.2 + vec2(t * 0.9, v_q.y * 1.7));
      float dns = (pow(arms, 1.5) * (0.5 + 0.75 * f) + 0.22 * f) * (1.0 - smoothstep(0.5, 1.0, rr)), temp = v_q.x * (1.12 - rr * 0.95) * (0.5 + 0.65 * f) + 0.3 * exp(-rr * rr * 30.0);
      L = eramp(temp, col) * dns * (0.55 + 0.55 * g) + eramp(min(1.05, v_q.x * 1.05), col) * exp(-rr * rr * 45.0) * 0.6; }
    else if (v_k > 21.5) { // (v354) a tongue of energy in the quad's colour (as a flame tongue: base at uv.y = 1, soft rounded root)
      float h0 = (1.0 - u.y) * 0.5, h = h0 * 1.14 - 0.12, hp = max(h, 0.0), wob = (fbm(vec2(h * 3.0 - t * 2.5, v_q.y)) - 0.5) * 0.5 * hp, x = (u.x - wob) / max(0.05, (1.0 - pow(hp, 1.6)) * (0.5 + 0.5 * sin(min(1.0, hp * 3.0 + 0.25) * 1.57)));
      float f = fbm(vec2(u.x * 2.0, h * 3.0 - t * 3.4) + v_q.y), root = smoothstep(-0.11, 0.1, h - 0.22 * x * x + (f - 0.5) * 0.09), dns = (1.0 - smoothstep(0.55, 1.0, abs(x))) * root * (1.0 - smoothstep(0.75 + 0.2 * f, 1.0, h));
      float temp = v_q.x * (1.1 - hp * 0.9 - abs(x) * 0.35 - 0.3 * (1.0 - smoothstep(-0.04, 0.12, h))) + (f - 0.5) * 0.45; L = eramp(temp, col) * dns * (0.6 + 0.6 * f) * (1.0 - smoothstep(0.8, 1.0, abs(u.x))) * (1.0 - smoothstep(0.86, 1.0, u.y)); }
    else if (v_k > 20.5) { // (v354) a rolling wave of energy on the floor in the quad's colour (as kind 18)
      float rr = r * 1.3, d = rr - 1.0, th = max(v_q.z, 0.03); vec2 dr = u / max(r, 0.001);
      float f = fbm3(vec3(dr * 3.4, rr * 3.2 - t * 2.8) + v_q.y), f2 = fbm3(vec3(dr * 8.0, rr * 7.5 - t * 4.6) + v_q.y * 1.7), sg = fbm3(vec3(dr * 2.3, t * 1.1) + v_q.y * 3.1);
      float lead = exp(-sq(d / (th * 0.22))), reach = th * (0.18 + 1.1 * f * f), body = smoothstep(-th * (1.0 + 0.9 * f), -th * 0.1, d) * (1.0 - smoothstep(0.0, reach, d));
      float brk = smoothstep(0.28, 0.68, sg), dns = body * (0.3 + 0.7 * brk) * (0.45 + 0.8 * f2), temp = v_q.x * (0.5 + 0.55 * lead * (0.6 + 0.4 * brk) + 0.4 * (f2 - 0.5) - 0.25 * clamp(-d / th, 0.0, 1.0));
      L = eramp(temp, col) * dns + eramp(v_q.x * 0.8, col) * lead * brk * 0.32 * (0.6 + 0.6 * f2) + col * exp(-sq(d / (th * 2.6))) * step(d, 0.0) * 0.14 * f; L *= 1.0 - smoothstep(1.18, 1.3, rr); }
    else if (v_k > 19.5) { // (v354) a beam of energy in the quad's colour (as a fire beam: uv.x along, uv.y across; v_q.z its scroll)
      float al = u.x * 0.5 + 0.5, fe = fth(v_k), ee = fte(al, fe), f = fbm(vec2(al * 6.0 - t * v_q.z, u.y * 2.2 + v_q.y)), f2 = fbm(vec2(al * 13.0 - t * v_q.z * 1.6, u.y * 4.0 - 3.0)), ay = abs(u.y) / (0.62 + 0.4 * f) / (1.0 - 0.6 * ee);   /* (v388 E: a far end feathers out) */
      float dns = (1.0 - smoothstep(0.5, 1.0, ay)) * smoothstep(0.0, 0.22, al) * (fe > 0.0 ? ftk(ee) : 1.0 - smoothstep(0.78, 1.0, al)), temp = (v_q.x * (1.2 - ay * 1.05) + (f2 - 0.5) * 0.5) * (1.0 - 0.35 * ee); L = eramp(temp, col) * dns * (0.55 + 0.6 * f) * (1.0 - smoothstep(0.85, 1.0, abs(u.y))); }
    else if (v_k > 18.5) { // (v354) an orb of energy in the quad's colour: a turbulent, swirling ball, hottest in its heart (v_q.z swirl)
      float sw = v_q.z * t; vec2 rw = mat2(cos(sw), -sin(sw), sin(sw), cos(sw)) * u; vec2 w = rw + 0.24 * vec2(fbm(rw * 2.0 + vec2(t * 0.7, -t * 1.6) + v_q.y) - 0.5, fbm(rw * 2.0 + vec2(5.2, -t * 1.9) + v_q.y) - 0.5); float rr = length(w), f = fbm(w * 3.2 + vec2(v_q.y, -t * 2.2)), dns = 1.0 - smoothstep(0.42 + 0.36 * f, 0.98, rr);
      float temp = v_q.x * (1.15 - rr * 0.95) + (f - 0.5) * 0.55; L = eramp(temp, col) * dns * (0.5 + 0.6 * f) + col * exp(-r * r * 3.0) * 0.18 * edge; }
    else if (v_k > 17.5) { // (v349, Hearthburst, Cinder Wave) a rolling wave of fire energy on the floor (quad 1.3 times its radius, squashed
      // to the floor): a ragged band of turbulent flame streaming outward, hottest at its leading edge, broken into flickering
      // surges along its length, a faint warm wake inside; through 3D noise on the direction, so no seam (v_q.x heat, v_q.y seed,
      // v_q.z the band's depth behind the front, in radii)
      float rr = r * 1.3, d = rr - 1.0, th = max(v_q.z, 0.03); vec2 dr = u / max(r, 0.001);
      float f = fbm3(vec3(dr * 3.4, rr * 3.2 - t * 2.8) + v_q.y), f2 = fbm3(vec3(dr * 8.0, rr * 7.5 - t * 4.6) + v_q.y * 1.7), sg = fbm3(vec3(dr * 2.3, t * 1.1) + v_q.y * 3.1);
      float lead = exp(-sq(d / (th * 0.22))), reach = th * (0.18 + 1.1 * f * f), body = smoothstep(-th * (1.0 + 0.9 * f), -th * 0.1, d) * (1.0 - smoothstep(0.0, reach, d));
      float brk = smoothstep(0.28, 0.68, sg), dns = body * (0.3 + 0.7 * brk) * (0.45 + 0.8 * f2);
      float temp = v_q.x * (0.5 + 0.55 * lead * (0.6 + 0.4 * brk) + 0.4 * (f2 - 0.5) - 0.25 * clamp(-d / th, 0.0, 1.0));
      L = ramp(temp) * dns + ramp(v_q.x * 0.8) * lead * brk * 0.32 * (0.6 + 0.6 * f2) + col * exp(-sq(d / (th * 2.6))) * step(d, 0.0) * 0.14 * f;
      L *= 1.0 - smoothstep(1.18, 1.3, rr); }
    else if (v_k > 16.5) { // (v346, lightning) a ball of lightning (quad 1.35 times its radius): a sphere of electric plasma turning, filaments of
      // light writhing over it (3D ridged noise), a white-hot heart, a thin bright rim and a halo; v_c its colour, v_q.x strength, v_q.y seed
      float rr = r * 1.35, ins = 1.0 - smoothstep(0.93, 1.0, rr); vec3 n = vec3(u * 1.35, sqrt(max(0.0, 1.0 - rr * rr))); float an = t * 0.9 + v_q.y, ca = cos(an), sa = sin(an); vec3 p = vec3(n.x * ca + n.z * sa, n.y, -n.x * sa + n.z * ca);
      float rg = 1.0 - abs(fbm3(p * 3.2 + vec3(0.0, t * 1.4, t * 0.6)) * 2.0 - 1.0), rg2 = 1.0 - abs(fbm3(p * 6.5 - vec3(t * 1.1, 0.0, 0.0)) * 2.0 - 1.0), fil = pow(rg, 9.0) + 0.5 * pow(rg2, 12.0);
      L = (col * (0.28 + 0.4 * n.z) + vec3(0.78, 0.92, 1.0) * fil * 1.3 + vec3(1.0) * exp(-rr * rr * 3.2) * 0.85) * ins * v_q.x + vec3(0.85, 0.95, 1.0) * exp(-sq((rr - 0.97) / 0.035)) * 0.6 * v_q.x + col * exp(-max(rr - 1.0, 0.0) * 7.0) * (1.0 - ins) * 0.35 * v_q.x;
      L *= 1.0 - smoothstep(1.25, 1.35, rr); }
    else if (v_k > 13.5) { // (v343, Armageddon) a vortex of fire: turbulent flame wound into log-spiral arms round a hot eye (v_q.x heat,
      // v_q.y seed, v_q.z turns: the way and speed it spins); no seam round it, fading out to its rim
      float rr = r, an = atan(u.y, u.x), sw = an + v_q.z * t + 2.4 * log(rr + 0.08), arms = 0.5 + 0.5 * cos(3.0 * sw);
      vec2 sp = vec2(cos(sw), sin(sw)) * (0.5 + rr * 2.6); float f = fbm(sp * 1.5 + vec2(v_q.y, -t * 0.6) + rr * 2.0), g = fbm(sp * 4.2 + vec2(t * 0.9, v_q.y * 1.7));
      float dns = (pow(arms, 1.5) * (0.5 + 0.75 * f) + 0.22 * f) * (1.0 - smoothstep(0.5, 1.0, rr)), temp = v_q.x * (1.12 - rr * 0.95) * (0.5 + 0.65 * f) + 0.3 * exp(-rr * rr * 30.0);
      L = ramp(temp) * dns * (0.55 + 0.55 * g) + ramp(min(1.05, v_q.x * 1.05)) * exp(-rr * rr * 45.0) * 0.6; }
    else if (v_k > 12.5) { // (v342) the corona of a great sphere of fire (quad 1.7 times its radius): flames licking out all round its limb,
      // rising and flickering through 3D noise (no seam round it), hotter at their roots, longer as it grows unstable (v_q.z)
      float rr = r * 1.7, h = rr - 1.0; vec2 dr = u / max(r, 0.001); float fl = fbm3(vec3(dr * 2.6, rr * 2.1 - t * 1.7) + v_q.y), fl2 = fbm3(vec3(dr * 6.5, rr * 4.8 - t * 3.1) + v_q.y * 2.0);
      float reach = 0.08 + 0.5 * fl * fl * fl * 2.2 + 0.2 * v_q.z, dns = smoothstep(-0.05, 0.015, h) * (1.0 - smoothstep(0.0, reach, h)) * (0.45 + 0.75 * fl2);
      float temp = v_q.x * (1.05 - clamp(h / max(reach, 0.04), 0.0, 1.0) * 0.75) * (0.7 + 0.45 * fl2);
      L = ramp(temp) * dns + ramp(v_q.x * 0.75) * exp(-h * h * 900.0) * 0.55 + col * exp(-h * 5.0) * smoothstep(-0.02, 0.02, h) * 0.12;   /* (the flames; a thin hot rim on the limb; a faint haze) */
      L *= 1.0 - smoothstep(1.45, 1.7, rr); }
    else if (v_k < 0.5) L = col * exp(-r * r * 4.2) * edge * 0.6;                                                              // a glow
    else if (v_k < 1.5) { float d = max((v_q.x - r) / v_q.z, 0.0); L = mix(col, vec3(1.0), 0.6 * exp(-d * 12.0)) * (1.0 - smoothstep(v_q.x - 0.012, v_q.x + 0.01, r)) * (0.4 * exp(-d * 2.4) + 0.7 * exp(-d * 12.0)); }   // a ring
    else if (v_k < 2.5) { float fe = fth(v_k), ee = fte(u.x * 0.5 + 0.5, fe), wy = u.y / (1.0 - 0.6 * ee); L = col * exp(-wy * wy * 5.0) * (fe > 0.0 ? (1.0 - smoothstep(0.6, 1.0, -u.x)) * ftk(ee) : 1.0 - smoothstep(0.6, 1.0, abs(u.x))) * (v_q.z > 0.5 ? mix(v_q.x, v_q.y, u.x * 0.5 + 0.5) : 1.0); }   // (v392 Z: v_q.z 1, its strength runs from v_q.x at its start to v_q.y at its end: a chain fades in smoothly, no cut) a beam (v388 E: its far end feathers out when it ends aline)
    else if (v_k < 3.5) { // a ball of fire
      vec2 w = u + 0.22 * vec2(fbm(u * 2.0 + vec2(t * 0.7, -t * 1.6)) - 0.5, fbm(u * 2.0 + vec2(5.2, -t * 1.9)) - 0.5); float rr = length(w), f = fbm(w * 3.0 + vec2(0.0, -t * 2.2)), dns = 1.0 - smoothstep(0.45 + 0.35 * f, 0.98, rr);
      float temp = v_q.x * (1.15 - rr * 0.95) + (f - 0.5) * 0.55; L = ramp(min(temp, 0.74 + 0.4 * smoothstep(0.9, 1.2, v_q.x))) * dns * (0.5 + 0.55 * f); }   /* (white only in a very hot ball's heart) */
    else if (v_k < 4.5) { // a flame tongue: base at uv.y = 1, tip at -1
      // (v349) the root is soft and rounded, not cut: the flame starts a little above the quad's foot and fades into it through
      // noise, its sides lifting first, so no straight edge shows at its base
      float h0 = (1.0 - u.y) * 0.5, h = h0 * 1.14 - 0.12, hp = max(h, 0.0), wob = (fbm(vec2(h * 3.0 - t * 2.5, v_q.y)) - 0.5) * 0.5 * hp, x = (u.x - wob) / max(0.05, (1.0 - pow(hp, 1.6)) * (0.5 + 0.5 * sin(min(1.0, hp * 3.0 + 0.25) * 1.57)));
      float f = fbm(vec2(u.x * 2.0, h * 3.0 - t * 3.4) + v_q.y), root = smoothstep(-0.11, 0.1, h - 0.22 * x * x + (f - 0.5) * 0.09), dns = (1.0 - smoothstep(0.55, 1.0, abs(x))) * root * (1.0 - smoothstep(0.75 + 0.2 * f, 1.0, h));
      float temp = v_q.x * (1.1 - hp * 0.9 - abs(x) * 0.35 - 0.3 * (1.0 - smoothstep(-0.04, 0.12, h))) + (f - 0.5) * 0.45;   /* (cooler, dimmer at the very root) */ L = ramp(temp) * dns * (0.6 + 0.6 * f); }
    else if (v_k < 5.5) { // burning ground: patchy glow and bright cracks (seen from the camera: squashed by the quad)
      float f = fbm(u * 3.0 + v_q.y), cr = 1.0 - smoothstep(0.0, 0.06, abs(fbm(u * 4.0 + v_q.y * 2.0) - 0.5)), rad = exp(-r * r * 2.6) * edge;
      float temp = v_q.x * (0.55 * rad + 0.35 * f * rad + 0.8 * cr * smoothstep(1.0, 0.2, r)); L = ramp(temp) * (0.5 + 0.5 * f) * rad + ramp(v_q.x * 0.9) * cr * smoothstep(1.0, 0.25, r) * 0.7 * v_q.z; }
    else if (v_k < 6.5) { // a fire beam: uv.x along (-1 mouth .. 1 end), uv.y across
      float al = u.x * 0.5 + 0.5, fe = fth(v_k), ee = fte(al, fe), f = fbm(vec2(al * 6.0 - t * v_q.z, u.y * 2.2 + v_q.y)), f2 = fbm(vec2(al * 13.0 - t * v_q.z * 1.6, u.y * 4.0 - 3.0)), ay = abs(u.y) / (0.62 + 0.4 * f) / (1.0 - 0.6 * ee);   /* (v388 E: a far end feathers out) */
      float dns = (1.0 - smoothstep(0.5, 1.0, ay)) * smoothstep(0.0, 0.05, al) * (fe > 0.0 ? ftk(ee) : 1.0 - smoothstep(0.92, 1.0, al)), temp = (v_q.x * (1.2 - ay * 1.05) + (f2 - 0.5) * 0.5) * (1.0 - 0.35 * ee); L = ramp(temp) * dns * (0.55 + 0.6 * f); }
    else if (v_k < 7.5) { vec2 a = abs(u); L = col * (exp(-a.x * 2.5) * exp(-a.y * 30.0) + exp(-a.y * 2.5) * exp(-a.x * 30.0)) * edge; }   // a sparkle
    else { float n = fbm(vec2(atan(u.y, u.x) * 3.0, r * 6.0 - t * 2.0)); L = col * (exp(-sq((r - 0.82) / 0.07)) + 0.6 * exp(-sq((r - 0.68) / 0.05))) * (0.4 + 0.8 * n) * edge; }   // heat shimmer
    L *= pk;
    L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); } }`;
  function prog(vs, fs, attrs) { const sh = (ty, src) => { const q = gl.createShader(ty); gl.shaderSource(q, src); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw new Error('shader: ' + gl.getShaderInfoLog(q)); return q; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link: ' + gl.getProgramInfoLog(p));
    const U = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const q = gl.getActiveUniform(p, i); U[q.name] = gl.getUniformLocation(p, q.name); } return { p, U }; }
  function build() { if (!cv) { cv = document.createElement('canvas'); cv.width = cv.height = 4; cv.addEventListener('webglcontextlost', e => { e.preventDefault(); ok = false; why = 'context lost'; lostAt = performance.now(); }); cv.addEventListener('webglcontextrestored', () => { ok = null; PR = null; PRW = null; RUN = null; /* v440 SQ */ }); }
    const o = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false }; gl = gl || cv.getContext('webgl2', o) || cv.getContext('webgl', o); if (!gl) { why = 'no WebGL'; return false; }
    try { const di = gl.getExtension('WEBGL_debug_renderer_info'); info = String(di ? gl.getParameter(di.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); } catch (e) { info = '?'; } soft = /swiftshader|llvmpipe|software|softpipe/i.test(info);
    PR = prog(VS, FSM(), ['a_p', 'a_uv', 'a_k', 'a_c', 'a_q']); bq = gl.createBuffer(); VB.length = 0; CURP = null;   /* (v627 GR2: a new context's buffers) */
    try { PRW = prog(VS, FS, ['a_p', 'a_uv', 'a_k', 'a_c', 'a_q']); whyW = ''; } catch (e) { PRW = null; whyW = String(e && e.message || e).slice(0, 300); try { console.warn('Nidhogg GFX (wind): ' + whyW); } catch (e2) {} }
    PRS = null; try { const s = FSS(); if (s) PRS = prog(VS, s, ['a_p', 'a_uv', 'a_k', 'a_c', 'a_q']); } catch (e) { PRS = null; }   /* v430 PF: the simple kinds' program (none: the main one draws them) */
    return true; }
  /* (v375) a lost context (a phone may drop one when many pages or pictures want the GPU) is made again a moment later on a
     fresh canvas, rather than leaving every effect in 2D for the rest of the session; a failed frame only after three in a row */
  let lostAt = 0, fails = 0;
  function usable() { let f = null; try { f = typeof window !== 'undefined' ? window.__NG_GL : null; } catch (e) {} if (f === 0) return false;
    if (ok === false && why === 'context lost' && performance.now() - lostAt > 1500) { cv = null; gl = null; PR = null; PRW = null; ok = null; why = ''; RUN = null; /* v440 SQ */ }
    if (ok === false) return false; if (ok === null) { try { ok = build(); } catch (e) { ok = false; why = String(e && e.message || e); try { console.warn('Nidhogg GFX: ' + why); } catch (e2) {} } } return !!ok && (!soft || f === 1); }
  const LOWQ = () => typeof st !== 'undefined' && st && !!st.lowFx;
  const GQK = () => { try { return typeof GQ !== 'undefined' && window.__SP_OFF !== 1 && typeof arc !== 'undefined' && !!arc.game && arc.mode === 'dungeon' ? Math.max(0.6, GQ.fgK()) : 1; } catch (e) { return 1; } };   /* (v439 SP) */
  /* the batch: light quads and smoke quads, 12 floats a vertex */
  const RGB = new Map(), rgbOf = h => { let v = RGB.get(h); if (!v) { const q = hexRGB(h || '#FF7A2E'); v = [q[0] / 255, q[1] / 255, q[2] / 255]; RGB.set(h, v); } return v; };
  const QV = [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]];
  /* (v430 PF) the shape a round kind paints, laid as that shape and not as its whole square. The shader is given the same uv
     at every pixel it shades (uv is affine in the quad, so any triangles inside it carry it unchanged): the picture is the
     same, but the pixels a glow's, a ring's or a ripple's quad never lights (the corners; a thin ring's whole middle) are no
     longer shaded at all. A disc (r0 0) is a fan of NSEG triangles, an annulus r0..r1 NSEG trapezoids, each with its outer
     corners pushed out so the polygon holds the whole circle; every 6 vertices one kind, as the batch's readers expect.
     A quad small on the screen stays a quad (its vertices would cost more than the pixels saved). window.__PF_OFF = 1:
     every quad whole, as before (tests compare the two) */
  const NSEG = 20, SCS = [], SSN = [], SKO = 1 / Math.cos(Math.PI / NSEG); for (let i = 0; i <= NSEG; i++) { SCS.push(Math.cos(i / NSEG * Math.PI * 2)); SSN.push(Math.sin(i / NSEG * Math.PI * 2)); }
  const pfOff = () => { try { return typeof window !== 'undefined' && window.__PF_OFF === 1; } catch (e) { return false; } };
  function shapeOut(Q, kind, x, y, ux, uy, vx, vy, col, al, q0, q1, q2, r0, r1, t0) {   /* (light kinds only: the 'lit' batch) */
    const cx = Q.X(x, y), cy = Q.Y(x, y), a = Q.a, b = Q.b, c = Q.c0, d = Q.d, Ux = a * ux + c * uy, Uy = b * ux + d * uy, Vx = a * vx + c * vy, Vy = b * vx + d * vy;
    if (pfOff() || Math.abs(Ux * Vy - Uy * Vx) < 900) return false;   /* (under ~60 x 60 px: a quad) */
    const nv = t0 != null ? 6 : r0 > 0 ? NSEG * 6 : NSEG * 3; let A = Q.lit; const n = Q.nl;
    if ((n + nv) * 12 > A.length) { let L = A.length; while (L < (n + nv) * 12) L *= 2; const z = new Float32Array(L); z.set(A); A = z; Q.lit = z; }
    const C = rgbOf(col), al1 = al > 1 ? 1 : al, Q0 = q0 || 0, Q1 = q1 || 0, Q2 = q2 || 0; let o = n * 12;
    const put = (su, sv) => { A[o++] = cx + Ux * su + Vx * sv; A[o++] = cy + Uy * su + Vy * sv; A[o++] = su; A[o++] = sv; A[o++] = kind; A[o++] = C[0]; A[o++] = C[1]; A[o++] = C[2]; A[o++] = al1; A[o++] = Q0; A[o++] = Q1; A[o++] = Q2; };
    if (t0 != null) { put(-t0, -1); put(t0, -1); put(-1, 1); put(-1, 1); put(t0, -1); put(1, 1); }   /* a trapezoid: t0 of the width at uv.y -1, all of it at 1 */
    else { const ro = r1 * SKO; for (let i = 0; i < NSEG; i++) { const c0 = SCS[i], s0 = SSN[i], c1 = SCS[i + 1], s1 = SSN[i + 1];
      if (r0 > 0) { put(c0 * r0, s0 * r0); put(c0 * ro, s0 * ro); put(c1 * r0, s1 * r0); put(c1 * r0, s1 * r0); put(c0 * ro, s0 * ro); put(c1 * ro, s1 * ro); }
      else { put(0, 0); put(c0 * ro, s0 * ro); put(c1 * ro, s1 * ro); } } }
    Q.nl += nv; Q.sv += nv; Q.nq++; return true; }
  /* (v430 PF) the box (layer px, [x0, y0, x1, y1]) round a layer's vertices, 3 px of nothing round them, inside the layer; null
     when none of it is on the layer */
  function boxOf(A, n, B, nb, W, Hh) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let s = 0; s < 2; s++) { const P = s ? B : A, m = s ? nb : n; for (let i = 0, o = 0; i < m; i++, o += 12) { const x = P[o], y = P[o + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    x0 = Math.max(0, Math.floor(x0) - 3); y0 = Math.max(0, Math.floor(y0) - 3); x1 = Math.min(W, Math.ceil(x1) + 3); y1 = Math.min(Hh, Math.ceil(y1) + 3);
    return x1 > x0 && y1 > y0 ? [x0, y0, x1, y1] : null; }
  /* (v459 GP2) the parts of a layer's box R its quads really occupy (layer px rectangles into PARTS, their count returned; 0: lay the
     whole box, as before). A grid of GPC px over R: every cell touched by a triangle's bounds + 3 px (boxOf's own margin) is marked; each
     8-connected group of marked cells gives the box round it; boxes that overlap are joined (none is laid twice). Two parts never meet
     where either side holds light: along any edge between two parts at most one side's cell is marked, and every pixel within 3 px of an
     unmarked cell is empty, so the filtering of each laid part reads the same (empty) pixels as the whole box's did; the cells left out
     hold nothing (nothing is added by 'lighter' nor covered by 'source-over' there). The same picture, laid from the same copy: a light
     layer of scattered sparks, motes or trap glows (the Garden's traps: a box over the whole screen, a sixth of it lit) no longer lays its
     whole box. Used only when the parts leave out at least 15% of the box; at most 8 parts (the closest pair joined first).
     window.__GP2_OFF = 1: the whole box, as v458 */
  const GPC = 16, PARTS = []; let GPM = new Uint8Array(4096), GPL = new Int32Array(4096), GPS = new Int32Array(4096); const GPB = [];
  let GLo = 0, GHi = 0, GYa = 0, GYb = 0;   /* (the span of a triangle's edges inside the band GYa..GYb: no closure a row) */
  function gpEd(ax, ay, bx, by) { if (ay >= GYa && ay <= GYb) { if (ax < GLo) GLo = ax; if (ax > GHi) GHi = ax; } if ((ay - GYa) * (by - GYa) < 0) { const x = ax + (bx - ax) * (GYa - ay) / (by - ay); if (x < GLo) GLo = x; if (x > GHi) GHi = x; } if ((ay - GYb) * (by - GYb) < 0) { const x = ax + (bx - ax) * (GYb - ay) / (by - ay); if (x < GLo) GLo = x; if (x > GHi) GHi = x; } }
  const gp2Off = () => { try { return typeof window !== 'undefined' && window.__GP2_OFF === 1; } catch (e) { return false; } };
  function partsOf(A, n, B, nb, R) { PARTS.length = 0; if (gp2Off()) return 0; const X0 = R[0], Y0 = R[1], cw = Math.ceil((R[2] - X0) / GPC), ch = Math.ceil((R[3] - Y0) / GPC), N = cw * ch; if (N < 4) return 0;
    if (GPM.length < N) { GPM = new Uint8Array(N * 2); GPL = new Int32Array(N * 2); GPS = new Int32Array(N * 2); } GPM.fill(0, 0, N);
    for (let s = 0; s < 2; s++) { const P = s ? B : A, m = s ? nb : n; for (let o = 0; o + 36 <= m * 12; o += 36) { let a0 = P[o], a1 = a0, b0 = P[o + 1], b1 = b0; for (let v = 12; v <= 24; v += 12) { const x = P[o + v], y = P[o + v + 1]; if (x < a0) a0 = x; if (x > a1) a1 = x; if (y < b0) b0 = y; if (y > b1) b1 = y; }
      const i0 = Math.max(0, Math.floor((a0 - 3 - X0) / GPC)), i1 = Math.min(cw - 1, Math.floor((a1 + 3 - X0) / GPC)), j0 = Math.max(0, Math.floor((b0 - 3 - Y0) / GPC)), j1 = Math.min(ch - 1, Math.floor((b1 + 3 - Y0) / GPC));
      if (i1 - i0 < 2 || j1 - j0 < 2) { for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) GPM[j * cw + i] = 1; continue; }
      /* (a long or slanted triangle (a shaft, a beam): row by row, only the cells its own span in that row's band (3 px more above,
         below and to each side) reaches, not its whole bounding box) */
      const x0 = P[o], y0 = P[o + 1], x1 = P[o + 12], y1 = P[o + 13], x2 = P[o + 24], y2 = P[o + 25];
      for (let j = j0; j <= j1; j++) { GYa = Y0 + j * GPC - 3; GYb = Y0 + (j + 1) * GPC + 3; GLo = 1e9; GHi = -1e9;
        gpEd(x0, y0, x1, y1); gpEd(x1, y1, x2, y2); gpEd(x2, y2, x0, y0); if (GHi < GLo) continue;
        const k0 = Math.max(i0, Math.floor((GLo - 3 - X0) / GPC)), k1 = Math.min(i1, Math.floor((GHi + 3 - X0) / GPC)); for (let i = k0; i <= k1; i++) GPM[j * cw + i] = 1; } } }
    GPL.fill(-1, 0, N); GPB.length = 0; let nB = 0;
    for (let k = 0; k < N; k++) { if (!GPM[k] || GPL[k] >= 0) continue; let sp = 0; GPS[sp++] = k; GPL[k] = nB; let bi0 = 1e9, bj0 = 1e9, bi1 = -1, bj1 = -1;
      while (sp) { const q = GPS[--sp], i = q % cw, j = (q / cw) | 0; if (i < bi0) bi0 = i; if (i > bi1) bi1 = i; if (j < bj0) bj0 = j; if (j > bj1) bj1 = j;
        for (let dj = -1; dj <= 1; dj++) { const jj = j + dj; if (jj < 0 || jj >= ch) continue; for (let di = -1; di <= 1; di++) { const ii = i + di; if (ii < 0 || ii >= cw) continue; const r = jj * cw + ii; if (GPM[r] && GPL[r] < 0) { GPL[r] = nB; GPS[sp++] = r; } } } }
      GPB.push(bi0, bj0, bi1, bj1); nB++; if (nB > 64) return 0; }
    const ov = (a, b) => GPB[a] <= GPB[b + 2] && GPB[b] <= GPB[a + 2] && GPB[a + 1] <= GPB[b + 3] && GPB[b + 1] <= GPB[a + 3];
    const join = (a, b) => { GPB[a] = Math.min(GPB[a], GPB[b]); GPB[a + 1] = Math.min(GPB[a + 1], GPB[b + 1]); GPB[a + 2] = Math.max(GPB[a + 2], GPB[b + 2]); GPB[a + 3] = Math.max(GPB[a + 3], GPB[b + 3]); GPB.splice(b, 4); };
    const area = a => (GPB[a + 2] - GPB[a] + 1) * (GPB[a + 3] - GPB[a + 1] + 1);
    for (let again = true; again;) { again = false; for (let a = 0; a < GPB.length && !again; a += 4) for (let b = a + 4; b < GPB.length && !again; b += 4) if (ov(a, b)) { join(a, b); again = true; } }
    while (GPB.length > 32) { let best = -1, ba = 0, bb = 0; for (let a = 0; a < GPB.length; a += 4) for (let b = a + 4; b < GPB.length; b += 4) { const u = (Math.max(GPB[a + 2], GPB[b + 2]) - Math.min(GPB[a], GPB[b]) + 1) * (Math.max(GPB[a + 3], GPB[b + 3]) - Math.min(GPB[a + 1], GPB[b + 1]) + 1) - area(a) - area(b); if (best < 0 || u < best) { best = u; ba = a; bb = b; } }
      join(ba, bb); for (let again = true; again;) { again = false; for (let a = 0; a < GPB.length && !again; a += 4) for (let b = a + 4; b < GPB.length && !again; b += 4) if (ov(a, b)) { join(a, b); again = true; } } }
    let tot = 0; for (let a = 0; a < GPB.length; a += 4) { const x0 = X0 + GPB[a] * GPC, y0 = Y0 + GPB[a + 1] * GPC, x1 = Math.min(R[2], X0 + (GPB[a + 2] + 1) * GPC), y1 = Math.min(R[3], Y0 + (GPB[a + 3] + 1) * GPC); PARTS.push(x0, y0, x1, y1); tot += (x1 - x0) * (y1 - y0); }
    if (!PARTS.length || tot > 0.85 * (R[2] - R[0]) * (R[3] - R[1])) { PARTS.length = 0; return 0; } return PARTS.length / 4; }
  /* (v430 PF) the light layer split by program: its simple kinds (0 glow, 1 ring, 2 beam, 7 sparkle) for PRS, the rest for the
     main shader (6 vertices at a time, each six one kind) */
  const SPL = { s: new Float32Array(12 * 6 * 256), r: new Float32Array(12 * 6 * 256) };
  const PTS = [];   /* (v434 PO) a layer's parts inside Q.clipTo's rectangles, reused */
  function splitLit(A, n) { let ns = 0, nr = 0; if (SPL.s.length < n * 12) SPL.s = new Float32Array(n * 12); if (SPL.r.length < n * 12) SPL.r = new Float32Array(n * 12);
    for (let o = 0; o < n * 12; o += 72) { const k = A[o + 4], simple = k < 2.5 || (k > 6.5 && k < 7.5), D = simple ? SPL.s : SPL.r; let d = (simple ? ns : nr) * 12; for (let i = o; i < o + 72; i++) D[d++] = A[i]; if (simple) ns += 6; else nr += 6; }   /* (copied by hand: a subarray per quad was an object per quad, thousands a frame under Dead Scream) */
    return { ns, nr }; }
  /* (v430 PF) the simple kinds' program: the main shader's own opening (the pet's clear spot, each kind's fade inside its quad)
     and its own lines for these four kinds, cut from FS itself, so the two can never drift apart; null if they cannot be found
     (everything then goes through the main shader, as before) */
  let PRS = null;
  function FSS() { const L = FS.split('\n'), f = re => L.find(l => re.test(l)), i0 = FS.indexOf('void main(){'), i1 = FS.indexOf('  pk *= v_k > 11.5', i0), j = i1 < 0 ? -1 : FS.indexOf('\n', i1);
    const ks = [/^    else if \(v_k < 0\.5\) L = col \* exp\(-r \* r \* 4\.2\)/, /^    else if \(v_k < 1\.5\) \{ float d = max\(\(v_q\.x - r\) \/ v_q\.z/, /^    else if \(v_k < 2\.5\) \{ float fe = fth\(v_k\)/, /^    else if \(v_k < 7\.5\) \{ vec2 a = abs\(u\); L = col \* \(exp/].map(f), fn = ['sq', 'fth', 'fte', 'ftk'].map(n => f(new RegExp('^float ' + n + '\\(')));
    if (i0 < 0 || j < 0 || ks.some(x => !x) || fn.some(x => !x)) return null;
    return HDR + 'uniform float u_t; uniform vec3 u_pet; varying vec2 v_uv, v_px; varying float v_k; varying vec4 v_c; varying vec3 v_q;\n' + fn.join('\n') + '\n' + FS.slice(i0, j) + '\n  vec3 L = vec3(0.0);\n  if (v_k < -1.0) L = vec3(0.0);\n' + ks.join('\n') + '\n  L *= pk;\n  L = min(L * v_c.a, vec3(1.0)); gl_FragColor = vec4(L, max(max(L.r, L.g), L.b)); }'; }
  const Q = { lit: new Float32Array(12 * 6 * 600), nl: 0, smk: new Float32Array(12 * 6 * 200), ns: 0, wlit: new Float32Array(12 * 6 * 200), nwl: 0, wsmk: new Float32Array(12 * 6 * 100), nws: 0, get windOK() { return !!PRW; }, a: 1, b: 0, c0: 0, d: 1, e: 0, f: 0, k: 1, t: 0, W: 0, Hh: 0, pet: [0, 0, 0], gpu: true,
    X(x, y) { return this.a * x + this.c0 * y + this.e; }, Y(x, y) { return this.b * x + this.d * y + this.f; },
    /* one quad: centre (screen px), half-axes (ux, uy), (vx, vy) in screen px */
    quad(kind, x, y, ux, uy, vx, vy, col, al, q0, q1, q2) { if (!(al > 0.004)) return; const solid = kind === 1250 || (kind >= 1255 && kind <= 1258) /* R13 CTG: Cthulhu's orb hearts, stone chips, water, dust, scorch */ || kind === 1285 || kind === 1286 /* Pisces gate: the eclipse eels' marks, the frost wedges */ || kind === 1197 || kind === 1199 || kind === 1200 /* v562 WP */ || kind === 1322 /* v606 AK: the dark star's core */ || kind === 1344 || kind === 1347 /* v613 MI: Michael's storm clouds, crown rings */ || (kind >= 9 && kind <= 12) || kind === 16 || kind === 24 || kind === 25 || kind === 33 || kind === 36 || kind === 39 || kind === 40 || kind === 41 /* v402 */ || (kind >= 45 && kind <= 47) || kind === 49 || kind === 52 /* v404 LT */ || (kind >= 53 && kind <= 58 && kind !== 55) /* v404 DK */ || (kind >= 60 && kind <= 63) /* v409 DK2 */ || kind === 68 || kind === 69 /* v412 LM */ || kind === 71 /* v391 U4 */ || kind === 80 || kind === 82 || (kind >= 84 && kind <= 87) /* v415 EB */ || (kind >= 73 && kind <= 75) || kind === 78 /* v415 EA */ || kind === 89 || kind === 90 /* v415 TI */ || (kind >= 104 && kind <= 106) /* v417 BR */ || kind === 96 || kind === 97 /* v417 GH */ || kind === 112 || kind === 115 /* v417 MH */ || kind === 124 /* v418 AB */ || kind === 137 /* v420 GC */ || kind === 144 || kind === 145 /* v420 CB */ || kind === 216 || kind === 218 /* v430 BW */ || kind === 244 /* v433 DS */ || kind === 360 || kind === 362 || kind === 365 /* v450 MD */ || kind === 368 || kind === 371 || kind === 374 /* v451 GE */ || kind === 386 || kind === 387 /* v455 GE2 */ || kind === 379 /* v451 TM */ || (kind >= 432 && kind <= 435) /* v463 SA: Vaul's tells, stains of light on the bright marble */ || kind === 468 || kind === 478 /* v464 RZ-U: Raziel's astrolabe rings, ice formations */ || (kind >= 530 && kind <= 535) /* v470 AM: Rift 05's brood, laid over the snow */ || kind === 511 || kind === 513 || kind === 518 || kind === 519 /* v470 AE: blowing snow, frost bloom, laid over the snow; v541 IR: an aurora curtain over the white */ || kind === 514 /* v536 AU: the avalanche */ || kind === 576 /* v537 YS: Rift 06's storm clouds */ || kind === 625 || kind === 626 /* v538 LS: Rift 07's kaleidoscope and dream cloud */ || (kind >= 640 && kind <= 647) /* v474 LM: Rift 07's brood, laid over the parchment and marble */ || (kind >= 720 && kind <= 726) /* v476 HM: Rift 08's brood, laid over the regolith and marble */ || (kind >= 770 && kind <= 776) /* v478 BM: Rift 09's brood, laid over the calcite and basalt */ || (kind >= 1035 && kind <= 1044) /* v484 XM: Rift 12's brood, laid over the polished black, the ivory ring and the plum court */ || (kind >= 1110 && kind <= 1112) /* v488 WV: the Storm Belfry's cliffs, depth wash and devices, laid over the abyss and the slate */|| (kind >= 870 && kind <= 879) /* v481 CM: Rift 10's brood, laid over the glass sand, the shallows and the deep */ || (kind >= 920 && kind <= 929) /* v482 KM: Rift 11's brood, laid over the pale bone, the maroon plates and the dark */ || (kind >= 1045 && kind <= 1054) /* v484 XI: the Passage rule's marks and Irix's, laid over the polished black courts */ || (kind >= 730 && kind <= 749) /* v476 HB: the Moon's bosses' marks, laid over the regolith */ || (kind >= 780 && kind <= 799) /* v478 BB: the Basilica's bosses' marks, laid over calcite and basalt */ || (kind >= 880 && kind <= 889) /* v481 CB: the Sea of Fallen Colours' bosses' marks, laid over grey sand, glass and the dark lake */ || (kind >= 1055 && kind <= 1064) /* v484 XU: Ulthess's apertures and tells, the feed's rings and channel, laid over the black disc and its ivory rim */ || (kind >= 930 && kind <= 939) /* v482 KB: Rift 11's bosses' floor marks, laid over the bone floor, the plates and the dark bowl */ || (kind >= 1065 && kind <= 1079) /* v484 XO: Orryg's rib shadows, columns, sectors and the wound's mark, laid over the plum platform */ || (kind >= 751 && kind <= 753) /* v478 BE: the Basilica's gaze cones, previews, gaze lines, laid over calcite and basalt */ || kind === 853 || kind === 855 /* v481 CE: the Sea of Fallen Colours' line and circle tells, laid over the pale glass sand */ || (kind >= 902 && kind <= 905) /* v482 KE: the Choir's beat previews, bands, arcs and fills, laid over pale bone and dark stone */ || kind === 690 || kind === 692 || kind === 696 || kind === 698 || kind === 699 /* v475 GA: Gabriel's crystal hearts, flowers, meadow, trees, arches */ || kind === 1124 || kind === 1131 /* v495 JA: Jormungandr's drowned floor, a vortex's body */ || kind === 1170 || kind === 1172 || kind === 1175 || kind === 1176 || kind === 1177 || kind === 1180 || kind === 1185 || kind === 1187 || kind === 1188 /* v554 LA: Leviathan's ice crystals, frost, mist, snow, dome, veil, flakes, shade */, wd =kind >= 33 && kind <= 40;
      const ka = wd ? (solid ? 'wsmk' : 'wlit') : (solid ? 'smk' : 'lit'), kn = wd ? (solid ? 'nws' : 'nwl') : (solid ? 'ns' : 'nl'); let A = this[ka]; const n = this[kn];
      if ((n + 6) * 12 > A.length) { const q = new Float32Array(A.length * 2); q.set(A); A = q; this[ka] = q; }
      const cx = this.X(x, y), cy = this.Y(x, y), a = this.a, b = this.b, c = this.c0, d = this.d, Ux = a * ux + c * uy, Uy = b * ux + d * uy, Vx = a * vx + c * vy, Vy = b * vx + d * vy, C = rgbOf(col); let o = n * 12;
      for (let j = 0; j < 6; j++) { const su = QV[j][0], sv = QV[j][1]; A[o++] = cx + Ux * su + Vx * sv; A[o++] = cy + Uy * su + Vy * sv; A[o++] = su; A[o++] = sv; A[o++] = kind; A[o++] = C[0]; A[o++] = C[1]; A[o++] = C[2]; A[o++] = al > 1 ? 1 : al; A[o++] = q0 || 0; A[o++] = q1 || 0; A[o++] = q2 || 0; }
      this[kn] += 6; },
    rq(kind, x, y, w, h, rot, col, al, q0, q1, q2) { const c = Math.cos(rot || 0), s = Math.sin(rot || 0); this.quad(kind, x, y, c * w, s * w, -s * h, c * h, col, al, q0, q1, q2); },
    /* (v430 PF) a light quad laid as the disc (r0 0) or annulus r0..r1 its kind paints in (uv radius), or (trap) the trapezoid
       t0 wide at uv.y -1 and whole at 1: the same picture, fewer pixels shaded (see shapeOut) */
    shape(kind, x, y, ux, uy, vx, vy, col, al, q0, q1, q2, r0, r1) { if (!(al > 0.004)) return; if (!shapeOut(this, kind, x, y, ux, uy, vx, vy, col, al, q0, q1, q2, r0 > 0.05 ? r0 : 0, r1)) this.quad(kind, x, y, ux, uy, vx, vy, col, al, q0, q1, q2); },
    trap(kind, x, y, ux, uy, vx, vy, col, al, q0, q1, q2, t0) { if (!(al > 0.004)) return; if (!shapeOut(this, kind, x, y, ux, uy, vx, vy, col, al, q0, q1, q2, 0, 1, t0)) this.quad(kind, x, y, ux, uy, vx, vy, col, al, q0, q1, q2); },
    /* (v412 SA) a satin ribbon as ONE continuous triangle strip (no links: no seams, steps or beads): n stations along it, each its centre
       (X, Y) and unit direction across (NX, NY) in the 2D path's coordinates, half width HW (px), twist TH (radians: its normal cos TH toward
       the camera + sin TH toward +across; cos > 0 shows its upper face) and alpha AL. kind 64 its body (laid over, satin shaded per pixel),
       65 a narrow light along its edges (added). o: pal (0 Eternal Light, 1 rose, 2 pearl, 3 Heartache), edge (its pale edges 0..1), trim
       (pal 0 a pearl centre stripe, else rose-gold lines), unit (px per unit of arc length, for its soft folds), gw (65: the light's reach,
       px), a (an alpha multiplier). FL (optional) a flash per station; D (optional) a depth per station: its stretches are then laid far to near (a helix crossing in
       front of itself). Each vertex carries its arc length, its px across, the twist, the half width and the ribbon's direction, all
       continuous along the strip, so the shading is one smooth function of the ribbon; its sides reach 1.2 px past the edge for the AA */
    satin(kind, n, X, Y, NX, NY, HW, TH, AL, o, FL, D) { if (n < 2) return; o = o || {}; const lit = kind === 65, ka = lit ? 'lit' : 'smk', kn = lit ? 'nl' : 'ns', k = this.k || 1, gw = Math.max(1, (o.gw || 4) * k), m = 1.2, un = 1 / ((o.unit || 40) * k), pal = (o.pal || 0) + Math.min(0.9, Math.max(0, o.trim || 0)), eg = lit ? gw : (o.edge == null ? 1 : o.edge);
      const W2 = v => v - Math.round(v / 6.283185307) * 6.283185307; let S = this._sv; if (!S || S.length < n * 8) S = this._sv = new Float32Array(n * 16);
      const a = this.a, b = this.b, c = this.c0, d = this.d; let ar = 0, pa = 0, pt = 0;
      for (let i = 0; i < n; i++) { const p = i * 8, x = this.X(X[i], Y[i]), y = this.Y(X[i], Y[i]); let nx = a * NX[i] + c * NY[i], ny = b * NX[i] + d * NY[i]; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
        if (i) ar += Math.hypot(x - S[p - 8], y - S[p - 7]) * un;
        let al = Math.atan2(-nx, ny), th = TH[i]; if (i) { al = pa + W2(al - pa); th = pt + W2(th - pt); } pa = al; pt = th;
        S[p] = x; S[p + 1] = y; S[p + 2] = nx; S[p + 3] = ny; S[p + 4] = Math.max(0, HW[i]) * k; S[p + 5] = ar; S[p + 6] = al; S[p + 7] = th; }
      let A = this[ka]; const nv = this[kn], need = (nv + (n - 1) * 6) * 12; if (need > A.length) { let L = A.length; while (L < need) L *= 2; const q = new Float32Array(L); q.set(A); A = q; this[ka] = q; }
      let order = null; if (D) { order = []; for (let i = 0; i < n - 1; i++) order.push(i); order.sort((p, q) => (D[p] + D[p + 1]) - (D[q] + D[q + 1])); }
      let o2 = nv * 12; const ak = o.a == null ? 1 : o.a;
      const put = (i, sd) => { const p = i * 8, h = S[p + 4] + m; A[o2++] = S[p] + S[p + 2] * h * sd; A[o2++] = S[p + 1] + S[p + 3] * h * sd; A[o2++] = S[p + 5]; A[o2++] = h * sd; A[o2++] = kind; A[o2++] = FL ? FL[i] : 0; A[o2++] = eg; A[o2++] = pal; A[o2++] = Math.min(1, AL[i] * ak); A[o2++] = S[p + 7]; A[o2++] = S[p + 4]; A[o2++] = S[p + 6]; };
      for (let j = 0; j < n - 1; j++) { const i = order ? order[j] : j; if (AL[i] < 0.004 && AL[i + 1] < 0.004) continue; put(i, 1); put(i, -1); put(i + 1, 1); put(i + 1, 1); put(i, -1); put(i + 1, -1); }
      this[kn] = o2 / 12; },
    /* (v469 VT) a ribbon of light as ONE continuous triangle strip (no chain of links: no beads where links overlap, no seams): n stations,
       (X, Y) its centre in the 2D path's coordinates, HW its half width there (px: its picture fades out inside it; narrowed where the
       path bends tighter than it, so its inside never folds over), AL its alpha; kind 446 laid over (solid), 447 added; col its colour,
       q0 passed on; unit px per unit of its length. A vertex: uv (its length so far in units, -1 / 1 across), v_q (q0, the share of the
       way along 0..1, the half width px) */
    lstrip(kind, n, X, Y, HW, AL, col, q0, unit) { if (n < 2) return; const solid = kind === 446, ka = solid ? 'smk' : 'lit', kn = solid ? 'ns' : 'nl', k = this.k || 1, un = 1 / ((unit || 40) * k), C = rgbOf(col);
      let S = this._lv; if (!S || S.length < n * 6) S = this._lv = new Float32Array(n * 12);
      for (let i = 0; i < n; i++) { S[i * 6] = this.X(X[i], Y[i]); S[i * 6 + 1] = this.Y(X[i], Y[i]); }
      let ar = 0; for (let i = 0; i < n; i++) { const p = i * 6, i0 = Math.max(0, i - 1) * 6, i1 = Math.min(n - 1, i + 1) * 6, tx = S[i1] - S[i0], ty = S[i1 + 1] - S[i0 + 1], tl = Math.hypot(tx, ty) || 1; if (i) ar += Math.hypot(S[p] - S[p - 6], S[p + 1] - S[p - 5]) * un;
        let h = Math.max(0, HW[i]) * k; if (i > 0 && i < n - 1) { const ax = S[p] - S[i0], ay = S[p + 1] - S[i0 + 1], bx = S[i1] - S[p], by = S[i1 + 1] - S[p + 1], la = Math.hypot(ax, ay), lb = Math.hypot(bx, by), tn = Math.abs(Math.atan2(ax * by - ay * bx, ax * bx + ay * by)); if (tn > 1e-3) h = Math.min(h, 0.95 * (la + lb) / 2 / tn); }
        S[p + 2] = -ty / tl; S[p + 3] = tx / tl; S[p + 4] = ar; S[p + 5] = h; }
      let A = this[ka]; const nv = this[kn], need = (nv + (n - 1) * 6) * 12; if (need > A.length) { let L = A.length; while (L < need) L *= 2; const q = new Float32Array(L); q.set(A); A = q; this[ka] = q; }
      let o = nv * 12; const put = (i, sd) => { const p = i * 6, h = S[p + 5]; A[o++] = S[p] + S[p + 2] * h * sd; A[o++] = S[p + 1] + S[p + 3] * h * sd; A[o++] = S[p + 4]; A[o++] = sd; A[o++] = kind; A[o++] = C[0]; A[o++] = C[1]; A[o++] = C[2]; A[o++] = Math.min(1, Math.max(0, AL[i])); A[o++] = q0 || 0; A[o++] = i / (n - 1); A[o++] = h; };
      for (let j = 0; j < n - 1; j++) { if (AL[j] < 0.004 && AL[j + 1] < 0.004) continue; put(j, 1); put(j, -1); put(j + 1, 1); put(j + 1, 1); put(j, -1); put(j + 1, -1); }
      this[kn] = o / 12; },   /* (v469 VT) */
    /* (v412 SA) a soft contact shadow on the floor (solid, kind 66): an ellipse of half axes rx, ry, darkest at its middle */
    sshadow(x, y, rx, ry, a, col) { if (!(a > 0.004) || !(rx > 0.5)) return; let A = this.smk; const n = this.ns; if ((n + 6) * 12 > A.length) { const q = new Float32Array(A.length * 2); q.set(A); A = q; this.smk = q; }
      const C = rgbOf(col || '#1C0714'), cx = this.X(x, y), cy = this.Y(x, y), ux = this.a * rx, uy = this.b * rx, vx = this.c0 * ry, vy = this.d * ry; let o = n * 12;
      for (let j = 0; j < 6; j++) { const su = QV[j][0], sv = QV[j][1]; A[o++] = cx + ux * su + vx * sv; A[o++] = cy + uy * su + vy * sv; A[o++] = su; A[o++] = sv; A[o++] = 66; A[o++] = C[0]; A[o++] = C[1]; A[o++] = C[2]; A[o++] = Math.min(1, a); A[o++] = 0; A[o++] = 0; A[o++] = 0; } this.ns += 6; },
    glow(x, y, r, col, a, sy) { if (r > 0.5) this.shape(0, x, y, r, 0, 0, r * (sy || 1), col, a, 0, 0, 0, 0, 1); },   /* (v430 PF: its disc; nothing past uv 1) */
    /* (v430 PF) a ring as its band: nothing past uv 0.97; inward it falls as 0.4 e^-2.4d + 0.7 e^-12d (d in widths), under a
       fifth of a level past 2.6 widths, so the middle beyond that is not shaded */
    ring(x, y, r, col, a, w, sy) { if (r > 0.5) { const th = Math.max(0.02, (w || r * 0.1) / r * 0.6); this.shape(1, x, y, r * 1.04, 0, 0, r * 1.04 * (sy || 1), col, a, 0.96, 0, th, 0.96 - 2.6 * th, 0.975); } },
    beam(x0, y0, x1, y1, w, col, a) { const dx = (x1 - x0) / 2, dy = (y1 - y0) / 2, L = Math.hypot(dx, dy); if (L < 0.5) return; this.quad(2, x0 + dx, y0 + dy, dx, dy, -dy / L * w, dx / L * w, col, a); },
    /* (v392 Z) a beam whose strength runs smoothly from a0 at (x0, y0) to a1 at (x1, y1) (times a): links of a chain given the
       same ramp at their shared ends fade in or out along it with no step, so a wide column's foot can feather out */
    rbeam(x0, y0, x1, y1, w, col, a, a0, a1) { const dx = (x1 - x0) / 2, dy = (y1 - y0) / 2, L = Math.hypot(dx, dy); if (L < 0.5 || !(a * Math.max(a0, a1) > 0.004)) return; this.quad(2, x0 + dx, y0 + dy, dx, dy, -dy / L * w, dx / L * w, col, a, a0, a1, 1); },
    fire(x, y, r, heat, a, seed, sy) { if (r > 0.5) { this.quad(10, x, y, r, 0, 0, r * (sy || 1), '#FFFFFF', a * 0.6, heat, seed || 0); this.quad(3, x, y, r, 0, 0, r * (sy || 1), '#FFFFFF', a * 0.8, heat, seed || 0); } },   /* (its body laid over, its light added) */
    billow(x, y, r, heat, a, seed, sy) { if (r > 0.5) { this.quad(10, x, y, r, 0, 0, r * (sy || 1), '#FFFFFF', a, heat, seed || 0); this.quad(3, x, y, r * 0.9, 0, 0, r * 0.9 * (sy || 1), '#FFFFFF', a * 0.3, heat * 0.9, seed || 0); } },   /* (a rolling volume of flame: mostly body, a little light; stacked by the dozen it stays orange) */
    tongue(x, y, w, h, rot, heat, a, seed) { if (h > 0.5) { const c = Math.cos(rot || 0), s = Math.sin(rot || 0); this.quad(4, x + s * h, y - c * h, c * w, s * w, -s * h, c * h, '#FFFFFF', a, heat, seed || 0); } },   /* (base at (x, y), rot 0 up) */
    ground(x, y, r, heat, a, seed, sy, cracks) { if (r > 0.5) this.quad(5, x, y, r, 0, 0, r * (sy || 0.55), '#FFFFFF', a, heat, seed || 0, cracks == null ? 1 : cracks); },
    firebeam(x0, y0, x1, y1, w, heat, a, seed, scroll) { const dx = (x1 - x0) / 2, dy = (y1 - y0) / 2, L = Math.hypot(dx, dy); if (L < 0.5) return; this.quad(6, x0 + dx, y0 + dy, dx, dy, -dy / L * w, dx / L * w, '#FFFFFF', a, heat, seed || 0, scroll || 3); },
    firebody(x0, y0, x1, y1, w, heat, a, seed, scroll) { const dx = (x1 - x0) / 2, dy = (y1 - y0) / 2, L = Math.hypot(dx, dy); if (L < 0.5) return; this.quad(11, x0 + dx, y0 + dy, dx, dy, -dy / L * w, dx / L * w, '#FFFFFF', a, heat, seed || 0, scroll || 3); },   /* (a fire beam's body: laid over, so it reads on any floor) */
    star(x, y, s, a, col) { this.quad(7, x, y, s, 0, 0, s, col || '#FFF6D8', a); },
    wave(x, y, r, heat, a, seed, sy, th) { if (r > 1 && a > 0.01) { const h = th == null ? 0.18 : th; this.shape(18, x, y, r * 1.3, 0, 0, r * 1.3 * (sy || 1), '#FF5A1E', a, heat, seed || 0, h, (1 - 6 * Math.max(0.03, h)) / 1.3, 1); } },   /* (v349) a rolling wave of fire energy, radius r at its front (v430 PF: as its band: nothing past its front's 1.3, under a fifth of a level 6 depths inside it) */
    /* (v354) energy in any colour, as the fire kinds: an orb, a beam, a floor wave, a tongue (heat 0..1.1, col its hue) */
    eorb(x, y, r, col, heat, a, seed, swirl) { if (r > 0.5) this.quad(19, x, y, r, 0, 0, r, col, a, heat, seed || 0, swirl || 0); },
    ebeam(x0, y0, x1, y1, w, col, heat, a, seed, scroll) { const dx = (x1 - x0) / 2, dy = (y1 - y0) / 2, L = Math.hypot(dx, dy); if (L < 0.5) return; this.quad(20, x0 + dx, y0 + dy, dx, dy, -dy / L * w, dx / L * w, col, a, heat, seed || 0, scroll || 3); },
    ewave(x, y, r, col, heat, a, seed, sy, th) { if (r > 1 && a > 0.01) { const h = th == null ? 0.18 : th; this.shape(21, x, y, r * 1.3, 0, 0, r * 1.3 * (sy || 1), col, a, heat, seed || 0, h, (1 - 6 * Math.max(0.03, h)) / 1.3, 1); } },   /* (v430 PF: as wave) */
    evortex(x, y, r, col, heat, a, seed, spin, sy) { if (r > 0.5) this.quad(23, x, y, r, 0, 0, r * (sy || 1), col, a, heat, seed || 0, spin || 1); },
    etongue(x, y, w, h, rot, col, heat, a, seed) { if (h > 0.5) { const c = Math.cos(rot || 0), s = Math.sin(rot || 0); this.quad(22, x + s * h, y - c * h, c * w, s * w, -s * h, c * h, col, a, heat, seed || 0); } },
    /* (v361) water: a sphere of water (body laid over, caustics, glints and rim light added), a stream (body + its light), caustic
       light on the floor, foam and spray, a spreading ripple */
    wsphere(x, y, r, col, a, seed, turn, dens, lite) { if (r > 0.5) { this.quad(24, x, y, r, 0, 0, r, col, a, dens == null ? 0.8 : dens, seed || 0, turn == null ? 1 : turn); this.quad(26, x, y, r, 0, 0, r, col, a, lite == null ? 0.9 : lite, seed || 0, 1); } },
    wstream(x0, y0, x1, y1, w, col, a, seed, flow, dens, lite) { const dx = (x1 - x0) / 2, dy = (y1 - y0) / 2, L = Math.hypot(dx, dy); if (L < 0.5) return; const vx = -dy / L * w, vy = dx / L * w; this.quad(25, x0 + dx, y0 + dy, dx, dy, vx, vy, col, a, dens == null ? 0.85 : dens, seed || 0, flow == null ? 3 : flow); this.quad(29, x0 + dx, y0 + dy, dx, dy, vx, vy, col, a, lite == null ? 0.7 : lite, seed || 0, flow == null ? 3 : flow); },
    caustic(x, y, r, col, a, seed, sy) { if (r > 0.5) this.shape(26, x, y, r, 0, 0, r * (sy || 1), col, a, 1, seed || 0, 0, 0, 1); },   /* (v430 PF: its disc) */
    spray(x, y, r, col, a, seed, spread, sy) { if (r > 0.5) this.quad(27, x, y, r, 0, 0, r * (sy || 1), col || '#CFF6FF', a, 1, seed || 0, spread || 0); },
    wring(x, y, rx, ry, rot, col, a, side, th, seed, spin) { if (rx > 1 && a > 0.01) { const c = Math.cos(rot || 0), sn = Math.sin(rot || 0), k = 1 / 0.8; this.quad(32, x, y, c * rx * k, sn * rx * k, -sn * ry * k, c * ry * k, col, a, (side == null ? 2 : side) + Math.min(0.49, Math.max(0.02, th || 0.06)), seed || 0, spin || 1); } },
    /* (v370) wind: a blade of wind (an arc of radius |U| along U and V, its head toward U: mode 0 a trail, 1 a crescent, 2 a ring; th
       its thickness, a fraction of the radius; body laid over, light added), a sphere of turbulent air, shade under wind (a disc, or
       a funnel's body), a funnel of wind (foot at (x, y), top half-width rw, height h), a ribbon of wind (edge 0 both, 1 one) */
    wblade(x, y, ux, uy, vx, vy, col, lite, a, span, mode, th, seed, dens) { const k = 1.25, q = Math.min(6.28, Math.max(0.05, span)) + 10 * (mode || 0); if (dens !== 0) this.quad(33, x, y, ux * k, uy * k, vx * k, vy * k, col, a * (dens == null ? 1 : dens), q, seed || 0, th || 0.3); this.quad(34, x, y, ux * k, uy * k, vx * k, vy * k, lite || col, a, q, seed || 0, th || 0.3); },
    gust(x, y, r, col, a, core, seed, spin) { if (r > 0.5) this.quad(35, x, y, r * 1.15, 0, 0, r * 1.15, col, a, core || 0, seed || 0, spin == null ? 1 : spin); },
    wshade(x, y, rx, ry, col, a, seed, dens) { if (rx > 0.5) this.quad(36, x, y, rx, 0, 0, ry || rx, col, a, 0, seed || 0, dens == null ? 0.5 : dens); },
    funnel(x, y, rw, h, col, a, base, seed, spin, dens) { if (rw > 0.5 && h > 0.5) { const b = base == null ? 0.2 : base; if (dens !== 0) this.quad(36, x, y - h / 2, rw * 1.08, 0, 0, h / 2, col, a, 1 + b, seed || 0, dens == null ? 0.45 : dens); this.quad(37, x, y - h / 2, rw * 1.08, 0, 0, h / 2, col, a, b, seed || 0, spin == null ? 1 : spin); } },
    wrib(x0, y0, x1, y1, w, col, lite, a, edge, seed, flow, dens) { const dx = (x1 - x0) / 2, dy = (y1 - y0) / 2, L = Math.hypot(dx, dy); if (L < 0.5) return; const vx = -dy / L * w, vy = dx / L * w; if (dens !== 0) this.quad(39, x0 + dx, y0 + dy, dx, dy, vx, vy, col, a * (dens == null ? 1 : dens), edge || 0, seed || 0, flow == null ? 3 : flow); this.quad(38, x0 + dx, y0 + dy, dx, dy, vx, vy, lite || col, a, edge || 0, seed || 0, flow == null ? 3 : flow); },
    bubbles(x, y, rx, ry, col, a, seed, rise) { if (rx > 0.5) this.quad(30, x, y, rx, 0, 0, ry || rx, col || '#9FE8FF', a, 1, seed || 0, rise == null ? 1 : rise); },
    shafts(x0, y0, x1, y1, w, col, a, seed) { const dx = (x1 - x0) / 2, dy = (y1 - y0) / 2, L = Math.hypot(dx, dy); if (L < 0.5) return; this.quad(31, x0 + dx, y0 + dy, -dy / L * w, dx / L * w, dx, dy, col || '#8FE3F0', a, 1, seed || 0, 0); },   /* (uv.y runs from (x0, y0) to (x1, y1)) */
    /* (v430 PF) a ripple as its band: nothing past 1.28 of its radius; its crest, wavelets and inner wash fade under a fifth of
       a level more than 9.2 thicknesses + 0.03 inside it */
    ripple(x, y, r, col, a, seed, sy, th) { if (r > 1 && a > 0.01) { const h = th == null ? 0.12 : th; this.shape(28, x, y, r * 1.3, 0, 0, r * 1.3 * (sy || 1), col, a, 1, seed || 0, h, (0.97 - 9.2 * Math.max(0.03, h)) / 1.3, 0.985); } },
    /* (v434 PO) only these parts of the screen will be seen: rectangles [x0, y0, x1, y1, ...] in the canvas's own coordinates
       (as the quads'; whole layer pixels round them), disjoint. Each layer of this pass is then shaded and laid over only inside
       them (the rest of its box is not drawn at all), all of them laid from one copy of the layer. For a picture that the caller
       knows will be covered outside them (the dunes' far view, seen only through the gaps in the land). Every edge is rounded
       to the nearest layer pixel, so rectangles that touch still touch and never overlap (nothing is laid twice). Cleared by begin */
    clipTo(R, n) { this.rl = null; if (!R || !(n > 0) || Math.abs(this.b) > 1e-6 || Math.abs(this.c0) > 1e-6) return; const L = this.rlB || (this.rlB = []); L.length = 0;
      for (let i = 0; i < n * 4; i += 4) { const x0 = Math.round(Math.min(this.X(R[i], 0), this.X(R[i + 2], 0))), x1 = Math.round(Math.max(this.X(R[i], 0), this.X(R[i + 2], 0))), y0 = Math.round(Math.min(this.Y(0, R[i + 1]), this.Y(0, R[i + 3]))), y1 = Math.round(Math.max(this.Y(0, R[i + 1]), this.Y(0, R[i + 3])));
        if (x1 > x0 && y1 > y0) L.push(x0, y0, x1, y1); } this.rl = L; },
    shimmer(x, y, r, a, sy, col) { if (r > 0.5) this.quad(8, x, y, r, 0, 0, r * (sy || 1), col || '#FFA640', a); },
    smoke(x, y, r, a, seed, col, lit) { if (r > 0.5) this.quad(9, x, y, r, 0, 0, r, col || '#3A2E2A', a, lit || 0, seed || 0); },
    /* a comet trail of fire through screen points (head first), each stretch a fire-beam quad, tapering */
    trail(P, n, w, heat, a, seed) { for (let i = 0; i < n - 1; i++) { const k = i / (n - 1), x0 = P[i][0], y0 = P[i][1], x1 = P[i + 1][0], y1 = P[i + 1][1], dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, ex = dx / L * w * 0.4, ey = dy / L * w * 0.4;
      this.firebeam(x0 - ex, y0 - ey, x1 + ex, y1 + ey, w * (1 - 0.75 * k), heat * (1 - 0.6 * k), a * (1 - k * k), (seed || 0) + i * 0.37, 4); } } };
  /* begin a pass on the game canvas c (its transform is the camera); pet: [screen x, y, radius] to keep clear, or null */
  /* (v439 SP) stacked wind: Wind's moves lay each group of their air as a pass of its own (20k3l layer()), so five wind moves at once
     laid 16-20 GL layers a frame, each a copy of the WebGL canvas onto the game's (the measured top cost of a frame under stacked wind,
     26 copies in a Garden fight). A wind pass that ends (lazyFlush, tag 'wind') is now kept open; if the next pass begun on the game's
     canvas is wind again, in the same frame of reference, with nothing drawn on the canvas in between, it carries on in the same batch
     (one copy for both); anything else - another painter's pass, any 2D drawing on that canvas (its drawing calls are watched for
     this: hook), the frame's end (settle) - lays it first, so the order of everything else is as before. Within a merged run the
     wind's bodies all go under the lights of the run. window.__SP_OFF = 1: every pass laid at once, as v438 */
  let PEND = null; const HOOKED = new WeakSet();
  const spOn = () => !(typeof window !== 'undefined' && window.__SP_OFF === 1);
  let LZ = false;
  function settleP() { const P = PEND; if (!P) return; PEND = null; LZ = true; try { flush(P.c); } finally { LZ = false; } }   /* (v440 SQ: the kept wind batch drawn; with the merge on, into the run below) */
  function settle() { settleP(); if (RUN) layRun(); }   /* (v440 SQ: and the run of merged passes laid) */
  /* (v440 SQ) consecutive passes laid from one GPU copy, exactly. Each pass lays its solid layer (bodies, smoke: 'source-over') and
     then its light layer ('lighter'), every one a copy of the WebGL canvas onto the game's: Sunflare's frame laid 11-13, the other
     ultimates' 8-14, and on a phone each such copy makes the 2D canvas wait for the GPU. Merging the layers' pictures is not exact
     (lights laid one after another add; drawn together they screen, and a light under a later solid's soft rim is clipped by the
     canvas at 255 before that solid dims it), so the layers stay what they were and are laid as before, in the same order and with
     the same operation, pixel for pixel; what changes is that the passes of a run (consecutive passes on the game canvas with
     nothing else drawn on it in between) are drawn side by side into one larger WebGL picture (an atlas: the layer canvas at its
     width + 8 and twice its height + 8, each layer's box in a slot of its own with the same 2 cleared px round it), and that picture
     is copied once: every layer is then laid from it (a drawImage of its slot, as of its box before). The run is laid when anything
     else draws on the canvas (its drawing calls are watched: hook), when a layer does not fit in the atlas, another canvas needs
     the painter, or the frame ends. A pass under a clip, a filter or a shadow, or cut to rectangles (Q.clipTo), is laid as before.
     Only on the arcade's game canvas, from the frame after its drawing calls are first watched (frameEnd). The layer canvas is
     the atlas's size whenever this is on (no reallocation between passes); every other pass draws in its top-left corner.
     window.__SQ_OFF = 1 (or __SP_OFF): every pass laid at once on a canvas of its own size, as v439 */
  const sqOn = () => { try { return typeof window === 'undefined' || (window.__SQ_OFF !== 1 && window.__SP_OFF !== 1); } catch (e) { return false; } };
  let RUN = null, ARM = false, SD = 0; const CLIPS = [];
  let SVC = null;   /* v482 KE: the canvas saved (its transform set to the identity) while the GL layer is laid on it: given back in the catch too, so a throw there (a lost context) never leaves the game drawing at scale 1 */
  /* a slot of w x h (2 px round it) in the run's atlas (shelves, top to bottom): its top-left inside the margin, or null when full */
  /* (v627 GR2) window.__FGW2_OFF = 1: every pass drawn, every batch sent again for each draw, every slot 2 px in, as v626 */
  const fgw2 = () => { try { return typeof window === 'undefined' || window.__FGW2_OFF !== 1; } catch (e) { return true; } };
  let UG = 0, CURP = null, VG = 0; const VB = [];
  /* a batch's vertices in a buffer of its own (four kept, the least recently used given to a new batch), sent once a lay (VG) */
  function vbo(A, n) { let e = null; for (const v of VB) if (v.A === A && v.n === n && v.g === VG) { e = v; break; }
    if (e) { e.u = ++VBU; gl.bindBuffer(gl.ARRAY_BUFFER, e.b); return; }
    for (const v of VB) if (v.A === A) { e = v; break; } if (!e && VB.length < 4) { e = { b: VB.length ? gl.createBuffer() : bq, A: null, n: -1, g: -1, u: 0 }; VB.push(e); } if (!e) { e = VB[0]; for (const v of VB) if (v.u < e.u) e = v; }
    e.A = A; e.n = n; e.g = VG; e.u = ++VBU; gl.bindBuffer(gl.ARRAY_BUFFER, e.b); gl.bufferData(gl.ARRAY_BUFFER, A.subarray(0, n * 12), gl.DYNAMIC_DRAW); }
  let VBU = 0;
  function slot(R, w, h, fl, ft) { let W2 = w + 4, H2 = h + 4; if (R.x + W2 > R.AW) { R.x = 0; R.y += R.sh; R.sh = 0; }
    /* (v627 GR2, off unless window.__FGW2_SLOT = 1) a box that reaches the layer's own left (top) edge, at the start of a shelf (the
       first shelf), put flush against the atlas's own left (top) edge: its edge is then the canvas's (what the laid copy's filtering read
       when the layer was a canvas of its own), so its 1-px edge copies (edgeRep: up to 5 more draws of the whole layer) are not needed.
       Measured on real GL (llvmpipe): the layer shaded 2 px further over rounds differently in a few pixels (at most 1.2 of 255, 0.04%
       of the lit pixels, inside the light, none at its edges), so it is left off to keep the picture exactly as it was */
    const fs = fgw2() && typeof window !== 'undefined' && window.__FGW2_SLOT === 1, dx = fl && R.x === 0 && fs ? 0 : 2, dy = ft && R.y === 0 && fs ? 0 : 2; W2 -= 2 - dx; H2 -= 2 - dy;
    if (W2 > R.AW || R.y + H2 > R.AH) return null; const p = [R.x + dx, R.y + dy]; R.x += W2; R.sh = Math.max(R.sh, H2); return p; }
  function layRun() { const R = RUN; RUN = null; if (!R || !R.segs.length || ok !== true) return; try {
      const c = R.c, cv0 = c.canvas, sxr = cv0.width / R.W, syr = cv0.height / R.H, S = R.segs;
      c.save(); SVC = c; /* v482 KE */ c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.shadowBlur = 0; c.shadowColor = 'rgba(0,0,0,0)'; c.filter = 'none'; c.imageSmoothingEnabled = R.sm;
      for (let i = 0; i < S.length; i += 7) { const ax = S[i], ay = S[i + 1], x0 = S[i + 2], y0 = S[i + 3], w = S[i + 4], h = S[i + 5]; c.globalCompositeOperation = S[i + 6] ? 'lighter' : 'source-over'; c.drawImage(cv, ax, ay, w, h, x0 * sxr, y0 * syr, w * sxr, h * syr); { const q = w * h * sxr * syr; stats.compPx += q; stats.cpxF = (stats.cpxF || 0) + q; }   /* (v440 SQ: cpxF the frame's laid area, for FXB) */ }
      c.restore(); SVC = null; /* v482 KE */ if (typeof PERF !== 'undefined') PERF.copy(); stats.runs = (stats.runs || 0) + 1; stats.runLayers = (stats.runLayers || 0) + S.length / 7; stats.runPasses = (stats.runPasses || 0) + R.n;
    } catch (e) { why = String(e && e.message || e); if (SVC) { try { SVC.restore(); } catch (e2) {} SVC = null; } /* v482 KE */ } }
  /* the end of the arcade's frame: the run laid, and from now on what the canvas's clips are is known (its save / restore watched) */
  function frameEnd() { settle(); SD = 0; CLIPS.length = 0; ARM = true; }
  function hook(c) { if (HOOKED.has(c)) return; HOOKED.add(c); const P2 = Object.getPrototypeOf(c);
    for (const m of ['drawImage', 'fill', 'fillRect', 'stroke', 'strokeRect', 'fillText', 'strokeText', 'putImageData', 'clearRect', 'getImageData', 'clip', 'drawFocusIfNeeded', 'reset'])   /* (clip: laid before a clip can cut it; the other state a lay could inherit is reset by flush when it lays a kept pass: LZ) (v440 SQ: strokeRect too; the prototype's method looked up at each call, so a counter installed later still sees it) */ { if (typeof P2[m] !== 'function') continue; c[m] = function () { if (PEND || RUN) settle(); if (m === 'clip' && CLIPS[CLIPS.length - 1] !== SD) CLIPS.push(SD); return P2[m].apply(this, arguments); }; }
    /* (v440 SQ) save / restore counted, so a clip's end is known: a pass begun under a clip is never merged past it */
    c.save = function () { SD++; return P2.save.apply(this, arguments); }; c.restore = function () { if (SD > 0) SD--; while (CLIPS.length && CLIPS[CLIPS.length - 1] > SD) CLIPS.pop(); return P2.restore.apply(this, arguments); }; }
  function lazyFlush(c, tag) { if (!spOn() || !tag || !c || !c.canvas || c.canvas.id !== 'arcCanvas' || (CLIPS.length && sqOn())) return flush(c); if (!Q.nl && !Q.ns && !Q.nwl && !Q.nws) return; hook(c);   /* (v440 SQ: not kept under a clip) */
    const B = c.getTransform(); PEND = { c, tag, a: B.a, b: B.b, c0: B.c, d: B.d, e: B.e, f: B.f, W: c.canvas.width, H: c.canvas.height }; }
  function begin(c, pet, tag) { if (PEND) { const P = PEND, B = c.getTransform(); if (tag && P.tag === tag && P.c === c && !pet && spOn() && B.a === P.a && B.b === P.b && B.c === P.c0 && B.d === P.d && B.e === P.e && B.f === P.f && c.canvas.width === P.W && c.canvas.height === P.H) { PEND = null; stats.merged = (stats.merged || 0) + 1; return Q; } stats.settled = (stats.settled || 0) + 1; settleP(); }   /* (v440 SQ: the kept wind batch drawn; the run it joins stays open for this pass) */
    return begin0(c, pet); }
  function begin0(c, pet) { const B = c.getTransform(), cv0 = c.canvas, L = LOWQ(), k0 = Math.min(L ? 0.42 : 0.7 * GQK(), 1500 / Math.max(cv0.width, cv0.height));   /* (v439 SP: GQK the visual quality's soft-layer scale: Balanced 3/4, Performance 0.6, never under Fewer effects' 0.42) */   /* (v364: a finer GPU layer: 1500 px on the long side, was 1200) */ Q.W = Math.max(8, Math.round(cv0.width * k0)); Q.Hh = Math.max(8, Math.round(cv0.height * k0)); const kx = Q.W / cv0.width;
    Q.a = B.a * kx; Q.b = B.b * kx; Q.c0 = B.c * kx; Q.d = B.d * kx; Q.e = B.e * kx; Q.f = B.f * kx; Q.k = (Math.sqrt(Math.abs(B.a * B.d - B.b * B.c)) || 1) * kx; Q.nl = Q.ns = Q.nwl = Q.nws = 0; Q.sv = Q.nq = 0; /* v430 PF */ Q.rl = null; /* v434 PO */ Q.t =(typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000 % 1000;
    if (pet) { Q.pet[0] = Q.X(pet[0], pet[1]); Q.pet[1] = Q.Y(pet[0], pet[1]); Q.pet[2] = pet[2] * Q.k; } else Q.pet[2] = 0; return Q; }
  /* (v388 E: every beam's far end feathers out) beams (kinds 2, 6, 11, 20) are laid as chains of overlapping stretches
     whose ends fade over only their last tenth or fifth (so the links sum to one where they overlap); the last stretch of a
     chain, or a lone stretch, therefore stopped in a short, blunt cut (the ult's column of light, eye beams, fire columns).
     Before drawing, each beam quad with no stretch of its own kind carrying on from its far end is marked in the fraction of
     its kind (kind + 0.05..0.45): the shader then thins and fades it to nothing over a stretch of about 1.7 of its widths
     (at least a fifth of it, at most seven tenths), whatever its length, zoom or the screen. Inner links are untouched */
  let FE = new Float32Array(10 * 1024);
  function featherEnds(A, nv) { const nq = nv / 6; let m = 0;
    for (let q = 0; q < nq; q++) { const o = q * 72, k = A[o + 4]; if (k !== 2 && k !== 6 && k !== 11 && k !== 20) continue;
      if ((m + 1) * 10 > FE.length) { const z = new Float32Array(FE.length * 2); z.set(FE); FE = z; }
      const x0 = A[o], y0 = A[o + 1], x1 = A[o + 12], y1 = A[o + 13], x5 = A[o + 60], y5 = A[o + 61], ux = (x1 - x0) / 2, uy = (y1 - y0) / 2, hl = Math.hypot(ux, uy) || 1e-6, cx = (x0 + x5) / 2, cy = (y0 + y5) / 2, p = m * 10;
      FE[p] = o; FE[p + 1] = k; FE[p + 2] = cx - ux; FE[p + 3] = cy - uy; FE[p + 4] = cx + ux; FE[p + 5] = cy + uy; FE[p + 6] = ux / hl; FE[p + 7] = uy / hl; FE[p + 8] = hl; FE[p + 9] = Math.hypot(x5 - x1, y5 - y1) / 2; m++; }
    for (let i = 0; i < m; i++) { const p = i * 10, k = FE[p + 1], ex = FE[p + 4], ey = FE[p + 5], dx = FE[p + 6], dy = FE[p + 7], hl = FE[p + 8], hw = FE[p + 9], tol = Math.max(hl * 0.95, hw * 1.2); let linked = false;
      for (let j = Math.max(0, i - 48), j1 = Math.min(m, i + 49); j < j1 && !linked; j++) { if (j === i) continue; const r = j * 10; if (FE[r + 1] !== k || FE[r + 8] < hl * 0.3 || FE[r + 8] > hl * 3.3) continue;
        const qx = ex - FE[r + 2], qy = ey - FE[r + 3]; if (qx * qx + qy * qy > tol * tol || dx * FE[r + 6] + dy * FE[r + 7] < 0.2 || qx * dx + qy * dy < -0.35 * hl) continue; linked = true; }
      if (linked) continue;
      const fe = Math.max(0.2, Math.min(0.7, 1.7 * hw / (2 * hl))), kk = k + 0.05 + (fe - 0.2) / 1.5, o = FE[p];
      for (let v = 0; v < 6; v++) A[o + v * 12 + 4] = kk; } }
  function flush(c) { if (PEND) { if (PEND.c !== c) settleP(); else PEND = null; }   /* (v439 SP: a kept wind pass laid where it belongs first; on its own canvas it is laid now, with this batch) (v440 SQ: settleP: into the run, when it can join one) */
    if (!Q.nl && !Q.ns && !Q.nwl && !Q.nws) return; if (!usable()) return; try { const W = Q.W, Hh = Q.Hh;
      /* (v627 GR2) a pass with nothing on the layer (every quad off the screen: an exit door, a prop's glow, a tell out of view) is not
         drawn: no GL state, no clears, nothing laid (it laid nothing before either: its box was empty) */
      if (fgw2() && !pfOff() && !(typeof window !== 'undefined' && window.__SP_OFF === 1) && !((Q.ns || Q.nws) && boxOf(Q.smk, Q.ns, Q.wsmk, Q.nws, W, Hh)) && !((Q.nl || Q.nwl) && boxOf(Q.lit, Q.nl, Q.wlit, Q.nwl, W, Hh))) { stats.skipped = (stats.skipped || 0) + 1; Q.nl = Q.ns = Q.nwl = Q.nws = 0; Q.sv = Q.nq = 0; return; }
      featherEnds(Q.lit, Q.nl); featherEnds(Q.smk, Q.ns);   /* (v388 E) */
      /* (v440 SQ) this pass joins the run (DEF) when it can: the game canvas, watched since a frame's end, no clip, filter or shadow
         (or a kept wind batch laid late, whose state is reset for it anyway: LZ), not cut to rectangles; a run on another layer size
         or smoothing is laid first. The layer canvas: the atlas's size on the game canvas while this is on; elsewhere at least the
         layer's size (kept if it is already, so a pass on another canvas does not reallocate it), or exactly it under __SQ_OFF */
      const SQ = sqOn(), GC = !!c.canvas && c.canvas.id === 'arcCanvas'; if (SQ && GC) hook(c);
      const DEF = SQ && GC && ARM && HOOKED.has(c) && !pfOff() && !(Q.rl && Q.rl.length) && !CLIPS.length && (LZ || ((!c.filter || c.filter === 'none') && !(c.shadowBlur > 0 && c.shadowColor && !/,\s*0\)$|transparent/.test(c.shadowColor))));
      if (RUN && (!DEF || RUN.c !== c || RUN.W !== W || RUN.H !== Hh || RUN.sm !== c.imageSmoothingEnabled)) layRun();
      { const AW = W + 8, AH = Hh * 2 + 8; if (!SQ) { if (cv.width !== W || cv.height !== Hh) { cv.width = W; cv.height = Hh; } } else if (GC) { if (cv.width !== AW || cv.height !== AH) { cv.width = AW; cv.height = AH; } } else if (cv.width < W || cv.height < Hh || cv.width * cv.height > 3 * AW * AH) { cv.width = W; cv.height = Hh; } }
      if (DEF && !RUN) RUN = { c, W, H: Hh, sm: c.imageSmoothingEnabled, n: 0, segs: [], x: 0, y: 0, sh: 0, AW: cv.width, AH: cv.height };
      if (DEF) RUN.n++;
      const OY = cv.height - Hh;   /* (v440 SQ: the layer drawn in the canvas's top-left corner: GL's rows run from the bottom) */
      gl.viewport(0, OY, W, Hh); gl.clearColor(0, 0, 0, 0); gl.enable(gl.BLEND); gl.useProgram(PR.p); gl.uniform2f(PR.U.u_res, W, Hh); gl.uniform1f(PR.U.u_t, Q.t); gl.uniform3f(PR.U.u_pet, Q.pet[0], Q.pet[1], Q.pet[2]); gl.bindBuffer(gl.ARRAY_BUFFER, bq);
      const attr = (i, n, off) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 48, off * 4); }; let draws = 0;
      /* (v627 GR2) within a pass a program's uniforms (the same for the whole pass) are set once, the program switched only when it
         changes, and each batch's vertices sent once (a buffer of its own: the layer's edge copies and the split programs draw the same
         vertices again, which were sent again every time) */
      const W2 = fgw2(); UG++; CURP = PR; PR.ug = UG;
      const use = P => { if (!W2) { gl.useProgram(P.p); gl.uniform2f(P.U.u_res, W, Hh); gl.uniform1f(P.U.u_t, Q.t); gl.uniform3f(P.U.u_pet, Q.pet[0], Q.pet[1], Q.pet[2]); return; } if (CURP !== P) { gl.useProgram(P.p); CURP = P; } if (P.ug !== UG) { gl.uniform2f(P.U.u_res, W, Hh); gl.uniform1f(P.U.u_t, Q.t); gl.uniform3f(P.U.u_pet, Q.pet[0], Q.pet[1], Q.pet[2]); P.ug = UG; } };
      const pass0 = (A, n) => { if (W2) vbo(A, n); else gl.bufferData(gl.ARRAY_BUFFER, A.subarray(0, n * 12), gl.DYNAMIC_DRAW); attr(0, 2, 0); attr(1, 2, 2); attr(2, 1, 4); attr(3, 4, 5); attr(4, 3, 9); gl.drawArrays(gl.TRIANGLES, 0, n); draws++; };
      const pass = (A, n, AW, nw) => { if (n) { use(PR); pass0(A, n); } if (nw && PRW) { use(PRW); pass0(AW, nw); } };   /* (v375: the main program's quads, then Wind's with its own) */
      /* (v440 SQ) where a layer's region (layer px x0..x1, y0..y1, drawn at canvas offset ox, oy) reaches the layer's own edge but not the
         canvas's (a slot of the atlas, or the layer in the corner of a larger canvas), the pixel just past that edge is drawn as the
         edge pixel itself (the layer drawn again moved by one pixel, inside a 1-px scissor): what the laid copy's filtering read there
         before, when the layer's edge was the canvas's own, so the picture laid stays the same to the last pixel */
      const edgeRep = (x0, y0, x1, y1, ox, oy, drawL) => { const H0 = cv.height, L = x0 <= 0 && ox > 0, Rt = x1 >= W && ox + W < cv.width, T = y0 <= 0 && oy > 0, B = y1 >= Hh && oy + Hh < H0; if (!L && !Rt && !T && !B) return;
        const X0 = x0 + ox, Y0 = y0 + oy, X1 = x1 + ox, Y1 = y1 + oy; gl.enable(gl.SCISSOR_TEST);
        const one = (dx, dy, sx, sy, sw, sh) => { gl.viewport(ox + dx, H0 - Hh - (oy + dy), W, Hh); gl.scissor(sx, H0 - (sy + sh), sw, sh); gl.clear(gl.COLOR_BUFFER_BIT); drawL(); };
        if (L) one(-1, 0, X0 - 1, Y0, 1, Y1 - Y0); if (Rt) one(1, 0, X1, Y0, 1, Y1 - Y0); if (T) one(0, -1, X0, Y0 - 1, X1 - X0, 1); if (B) one(0, 1, X0, Y1, X1 - X0, 1);
        if (L && T) one(-1, -1, X0 - 1, Y0 - 1, 1, 1); if (Rt && T) one(1, -1, X1, Y0 - 1, 1, 1); if (L && B) one(-1, 1, X0 - 1, Y1, 1, 1); if (Rt && B) one(1, 1, X1, Y1, 1, 1);
        gl.viewport(0, OY, W, Hh); stats.edgeRep = (stats.edgeRep || 0) + 1; };
      const cv0 = c.canvas; c.save(); SVC = c; /* v482 KE */ c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; if (LZ) { c.shadowBlur = 0; c.shadowColor = 'rgba(0,0,0,0)'; c.filter = 'none'; c.imageSmoothingEnabled = true; }   /* (v439 SP: a kept pass laid in the middle of someone's drawing: none of its shadow or filter) */
      /* (v430 PF) each layer is cleared, drawn and laid over the game only inside the box round what it holds (3 layer px of
         nothing round its quads, which all fade out inside their edges; 2 more cleared round that, so the box's own edge
         never filters in anything older): a pass of a few small sparks no longer clears and copies the whole screen, and a
         layer wholly off the screen is not drawn at all. The light layer's simple kinds (glows, rings, beams, sparkles) are
         drawn by a program of their own (PRS, built from these same lines of the main shader): screening adds up the same
         in any order, so splitting it changes nothing in the picture and keeps the big soft glows out of the heavy shader.
         window.__PF_OFF = 1: the whole layer every time, one program, as before */
      const off = pfOff(), sxr = cv0.width / W, syr = cv0.height / Hh;
      const lay = (A, n, AW, nw, lit) => { const R = off ? [0, 0, W, Hh] : boxOf(A, n, AW, nw, W, Hh); if (!R) return; VG++; const full = R[0] === 0 && R[1] === 0 && R[2] === W && R[3] === Hh;
        if (DEF) { /* (v440 SQ) into the run: the layer drawn as before, in a slot of the atlas (the viewport moved by whole pixels:
             the same pixels), its 2 px round it cleared; laid later, from the run's one copy */
          const w = R[2] - R[0], h = R[3] - R[1]; let p = slot(RUN, w, h, R[0] === 0, R[1] === 0); if (!p) { const n0 = RUN.n; layRun(); RUN = { c, W, H: Hh, sm: c.imageSmoothingEnabled, n: n0, segs: [], x: 0, y: 0, sh: 0, AW: cv.width, AH: cv.height }; p = slot(RUN, w, h, R[0] === 0, R[1] === 0); if (!p) return; }
          const ox = p[0] - R[0], oy = p[1] - R[1]; gl.viewport(ox, cv.height - Hh - oy, W, Hh); gl.enable(gl.SCISSOR_TEST); { const sx0 = Math.max(0, p[0] - 2), sy0 = Math.max(0, p[1] - 2); gl.scissor(sx0, cv.height - (p[1] + h + 2), p[0] + w + 2 - sx0, p[1] + h + 2 - sy0); } gl.clear(gl.COLOR_BUFFER_BIT);
          const m = lit && PRS ? splitLit(A, n) : null, drawL = () => { if (m) { if (m.nr) { use(PR); pass0(SPL.r, m.nr); } if (m.ns) { use(PRS); pass0(SPL.s, m.ns); } if (nw && PRW) { use(PRW); pass0(AW, nw); } } else pass(A, n, AW, nw); };
          gl.blendFunc(gl.ONE, lit ? gl.ONE_MINUS_SRC_COLOR : gl.ONE_MINUS_SRC_ALPHA); drawL(); edgeRep(R[0], R[1], R[2], R[3], ox, oy, drawL);
          gl.viewport(0, OY, W, Hh);
          { const np = partsOf(A, n, AW, nw, R); if (np) { let pa = 0; for (let i = 0; i < np * 4; i += 4) { const x0 = PARTS[i], y0 = PARTS[i + 1], pw = PARTS[i + 2] - x0, ph = PARTS[i + 3] - y0; RUN.segs.push(p[0] + x0 - R[0], p[1] + y0 - R[1], x0, y0, pw, ph, lit ? 1 : 0); pa += pw * ph; }
              stats.cpxF = (stats.cpxF || 0) + (w * h - pa) * sxr * syr; stats.parts = (stats.parts || 0) + np; stats.partSaved = (stats.partSaved || 0) + (w * h - pa) * sxr * syr; }   /* (v459 GP2: only the occupied parts laid, from the same copy; the cosmetic budget (FXB) still counts the whole box, so what it thins is unchanged) */
            else RUN.segs.push(p[0], p[1], R[0], R[1], w, h, lit ? 1 : 0); }
          stats.comp++; stats.held = (stats.held || 0) + 1; return; }
        /* (v434 PO) Q.clipTo's rectangles: the layer shaded inside each (its box cut to it, 2 px more drawn round it so a laid
           edge never filters in anything else), then each laid over from the one copy. window.__PO_OFF = 1: the whole box, as v433 */
        const RL = Q.rl; if (RL && RL.length && !off && !(typeof window !== 'undefined' && window.__PO_OFF === 1)) { const PT = PTS; PT.length = 0;
          for (let i = 0; i < RL.length; i += 4) { const a0 = Math.max(R[0], RL[i]), b0 = Math.max(R[1], RL[i + 1]), a1 = Math.min(R[2], RL[i + 2]), b1 = Math.min(R[3], RL[i + 3]); if (a1 > a0 && b1 > b0) PT.push(a0, b0, a1, b1); }
          if (!PT.length) return; gl.enable(gl.SCISSOR_TEST); const m = lit && PRS ? splitLit(A, n) : null; gl.blendFunc(gl.ONE, lit ? gl.ONE_MINUS_SRC_COLOR : gl.ONE_MINUS_SRC_ALPHA);
          for (let i = 0; i < PT.length; i += 4) { const x0 = Math.max(0, PT[i] - 2), y0 = Math.max(0, PT[i + 1] - 2), x1 = Math.min(W, PT[i + 2] + 2), y1 = Math.min(Hh, PT[i + 3] + 2); gl.scissor(x0, OY + Hh - y1, x1 - x0, y1 - y0); gl.clear(gl.COLOR_BUFFER_BIT);
            if (m) { if (m.nr) { use(PR); pass0(SPL.r, m.nr); } if (m.ns) { use(PRS); pass0(SPL.s, m.ns); } if (nw && PRW) { use(PRW); pass0(AW, nw); } } else pass(A, n, AW, nw);
            if (OY || cv.width !== W) edgeRep(PT[i], PT[i + 1], PT[i + 2], PT[i + 3], 0, 0, () => { if (m) { if (m.nr) { use(PR); pass0(SPL.r, m.nr); } if (m.ns) { use(PRS); pass0(SPL.s, m.ns); } if (nw && PRW) { use(PRW); pass0(AW, nw); } } else pass(A, n, AW, nw); }); }   /* (v440 SQ) */
          c.globalCompositeOperation = lit ? 'lighter' : 'source-over';
          for (let i = 0; i < PT.length; i += 4) { const w = PT[i + 2] - PT[i], h = PT[i + 3] - PT[i + 1]; c.drawImage(cv, PT[i], PT[i + 1], w, h, PT[i] * sxr, PT[i + 1] * syr, w * sxr, h * syr); { const q = w * h * sxr * syr; stats.compPx += q; stats.cpxF = (stats.cpxF || 0) + q; }   /* (v440 SQ: cpxF the frame's laid area, for FXB) */ } if (typeof PERF !== 'undefined') PERF.copy();   /* v439 SP: a GL layer laid (the readout) */
          stats.comp++; return; }
        if (off) gl.disable(gl.SCISSOR_TEST); else { gl.enable(gl.SCISSOR_TEST); const x0 = Math.max(0, R[0] - 2), y0 = Math.max(0, R[1] - 2), x1 = Math.min(W, R[2] + 2), y1 = Math.min(Hh, R[3] + 2); gl.scissor(x0, OY + Hh - y1, x1 - x0, y1 - y0); }   /* (v440 SQ: OY) (the scissor always on, the whole layer for a full one: one state for every pass, so no driver builds a second version of the big shader mid-fight; llvmpipe did, for seconds) */
        gl.clear(gl.COLOR_BUFFER_BIT);
        if (lit) { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); if (PRS && !off) { const m = splitLit(A, n); if (m.nr) { use(PR); pass0(SPL.r, m.nr); } if (m.ns) { use(PRS); pass0(SPL.s, m.ns); } if (nw && PRW) { use(PRW); pass0(AW, nw); } } else pass(A, n, AW, nw); c.globalCompositeOperation = 'lighter'; }
        else { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); pass(A, n, AW, nw); c.globalCompositeOperation = 'source-over'; }
        if (OY || cv.width !== W) edgeRep(R[0], R[1], R[2], R[3], 0, 0, () => { if (lit && PRS && !off) { const m = splitLit(A, n); if (m.nr) { use(PR); pass0(SPL.r, m.nr); } if (m.ns) { use(PRS); pass0(SPL.s, m.ns); } if (nw && PRW) { use(PRW); pass0(AW, nw); } } else pass(A, n, AW, nw); });   /* (v440 SQ: the layer in the corner of the atlas-sized canvas) */
        if (full) { if (OY || cv.width !== W) c.drawImage(cv, 0, 0, W, Hh, 0, 0, cv0.width, cv0.height); else c.drawImage(cv, 0, 0, cv0.width, cv0.height); } else {   /* (v440 SQ: the layer's corner of a larger canvas) */ const w = R[2] - R[0], h = R[3] - R[1]; c.drawImage(cv, R[0], R[1], w, h, R[0] * sxr, R[1] * syr, w * sxr, h * syr); }
        stats.comp++; { const q = (R[2] - R[0]) * (R[3] - R[1]) * sxr * syr; stats.compPx += q; stats.cpxF = (stats.cpxF || 0) + q; }   /* (v440 SQ: cpxF) */ if (typeof PERF !== 'undefined') PERF.copy(); };   /* (v439 SP: counted for the readout) */
      stats.comp = 0; stats.compPx = 0;
      if (Q.ns || Q.nws) lay(Q.smk, Q.ns, Q.wsmk, Q.nws, false);   // the solid layer (smoke, bodies), laid over
      if (Q.nl || Q.nwl) lay(Q.lit, Q.nl, Q.wlit, Q.nwl, true);    // the light, screened (stacked fire saturates softly, never clips to a white slab), added
      const nq = (Q.nl - Q.sv) / 6 + Q.nq;   /* (v430 PF: quads, a shape counted once) */
      stats.draws = draws; stats.quads = nq; stats.verts = Q.nl + Q.ns; stats.smoke = Q.ns / 6; stats.W = W; stats.H = Hh; stats.frames++; stats.maxDraws = Math.max(stats.maxDraws, draws); stats.maxQuads = Math.max(stats.maxQuads, nq); stats.maxSmoke = Math.max(stats.maxSmoke, Q.ns / 6);
      c.restore(); SVC = null; /* v482 KE */
      fails = 0;
      /* (v439 SP) a batch is laid once: emptied here, so a second flush before the next begin (the Animas' fgOpen, the models'
         coreLight: flush, then begin) no longer draws and lays the previous pass's quads again (a whole extra copy of the GL
         layer, its light added twice). window.__SP_OFF = 1: kept, as v438 */
      if (!(typeof window !== 'undefined' && window.__SP_OFF === 1)) { Q.nl = Q.ns = Q.nwl = Q.nws = 0; Q.sv = Q.nq = 0; }
    } catch (e) { why = String(e && e.message || e); if (SVC) { try { SVC.restore(); } catch (e2) {} SVC = null; } /* v482 KE */ if (++fails >= 3 || (gl && gl.isContextLost && gl.isContextLost())) { ok = false; if (gl && gl.isContextLost && gl.isContextLost()) { why = 'context lost'; lostAt = performance.now(); } } } }
  /* (tests) pixels that break rgb <= a, right after a flush */
  function check() { if (!gl) return null; const W = cv.width, Hh = cv.height, px = new Uint8Array(W * Hh * 4); gl.readPixels(0, 0, W, Hh, gl.RGBA, gl.UNSIGNED_BYTE, px); let bad = 0, lit = 0; for (let i = 0; i < px.length; i += 4) { const a = px[i + 3]; if (a) lit++; if (px[i] > a + 1 || px[i + 1] > a + 1 || px[i + 2] > a + 1) bad++; } return { bad, lit }; }
  NM.FGFX = { usable, begin, flush, lazyFlush /* v439 SP */, settle /* v439 SP */, frameEnd /* v440 SQ */, get run() { return RUN ? RUN.n : 0; } /* v440 SQ */, get pending() { return !!PEND; }, check, stats, windOK: () => !!PRW, info: () => ({ ok, soft, renderer: info, why, wind: !!PRW, whyW, simple: !!PRS /* v430 PF */ }) };
})();
