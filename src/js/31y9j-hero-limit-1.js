/* ---------- HERO_LIMIT film 1: MIDNIGHT RELAY (docs/LIMITS.md; how a film is written: 31y9i) ---------- */
if (typeof HERO_LIMIT !== 'undefined' && HERO_LIMIT) HERO_SCENES.add(kit => { const Z = kit.lim; if (!Z) return {}; const { K, H, S, me, g, M, sx, sy, low, calm, cut, heaven } = kit, { TAU, PI, cl, mix, ss, hs, eo } = K.m, { sin, cos, min, max, abs, exp, hypot } = Math, SE = K.SE;
  return { l1: { /* a bare stand-in (to be made in this file): right clock, right places, plain pictures */
    clock: [[0, 0], [0.26, 0.46], [0.50, 0.72], [0.74, 0.98], [1.02, 1.26], [1.34, 1.50], [1.46, 1.62], [1.80, 2.60]], beat: [0.46, 0.72, 0.98],
    can: () => K.can('limWake'), init(f) { Z.begin(f); f.B = 1.62; }, rim: () => 0.3,
    her: (f, t) => [Z.hero(f, t)], pets: (f, t) => Z.pets(f, t),
    sky(f, t, W, Hh, T) { const Y = sy(f.y); heaven(W, Hh, { k: ss(0, 0.3, t), out: Z.out(f, t), hz: cl(Y - T * 4.1, Hh * 0.17, Hh * 0.34), mx: sx(f.x), my: Hh * 0.1, r: 0, lum: 0.5, refl: 0.5, storm: 0.4, waves: 0.3 }); },
    under(f, t, T) { const X = sx(f.x), Y = sy(f.y), v = t - f.B; f.beat.forEach((b, j) => { const u = t - b; if (u > 0) { Z.mark(f.els[j], X, Y, T * 2.4, eo(u / 0.3), 1 - Z.out(f, t), { sd: j * 3 + 1, age: ss(0.6, 1.6, u) }); Z.front(f.els[j], X, Y, T * 4.5, u / 0.5, j); } }); if (v > 0) for (let j = 0; j < 3; j++) Z.front(f.els[j], X, Y, T * 9, (v - 0.1 * j) / 0.6, j, 1); },
    back(f, t, T) { Z.auras(f, t, T); },
    over(f, t, T) { const X = sx(f.x), Y = sy(f.y), v = t - f.B; f.beat.forEach((b, j) => { const e = f.els[j], P = []; for (let i = 0; i <= 10; i++) { const q = Z.pet(f, j, min(t, b + 0.12) - 0.30 * (1 - i / 10)); if (!q) return; P.push([sx(q.x), sy(q.y) - ((q.z || 0) + 0.4) * T]); } if (t > b - 0.25 && t < b + 1) Z.wake(e, P, T * 0.55, 1, { sd: j + 1, age: ss(0.2, 0.9, t - b) }); Z.blast(e, X, Y - T * 0.5, T * 2.4, (t - b) / 0.6, { sd: j }); Z.bits(e, X, Y, T, t - b, 10, 6, j); }); if (v > 0) for (let j = 0; j < 3; j++) { const a = j / 3 * TAU + 0.5; Z.blast(f.els[j], X + cos(a) * T * 1.6, Y + sin(a) * T * 1.0 - T * 0.8, T * 4.5, (v - 0.05 * j) / 0.9, { sd: j + 4 }); Z.bits(f.els[j], X, Y, T, v, 16, 10, j + 7, { size: 1.5 }); } }
  } }; });
