/* ---------- (v534) the energy-ball barrage shared by the gate bosses: Gabriel's pink orbs (20zc2), Jörmungandr's water orbs (20u7b) ----------
   Every 10 s of fight (v535; was 20) the boss gathers light for a moment, then pours out orbs in a pattern for 4 s: a turning spiral, staggered rings,
   aimed fans or two counter-turning streams. The pet dodges them. An orb hits on the floor exactly where its soft shadow lies (a circle of
   r tiles; harmless for its first 0.3 s while it is still dropping from the mouth), drawn on the GPU painter (20k6h) as glows, candy hearts and stars of light (pink) or lit bubbles (water); a plain 2D fallback.
   Light: at most CAP orbs, a handful of quads each (fewer in low effects). */
const ORB_VOLLEY = (() => {
  const { sin, cos, hypot, atan2, min, max, PI } = Math, TAU = PI * 2;
  const cl = u => (u < 0 ? 0 : u > 1 ? 1 : u);
  const CAP = 170;
  const PAL = {
    pink: { haze: '#FF5CCB', body: '#FF8FDB', core: '#FFF4FC', rim: '#FFD4EE', shadow: '#FF5CCB', star: '#FFF4FC' },
    water: { haze: '#2E64FF', body: '#4A86FF', core: '#DCE8FF', rim: '#9CC0FF', shadow: '#2550E0', star: '#FFFFFF' },   // (v535: a clear blue)
  };
  // the patterns: dt between emissions, and what each emission sends (angles from a0, speed in tiles/s)
  const PAT = {
    spiral: { dt: [0.2, 0.17], emit(F, ph, aim) { const n = ph >= 2 ? 3 : 2, a = F.a0 + F.n * 0.25 * F.dir; const L = []; for (let i = 0; i < n; i++) L.push([a + i * TAU / n, 4.6, 0]); return L; } },
    rings: { dt: [0.62, 0.52], emit(F, ph, aim) { const n = ph >= 2 ? 14 : 12, a = F.a0 + (F.n % 2) * PI / n + F.n * 0.07; const L = []; for (let i = 0; i < n; i++) L.push([a + i * TAU / n, 3.9, 0]); return L; } },
    fan: { dt: [0.44, 0.37], emit(F, ph, aim) { const n = ph >= 2 ? 7 : 5, sp = 0.21; const L = []; for (let i = 0; i < n; i++) L.push([aim + (i - (n - 1) / 2) * sp, 5.4, 0]); return L; } },
    bloom: { dt: [0.18, 0.15], emit(F, ph, aim) { const a = F.a0 + F.n * 0.31, b = F.a0 - F.n * 0.31 + PI, w = ph >= 2 ? 0.42 : 0.34; return [[a, 4.3, w], [b, 4.3, -w]]; } },
  };
  const ORDER = ['spiral', 'rings', 'fan', 'bloom'];

  function create(o) {
    o = o || {}; const pal = PAL[o.pal] || PAL.pink, k = o.k != null ? o.k : 0.5, tell = o.tell != null ? o.tell : 0.75, dur = o.dur != null ? o.dur : 4.0, every = o.every || 20;
    const V = { orbs: [], pops: [], F: null, n: 0, wait: every, hitT: 0, ox: 0, oy: 0, oz: 2, t: 0, every, tell, dur,
      get busy() { return !!V.F; },
      // the fight's clock: true when a barrage is due (the caller starts it once its own blow has ended)
      due(da) { if (V.F) return false; V.wait -= da; return V.wait <= 0; },
      start(ph, pat) { const name = pat || ORDER[V.n++ % ORDER.length]; V.F = { pat: name, ph: ph >= 2 ? 2 : 1, t: 0, n: 0, acc: 0, a0: Math.random() * TAU, dir: Math.random() < 0.5 ? 1 : -1 }; V.wait = every; return name; },
      stop() { V.F = null; },
      clear() { V.F = null; V.orbs.length = 0; V.pops.length = 0; V.wait = every; },
      // ctx: { ox, oy, oz (the mouth: floor tiles, height tiles), me, hurt(k) -> bool, cx, cy, R (the arena) }
      tick(da, c) { V.t += da; V.hitT -= da; V.ox = c.ox; V.oy = c.oy; V.oz = c.oz != null ? c.oz : 2; const me = c.me, F = V.F;
        if (F) { F.t += da; if (F.t >= tell + dur) V.F = null;
          else if (F.t >= tell) { const P = PAT[F.pat], step = P.dt[F.ph - 1]; F.acc -= da;
            while (F.acc <= 0 && F.t < tell + dur) { F.acc += step; const aim = atan2(me.y - c.oy, me.x - c.ox), L = P.emit(F, F.ph, aim); F.n++;
              for (const e of L) { if (V.orbs.length >= CAP) break; const a = e[0], s = e[1]; V.orbs.push({ x: c.ox + cos(a) * 0.9, y: c.oy + sin(a) * 0.9, vx: cos(a) * s, vy: sin(a) * s, w: e[2], t: 0, r: 0.3, z0: V.oz, s: (V.orbs.length * 0.618) % 1 }); } } } }
        const pr = (me.r || 0.3) * 0.5;
        for (let i = V.orbs.length - 1; i >= 0; i--) { const b = V.orbs[i]; b.t += da;
          if (b.w) { const ca = cos(b.w * da), sa = sin(b.w * da), vx = b.vx * ca - b.vy * sa; b.vy = b.vx * sa + b.vy * ca; b.vx = vx; }
          b.x += b.vx * da; b.y += b.vy * da;
          const d = hypot(b.x - c.cx, b.y - c.cy); if (d > c.R + 1.5 || b.t > 7) { V.orbs.splice(i, 1); continue; }
          if (!me.dead && b.t > 0.3 && hypot(me.x - b.x, me.y - b.y) < b.r + pr) { V.orbs.splice(i, 1); V.pops.push({ x: b.x, y: b.y, t: 0 }); if (V.hitT <= 0) { V.hitT = 0.4; try { c.hurt(k); } catch (e) {} } } }
        for (let i = V.pops.length - 1; i >= 0; i--) { const p = V.pops[i]; p.t += da; if (p.t > 0.3) V.pops.splice(i, 1); } },
      // the orb's height over its shadow: from the mouth down to half a tile in its first third of a second
      zOf(b) { const u = cl(b.t / 0.35), e = 1 - (1 - u) * (1 - u); return b.z0 + (0.5 - b.z0) * e; },
      drawGround(Q, sx, sy, T, lo) { for (const b of V.orbs) { const a = cl(b.t / 0.25); Q.glow(sx(b.x), sy(b.y), T * 0.55, pal.shadow, 0.2 * a, 0.5); if (!lo) Q.glow(sx(b.x), sy(b.y), T * 0.32, pal.rim, 0.14 * a, 0.5); } },
      draw(Q, sx, sy, T, lo) { const F = V.F, t = V.t;
        if (F) { const X0 = sx(V.ox), Y0 = sy(V.oy) - V.oz * T;
          if (F.t < tell) { const u = cl(F.t / tell); Q.glow(X0, Y0, T * (2.6 - 1.5 * u), pal.haze, 0.18 + 0.32 * u); Q.glow(X0, Y0, T * (0.4 + 0.5 * u), pal.core, 0.5 + 0.4 * u);
            const n = lo ? 5 : 9; for (let i = 0; i < n; i++) { const a = i * TAU / n + t * 1.7, r = T * (2.4 * (1 - u) + 0.4); Q.glow(X0 + cos(a) * r, Y0 + sin(a) * r * 0.7, T * 0.22, pal.body, 0.7 * u); }
            if (Q.star) Q.star(X0, Y0, T * (0.8 + 1.6 * u), u, pal.star); }
          else { const p = 0.75 + 0.25 * sin(t * 18); Q.glow(X0, Y0, T * 1.5, pal.haze, 0.3 * p); Q.glow(X0, Y0, T * 0.55, pal.core, 0.7 * p); } }
        const pk = pal === PAL.pink;
        for (let i = 0; i < V.orbs.length; i++) { const b = V.orbs[i], X = sx(b.x), Y = sy(b.y) - V.zOf(b) * T, rr = T * b.r, a = cl(b.t / 0.12), pu = 0.9 + 0.1 * sin(t * 9 + b.s * 20);
          if (!lo) Q.glow(X - b.vx * T * 0.05, Y - b.vy * T * 0.05 * 0.8, rr * 2.2, pal.haze, 0.16 * a);
          Q.glow(X, Y, rr * 3.1, pal.haze, 0.3 * a * pu); Q.glow(X, Y, rr * 1.7, pal.body, 0.78 * a); Q.glow(X, Y, rr * 0.85, pal.core, 0.95 * a);
          if (pk) { if (i % 2 === 0) { const ro = sin(t * 3 + b.s * 9) * 0.35, hy = rr * 0.62, cc = cos(ro), ss = sin(ro); Q.quad(41, X, Y, cc * hy, ss * hy, -ss * hy, cc * hy, '#FFFFFF', 0.9 * a, 0.15, 1.7, 1); }
            else if (!lo) Q.quad(50, X, Y, rr * 1.05, 0, 0, rr * 1.05, pal.star, 0.85 * a, 0.6, t * 2 + b.s * 6, 0); }
          else { Q.ring(X, Y, rr * 1.3, pal.rim, 0.5 * a, rr * 0.25, 1); if (!lo) Q.glow(X - rr * 0.35, Y - rr * 0.4, rr * 0.35, '#FFFFFF', 0.85 * a); } }
        for (const p of V.pops) { const u = p.t / 0.3, X = sx(p.x), Y = sy(p.y) - T * 0.5; Q.glow(X, Y, T * (0.4 + 0.9 * u), pal.body, 0.6 * (1 - u)); Q.ring(X, Y, T * (0.3 + 0.8 * u), pal.rim, 0.7 * (1 - u), T * 0.08, 1); } },
      draw2D(c, sx, sy, T) { const F = V.F; c.save(); c.globalCompositeOperation = 'lighter';
        if (F && F.t < tell) { const u = cl(F.t / tell); c.globalAlpha = 0.2 + 0.4 * u; c.fillStyle = pal.body; c.beginPath(); c.arc(sx(V.ox), sy(V.oy) - V.oz * T, T * (0.4 + 0.8 * u), 0, TAU); c.fill(); }
        for (const b of V.orbs) { const X = sx(b.x), Y = sy(b.y) - V.zOf(b) * T, rr = T * b.r; c.globalAlpha = 0.18; c.fillStyle = pal.shadow; c.beginPath(); c.ellipse(X, sy(b.y), rr * 1.6, rr * 0.8, 0, 0, TAU); c.fill();
          c.globalAlpha = 0.35; c.fillStyle = pal.haze; c.beginPath(); c.arc(X, Y, rr * 1.9, 0, TAU); c.fill(); c.globalAlpha = 0.9; c.fillStyle = pal.body; c.beginPath(); c.arc(X, Y, rr, 0, TAU); c.fill(); c.fillStyle = pal.core; c.beginPath(); c.arc(X, Y, rr * 0.5, 0, TAU); c.fill(); }
        c.restore(); },
    };
    return V;
  }
  return { create, PAT, ORDER };
})();
if (typeof globalThis !== 'undefined') globalThis.ORB_VOLLEY = ORB_VOLLEY;
