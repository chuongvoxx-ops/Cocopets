/* ---------- ONEIRA THE LISTENING SHELL IN THE FIGHT (v650 HD; the body is 347's, what flies is 346a's, the rules are 20y-rift-fiend-dunes-2's and are not touched) ----------
   20y draws through ONEIRA_GL (20y2): mark / drawBoss / overlay / drawFx / drawStone. While HD is on they are answered here; else, or should anything fail three times, by 20y2 as before.
   Where it hangs, how it tips, where its eyes and its mantle are stays 20y2's own pose (M.g3.P): parts() and mantleAt() are not touched, and this body lies on the same pose.
   MOVES    a call: its ears stand, the hum runs out through the coil, and the sand itself stands up in three thin crests that roll away; the beam: light drawn in, then a bar of sound that
            makes the sand dance along its lane and cuts it; the chorus: its arms conduct, the floor swells and bursts; the slam: it tips back, hangs, comes down, and the crest rolls out
   RED      what will be struck, in its true shape and time (AF.redArea), what crosses in one red; a rolling ring and a burning beam carry their red with them
   DEAF     it drops on its side into the sand, its ears hang, the body lolls out bare.   DEFEAT   it drops, rolls over, its light runs out of it upward, eye after eye shuts ---------- */
const DUN_ONEIRA_PLAY = (() => {
  if (typeof DUN_ONEIRA === 'undefined' || !DUN_ONEIRA || typeof DUN_SARRUKH_PLAY === 'undefined' || !DUN_SARRUKH_PLAY || typeof ONEIRA_GL === 'undefined') return null;
  const OK = DUN_ONEIRA, MOD = OK.MOD, B = OK.B, A2 = DUN1, { PIC, light } = A2, { sin, cos, max, min, pow, abs, sqrt, hypot, PI, TAU, GY, ZK, cl, lerp, ss, hash, floor, nrm, low } = AF_B2;
  const O = ONEIRA_GL, G0 = { on: O.on, fx: O.fx, mark: O.mark, init: O.init, drawBoss: O.drawBoss, overlay: O.overlay, drawFx: O.drawFx, drawStone: O.drawStone };
  let bad = 0; const on = () => bad < 3 && HD.on('dunes'), oops = (n, e) => { bad++; try { console.error('HD oneira ' + n + ' ' + (e && e.stack || e)); } catch (q) {} };
  const CYAN = '#62BFC9', CYH = '#C8F6F8', eo = u => 1 - pow(1 - cl(u), 3);
  /* a warning marked, so that the engine paints nothing of it: its shape, moment and blow are the engine's own */
  function mark(FX, o) { if (!on()) return G0.mark.apply(this, arguments); const geo = o.shape; let s = null; s = FX.tele(Object.assign(o, { geo, shape: 'fn', seed: Math.random() * 40, test: (x, y, rr) => { s.shape = s.geo; const r = FX.inShape(s, x, y, rr); s.shape = 'fn'; return r; } })); return s; }

  const mine = M => M.hdO || (M.hdO = { S: { st: {}, P: null, Q: {} }, K: {}, air: A2.air(), t: null, kick: 0, sandy: 0.12, shake: 0, roar0: 0, slam: 9, fell: 0, listen: 0.3 });
  const to = (v, w, k) => v + (w - v) * min(1, k), clock = (M, E) => (M.bt || 0);
  function solve(FX, m, M, H, t) { const S = H.S, Q = S.Q, dt = H.t == null || t < H.t ? 0 : min(0.1, t - H.t); H.t = t; O.parts(FX, m); const g3 = M.g3, P = g3.P, E = g3.end, act = m.act, e = act === 'enter' ? FX.S.enterT || 0 : -1, stun = m.stunT > 0; S.P = P; S.t = t; S.x = m.x; S.y = m.y;
    H.kick = max(0, H.kick - dt * 3.2); H.shake = max(0, H.shake - dt * 2.6); H.sandy = max(0.12, H.sandy - dt * 0.12);
    Q.menace = max(M.menace || 0, (M.roar || 0) * 0.9); Q.cry = max(M.roar || 0, H.kick * 0.8, E ? cl(1 - E.t / 0.6) : 0); Q.deaf = E ? ss(0.5, 1.4, E.t) : cl((M.slump || 0) * 1.2); Q.shake = max(H.shake, act === 'beam' && m.actT < M.bw ? 0.5 * ss(0.5, 1, m.actT / M.bw) : 0, act === 'slam' && m.actT < M.sw ? 0.6 * ss(0.6, 1, m.actT / M.sw) : 0);
    Q.listen = E || stun ? 0 : act === 'beam' ? 1 : act === 'echo' ? 0.85 : act === 'chorus' ? 0.6 : 0.30 + 0.45 * ss(0.2, 0.9, sin(t * 0.55 + 1)); Q.reach = act === 'chorus' ? 1 : act === 'beam' ? 0.7 : act === 'slam' ? 0.4 : 0; if (act === 'echo' || act === 'beam' && m.actT < M.bw) { const u = act === 'beam' ? (m.actT * 2.2) % 1 : (t * 1.7) % 1; Q.gulp = sin(PI * u) * 0.8; Q.gulpU = act === 'beam' ? 1 - u : u; } else Q.gulp = 0; Q.sandy = E ? 0.35 : H.sandy; Q.lay = E ? ss(0.75, 1.1, E.t) : cl((M.slump || 0) * 1.5 - 0.3);
    S.hurt = E ? 0.92 : 1 - cl(m.hp / (m.maxhp || 1)); S.flash = E ? max(0, 0.7 - E.t * 1.6) : m.flash > 0 ? 0.24 : 0; MOD.solve(S); return P; }
  const ITEMS = () => MOD.items || (MOD.items = MOD.parts.map(p => Object.assign({ g: p.g, bones: p.pal, f: null, name: p.name }, p.item)));
  /* its quick moments (each frame its own picture): it comes, it falls, it dies, it slams */
  const g3E = M => M.g3 && M.g3.end && M.g3.end.t < 1.6, act1 = (m, M) => m.act === 'slam' && abs(m.actT - (M.sw || 0)) < 0.6;
  let warmed = null;
  function shadow(c, S, X, Y, T) { if (S.P) { const hc = max(0, S.P.hc - 1.6), k = 1 / (1 + 0.10 * hc), o = MOD.info; A2.shade(c, X + (0.25 + 0.16 * hc) * T, Y + 0.10 * T, T * 3.0 * (0.86 + 0.05 * hc), 0.50 * k, 0.50); A2.shade(c, X + 0.15 * T, Y + 0.05 * T, T * 1.9, 0.30 * k, 0.46); if (o) A2.shade(c, X + (o.mantle[0] + 0.1 * hc) * T, Y + (o.mantle[1] * GY + 0.05) * T, T * 1.3, 0.32 * k, 0.5); } }
  function drawBoss(c, FX, m, X, Y, T, t0) { if (!on()) return G0.drawBoss.apply(this, arguments); const M = FX.mem; if (!M) return true;
    try { const H = mine(M); if (!MOD.parts && !H.gone && !H.K.still) MOD.build(); const S = H.S, t = clock(M), K = (H.K = warmed || H.K), a0 = c.globalAlpha, ent = m.act === 'enter'; S.X = X; S.Y = Y; S.T = T; if (K.still) { shadow(c, S, X, Y, T); A2.still(c, K.still, S); return true; } if (H.gone) return true; H.seen = performance.now(); if (ent) c.globalAlpha = ss(0, 0.45, FX.S.enterT || 0);
      const quick = ent || !!g3E(M) || act1(m, M); if (!(A2.fresh(K, t, quick) && K.act === m.act)) { solve(FX, m, M, H, t); K.act = m.act; const rest = M.g3 && M.g3.end && M.g3.end.t > 5; if (!A2.live(c, K, MOD, S, ITEMS(), { whole: rest, quick, rate: M.g3 && M.g3.end ? 14 : m.stunT > 0 ? 24 : 40 }) && AF_ART.S.fails > (H.fails || 0)) { H.fails = AF_ART.S.fails; oops('draw ' + AF_ART.S.why, ''); } }
      shadow(c, S, X, Y, T); if (K.still) A2.still(c, K.still, S); else A2.laid(c, K, S); c.globalAlpha = a0; return true;
    } catch (e) { oops('body', e); return G0.drawBoss.apply(this, arguments); } }

  /* ================= the news of the fight ================= */
  const view = (FX, T, V) => { V.sx = FX.sx; V.sy = FX.sy; V.T = T; return V; }, VW = {};
  function happen(FX, M, m, H, t) { const A = H.air, g3 = M.g3, r = A.rnd; if (!g3) return; const E = g3.end;
    for (const f of g3.fx) { if (f.hd) continue; f.hd = 1; const x = f.x == null ? m.x : f.x, y = f.y == null ? m.y : f.y;
      if (f.kind === 'churn') A.erupt(x, y, 1.15, { stain: 4 });
      else if (f.kind === 'slamw') { H.row = { x, y, r0: f.r0, r1: f.r1, gaps: [[f.g1, 0.42], [f.g2, 0.40]], t0: t, n: 0 }; H.shake = 1; H.sandy = 0.8; A.mark('crater', x, y, 3.0, 9); A.crown(x, y, 2.6, 0.8); A.crown(x, y, 3.6, 0.95); A.chips(['clod', 'clod2', 'clod', 'shard2', 'nacre'], x, y, 30, { r: 1.8, v: 6, up: 6, s: 1.15, life: 2 }); A.puff('sand', x, y, 14, { r: 2, v: 4, s: 1.4, up: 1.2, life: 1.4, al: 0.6 }); A.puff('dusk', x, y, 8, { r: 2.4, v: 3, s: 1.2, up: 0.4, al: 0.4 }); }
      else if (f.kind === 'burst') { if (f.col === CYAN && f.r < 2) { A.chips(['shard', 'shard2', 'shard', 'nacre'], x, y, 24, { z: 1.1, r: 0.5, v: 4, up: 4.6, s: 1.2, life: 2.4 }); A.erupt(x, y, 0.9, { stain: 8 }); A.motes(x, y, 24, { z: 1, h: 1, v: 3.4, up: 1.2, life: 1.8 }); H.res = { x, y, z: 1.1, r: 4, t0: t }; } else if (f.r > 3) { A.motes(x, y, 40, { z: 2.6, r: 1.5, h: 2, v: 5, up: 1, life: 2, s: 1.3 }); H.res = { x, y, z: 2.6, r: 9, t0: t }; } }
      else if (f.kind === 'cry') { H.cryAt = t; H.kick = 1; } }
    if ((M.roar || 0) > 0.55 && H.roar0 <= 0.55) { H.cryAt = t; H.kick = 1; } H.roar0 = M.roar || 0;
    const le = M.echoes && M.echoes[M.echoes.length - 1]; if (le && le !== H.lastE) { H.lastE = le; if (m.act === 'echo' && m.actT > 0.5) { H.kick = 1; H.airR = t; H.shake = max(H.shake, 0.5); } }
    const dt = H.ht == null ? 0 : cl(t - H.ht, 0, 0.1); H.ht = t; if (dt <= 0) return; const lf = low() ? 0.4 : 1, every = (k, rate) => { H[k] = (H[k] || 0) + dt * rate * lf; let n = 0; while (H[k] > 1 && n < 6) { H[k]--; n++; } return n; }, P = g3.P, o = MOD.info; let n;
    /* it comes down on the sand: deaf, or dead */
    const hc = P.hc, down = (m.stunT > 0 || E) && hc < 1.95; if (down && !H.fell) { H.fell = 1; H.shake = 1; H.sandy = 0.7; A.mark('crater', m.x, m.y, 3.0, E ? 5 : 10); A.crown(m.x, m.y, 2.9, 0.9); A.chips(['clod', 'clod2', 'clod', 'nacre', 'shard2'], m.x, m.y, 26, { r: 2, v: 4.4, up: 5, s: 1.1, life: 1.9 }); A.puff('sand', m.x, m.y, 16, { r: 2.2, v: 3.2, s: 1.5, up: 0.9, life: 1.5, al: 0.62 }); } else if (!down && hc > 2.6) H.fell = 0;
    /* sand runs off it now and then; dust under it as it drifts */
    n = every('ni', m.act === 'enter' ? 26 : 1.6 + 14 * H.sandy); while (n--) { const a = r() * TAU, d = 1.2 + r() * 1.4; A.chips('clod2', m.x + cos(a) * d, m.y + sin(a) * d * 0.5, 1, { v: 0.3, up: 0.2, z: max(0.3, hc * (0.4 + r())), s: 0.40, life: 1.0 }); }
    if (m.act === 'enter' || (M.menace || 0) > 0.4) { n = every('nd', 12); while (n--) { const a = r() * TAU, d = 1.5 + r() * 1.6; A.puff('sand', m.x + cos(a) * d, m.y + sin(a) * d * 0.7, 1, { a, sp: 0.5, v: 1.6, s: 0.55, up: 0.3, al: 0.4, life: 1 }); if (r() < 0.4) A.motes(m.x + cos(a) * d, m.y + sin(a) * d * 0.7, 1, { a: a + PI, sp: 0.4, v: 0.8, up: 1.4, life: 1 }); } }
    /* a floor about to burst swells and trembles */
    for (const s of FX.S.tele) { if (s.orb === 'call' && !s.done) { n = every('nc' + floor(s.seed), 11); while (n--) { const a = r() * TAU, d = s.r * sqrt(r()) * 0.9; A.chips('clod2', s.x + cos(a) * d, s.y + sin(a) * d, 1, { v: 0.4, up: 1.3 + 1.4 * cl(s.age / s.t), s: 0.42, life: 0.7, z: 0.03 }); if (r() < 0.35) A.puff('dusk', s.x + cos(a) * d, s.y + sin(a) * d, 1, { s: 0.34, v: 0.4, up: 0.3, al: 0.45, life: 0.7 }); } }
      else if (s.orb === 'echo' && s.done && s.r1 < 17) { n = every('ne', 20); while (n--) { const a = r() * TAU, d = (s.r0 + s.r1) / 2; A.chips('clod2', s.x + cos(a) * d, s.y + sin(a) * d, 1, { a, sp: 0.6, v: 1.4, up: 2.0, s: 0.40, life: 0.8 }); if (r() < 0.5) A.motes(s.x + cos(a) * d, s.y + sin(a) * d, 1, { a, sp: 0.4, v: 1.4, up: 0.7, life: 0.8, s: 0.8 }); } } }
    for (const s of M.beams || []) { const ca = cos(s.a), sa = sin(s.a); if (!s.done) { n = every('nb', 24); while (n--) { const d = s.len * (0.15 + 0.85 * r()) * cl(s.age / s.t + 0.2), q = (r() - 0.5) * s.w; A.motes(s.x + ca * d - sa * q, s.y + sa * d + ca * q, 1, { a: s.a + PI, sp: 0.2, v: 2.4, up: 0.7, life: 0.8, s: 0.8 }); } } else { n = every('nb', 44); while (n--) { const d = s.len * r(), sd = r() < 0.5 ? 1 : -1, q = sd * s.w * (0.30 + 0.25 * r()); A.chips('clod2', s.x + ca * d - sa * q, s.y + sa * d + ca * q, 1, { a: s.a + sd * 1.3, sp: 0.6, v: 1.6, up: 2.4, s: 0.45, life: 0.7 }); if (r() < 0.3) A.puff('hum', s.x + ca * d, s.y + sa * d, 1, { s: 0.45, v: 0.5, up: 0.5, al: 0.35, life: 0.7 }); } if (every('nm', 5)) A.mark('gouge', s.x + ca * 1.5, s.y + sa * 1.5, s.len - 1.5, 1.7, s.a, { w: s.w * 1.3, al: 0.5 }); } }
    if (H.row) { const w = H.row, u = (t - w.t0) / 0.5; n = every('nr', 50); const d = lerp(w.r0, w.r1, ss(0, 1, u)); while (n--) { const a = r() * TAU; if (A2.inGap(w.gaps, a)) continue; A.chips(['clod2', 'clod'], w.x + cos(a) * d, w.y + sin(a) * d, 1, { a, sp: 0.7, v: 3, up: 3, s: 0.75, life: 1.2 }); if (r() < 0.4) A.puff('sand', w.x + cos(a) * d, w.y + sin(a) * d, 1, { a, s: 0.9, v: 1, al: 0.55 }); } if (u > 1.3 || u < 0) H.row = null; }
    if (m.stunT > 0 && hc < 2) { n = every('ns', 7); while (n--) { const a = r() * TAU; A.puff('sand', m.x + cos(a) * 2.4, m.y + sin(a) * 1.7, 1, { a, s: 0.7, v: 0.6, al: 0.45 }); A.chips('clod2', m.x + cos(a) * 2.2, m.y + sin(a) * 1.5, 1, { a, v: 1.2, up: 1.6, s: 0.5, life: 0.8 }); } }
    /* dead: its light leaves it, up out of the mouth and the wounds */
    if (E && o && E.t > 0.9 && E.t < 3.0) { n = every('nx', 34 * (1 - ss(2.2, 3, E.t))); while (n--) { const q = r() < 0.6 ? o.mouth : o.shell; A.motes(m.x + q[0] + (r() - 0.5) * 1.6, m.y + q[1] * GY, 1, { z: max(0.3, q[2]) + r(), v: 0.5, up: 2.2, life: 2.2, s: 1.2 }); } } }

  /* ================= on the ground ================= */
  const RL = [], RV = [], RR = [];
  /* dead and gone from the floor for a while: what it held goes back, a thing at a time (346a) */
  const gone = M => { const H = M.hdO, E = M.g3 && M.g3.end; return !!(H && E && (H.gone || E.t > 6 && (H.K.still || H.seen && performance.now() - H.seen > 1500)) && A2.back(H, MOD, ['nacre', 'crown', 'crest', 'ripple', ...((M.stones || []).some(h => h.obj && !h.obj.dead) ? [] : ['stone']), 'bone', 'shard', 'shard2', 'clod', 'clod2'], () => { warmed = null; })); };
  function overlay(c, FX, t0, T) { if (!on()) return G0.overlay.apply(this, arguments); const M = FX.mem, m = FX.m; if (!M || !m || gone(M)) return;
    try { const H = mine(M), A = H.air, E = M.g3 && M.g3.end, t = clock(M), V = view(FX, T, VW); A.now(t); happen(FX, M, m, H, t); A.ground(c, V, t);
      /* the hum it always gives off stands in the sand under it, faint, and dies away */
      if (!m.dead && !low()) for (const e of M.echoes || []) { const u = e.t / 1.7; if (u >= 1 || m.act === 'echo') continue; A2.crest(c, V, m.x, m.y, 1.2 + 4.2 * u, 0.62, 0.42 * sin(PI * min(1, u * 1.6 + 0.12)) * (1 - u), null, t, 'ripple'); }
      RL.length = RV.length = RR.length = 0; for (const s of FX.S.tele) { if (!s.geo) continue; if (!s.done) RL.push(s); else if (s.orb === 'echo' && s.r1 < 26) RR.push(s); } for (const s of M.beams || []) (s.done ? RV : RL).push(s);
      A2.reds(c, V, RL); if (RR.length || RV.length) { for (const s of RR) RV.push(s); A2.reds(c, V, RV, 1); } for (const s of RR) { const k = 1 - ss(FX.C.R - 1, FX.C.R + 3, s.r1); A2.crest(c, V, s.x, s.y, (s.r0 + s.r1) / 2, 1.0, k, null, t, 'ripple'); }
      if (H.row) { const w = H.row, u = (t - w.t0) / 0.5; if (u >= 0 && u < 1.3) A2.crest(c, V, w.x, w.y, lerp(w.r0 + 0.3, w.r1 - 0.2, ss(0, 1, u)), 1.15 + 0.35 * sin(PI * cl(u)), 1 - ss(0.95, 1.3, u), a => A2.inGap(w.gaps, a), t); }
      for (const s of FX.S.tele) if (s.orb === 'slam' && !s.done && s.gaps) for (const [a] of s.gaps) { const d = (s.r0 + s.r1) / 2; light(V.sx(s.x + cos(a) * d), V.sy(s.y + sin(a) * d), T * 1.4, CYAN, 0.16 + 0.08 * sin(t * 6)); }
      for (const h of M.stones || []) { const q = h.obj; if (!q || q.dead || !(q.lit > 0)) continue; const k = min(1, q.lit / 0.5); light(V.sx(q.x), V.sy(q.y), T * 1.9, CYAN, 0.34 * k, 0.7); if (!low()) { const u = (t * 0.8 + q.idx * 0.3) % 1; A2.crest(c, V, q.x, q.y, 0.9 + 1.3 * u, 0.42, 0.55 * k * sin(PI * u), null, t, 'ripple'); } }
      A2.lights(c);
    } catch (e) { oops('ground', e); } }

  /* ================= over everything ================= */
  const d2 = [0, 0], scr = (S, p, d) => { d[0] = S.X + p[0] * S.T; d[1] = S.Y + (p[1] * GY - p[2] * ZK) * S.T; return d; };
  function drawFx(c, FX, T, t0) { if (!on()) return G0.drawFx.apply(this, arguments); const M = FX.mem, m = FX.m; if (!M || !m || M.hdO && M.hdO.gone) return true;
    try { const H = mine(M), S = H.S, A = H.air, E = M.g3 && M.g3.end, t = clock(M), V = view(FX, T, VW), o = MOD.info, body = o && S.T && S.P && !H.K.off, lf = low(); if (body) { S.X = FX.sx(S.x); S.Y = FX.sy(S.y); S.T = T; }
      /* sand runs off it as it comes, and after it has struck */
      if (body && H.sandy > 0.3 || body && m.act === 'enter') { const k = m.act === 'enter' ? 1 - ss(1.4, 2.4, FX.S.enterT || 0) : cl((H.sandy - 0.3) * 2), hc = S.P.hc; for (let i = 0; i < (lf ? 3 : 8); i++) { const x = (hash(i * 3) - 0.5) * 4.6, z = hc - 1.2 + 1.6 * hash(i * 5), X = S.X + x * T, Y = S.Y + 0.2 * T; A2.pour(c, X, Y - max(0, z) * ZK * T, Y, T * (0.25 + 0.3 * hash(i * 7)), 0.5 * k * (0.6 + 0.4 * sin(t * 3 + i * 2)), t + hash(i) * 3, i); } }
      A.over(c, V, t);
      if (body) { const P = S.P, menace = M.menace || 0, roar = M.roar || 0, slump = M.slump || 0, live = 1 - (P.dead || 0); scr(S, o.mouth, d2); const mx = d2[0], my = d2[1];
        light(mx, my, T * (1.2 + 0.6 * roar), CYAN, (0.14 + 0.24 * menace + 0.35 * roar + 0.16 * slump) * (0.88 + 0.12 * sin(t * 5)) * live); scr(S, o.shell, d2); light(d2[0], d2[1], T * 1.7, CYAN, (0.08 + 0.10 * (P.pores || 0)) * live); if (menace > 0.05 || roar > 0.05) for (const e of o.eyes) { scr(S, e, d2); light(d2[0], d2[1], T * 0.62, CYAN, max(menace, roar) * (0.30 + 0.12 * sin(t * 13 + e[0] * 9)) * live); }
        /* the beam: a thread that gathers, then a bar of sound from the mouth, down onto the sand and along its lane */
        for (const s of M.beams || []) { const ca = cos(s.a), sa = sin(s.a), x0 = FX.sx(s.x + ca * 1.2), y0 = FX.sy(s.y + sa * 1.2), x1 = FX.sx(s.x + ca * s.len), y1 = FX.sy(s.y + sa * s.len), L = s.len - 1.2; 
          if (!s.done) { const u = cl(s.age / s.t); A2.hum(c, mx, my, x1, y1, T * (0.10 + 0.18 * u), 0.35 + 0.4 * u, t); A2.star(c, mx, my, T * (0.8 + 1.1 * u), 0.8 * u, t * 0.8); } else { const k = 1 - ss(s.t + (s.linger || 3) - 0.35, s.t + (s.linger || 3), s.age), on1 = ss(0, 0.12, s.age - s.t); A2.hum(c, x0, y0, x1, y1, T * s.w * 0.62, 0.85 * k * on1, t); A2.hum(c, mx, my, lerp(x0, x1, 0.55), lerp(y0, y1, 0.55), T * s.w * 0.42, 0.85 * k * on1, t + 0.31); A2.star(c, mx, my, T * 1.7, 0.6 * k, t * 1.4); light(x1, y1, T * 1.6, CYAN, 0.35 * k); } }
        /* a ring in the air off the mouth with each call; a cry's is greater */
        if (H.airR != null) { const u = (t - H.airR) / 0.7; if (u >= 0 && u < 1) A2.ring(c, mx, my, T * 4.6 * (0.10 + 0.80 * eo(u)), 0.8 * (1 - u)); else H.airR = null; }
        if (H.cryAt != null) { const u = (t - H.cryAt) / 1.1; if (u >= 0 && u < 1) { A2.ring(c, mx, my, T * 8.0 * (0.06 + 0.86 * eo(u)), 0.95 * (1 - u)); light(mx, my, T * 3.2, CYAN, 0.35 * (1 - u)); } else H.cryAt = null; }
        if (E && E.t > 0.85 && E.t < 2.8) { const u = (E.t - 0.85) / 1.95; A2.ring(c, mx, my, T * 9.5 * (0.05 + 0.88 * u), 0.7 * (1 - u)); scr(S, o.shell, d2); A2.rays(c, d2[0], d2[1], T * 3.4, 0.60 * sin(PI * cl(u * 1.1)), 1, T * 4.4); }
        /* deaf: three sparks of its own wander over it */
        if ((m.stunT > 0 || slump > 0.5) && !E) { scr(S, o.top, d2); for (let i = 0; i < 3; i++) { const a = t * 3 + i * TAU / 3; light(d2[0] + cos(a) * T * 1.6, d2[1] - T * 0.9 + sin(a) * T * 0.4, T * 0.34, CYH, 0.9); } } }
      if (H.res) { const q = H.res, u = (t - q.t0) / 0.8; if (u >= 0 && u < 1) A2.ring(c, FX.sx(q.x), FX.sy(q.y) - q.z * ZK * T, T * q.r * (0.08 + 0.84 * eo(u)), 1 - u); else H.res = null; }
      A2.lights(c); return true;
    } catch (e) { oops('upper', e); return true; } }

  /* ================= the echo stones: a slab of basalt with an ammonite in its face; pieces of the shell ================= */
  PIC.nacre = () => A2.tumble('nacre', 0.5, G => { for (const g of [1, -1]) G.sheet((u, v) => { const x = (u - 0.5) * 0.36 * (1 - 0.3 * v), y = (v - 0.5) * 0.30; return [x + 0.03 * sin(v * 9), y + 0.03 * sin(u * 8 + 1), 0.12 * cos(x * 5) * cos(y * 5) - 0.09 + g * 0.018]; }, 6, 5, OK.M.FOSS + 0.2, { out: [0, 0, g] }); });
  PIC.stone = () => A2.piece('stone', (() => { let g = null, sd = null; return (q, ph, fr) => { g = g || A2.P1(G => { const F = OK.M.FOSS, out = [[-0.88, 0], [-0.90, 0.55], [-0.80, 1.25], [-0.62, 1.72], [-0.34, 2.14], [-0.06, 2.06], [0.20, 2.20], [0.44, 1.98], [0.66, 1.52], [0.86, 1.02], [0.80, 0.5], [0.88, 0]], N = out.length - 1, at = u => { const f = u * N, i = min(N - 1, floor(f)), t = f - i; return [lerp(out[i][0], out[i + 1][0], t), lerp(out[i][1], out[i + 1][1], t)]; };
        for (const s of [1, -1]) G.sheet((u, v) => { const p = at(u), k = pow(v, 0.8), d = 0.30 * (1 - pow(v, 7) * 0.45) * (1 + 0.10 * sin(u * 17 + v * 5) + 0.06 * sin(u * 41)); return [p[0] * k, s * d, 0.95 + (p[1] - 0.95) * k]; }, 44, 9, F, { out: [0, s, 0], a: u => u, e: (u, v) => v, x: (u, v) => ss(0.85, 1, v) }); G.sheet((u, v) => { const p = at(u); return [p[0], lerp(-0.165, 0.165, v) * (1 + 0.3 * sin(u * 23)), p[1]]; }, 44, 3, F, { out: p => [p[0], 0, p[2] - 0.6], x: () => 0.7, a: u => u, e: (u, v) => v });
        /* the fossil: a ribbed coil lying in a hollow of the face */
        { const P = [], TH = 3.4 * TAU; for (let i = 0; i <= 110; i++) { const a = i / 110 * TH, r = 0.05 * Math.exp(0.118 * a); P.push([-0.02 + cos(a) * r, 0.30, 1.12 + sin(a) * r]); } G.wire(P, u => 0.014 + 0.110 * Math.exp((u - 1) * 2.4) * (1 + 0.10 * sin(u * 190)), F + 0.1, 8, { up: [0, 1, 0], flat: 0.9 }); }
        for (let i = 0; i < 9; i++) { const a = i * 2.4, d = 0.95 + 0.4 * hash(i * 3), s = 0.10 + 0.13 * hash(i * 5); G.B.m(DUN_SARRUKH.M.ROCK + 0.2); G.B.rock([d * cos(a), d * sin(a) * 0.8, s * 0.25], [s * 1.25, s, s * 0.8], i + 20, { sub: 1, flat: true }); }
      }); sd = sd || A2.P1(G => {
        G.sheet((u, v) => { const a = v * TAU, r = 1.6 * u * (1 + 0.10 * sin(a * 3 + 1) + 0.06 * sin(a * 7)); return [cos(a) * r, sin(a) * r * 0.8, 0.30 * pow(1 - u, 1.4) + 0.10 * (1 - u) * sin(a * 5 + u * 7) + 0.18 * sin(PI * u) - 0.05 * u]; }, 8, 26, DUN_SARRUKH.M.SAND + 0.1, { out: [0, 0, 1], cv: true, a: () => 1, e: (u, v) => v, x: u => u }); });
    return [{ g, f: [fr > 2 ? 1 : 0.10, (fr % 3) / 2, 0, 0, 0, 0, 0, 0] }, { g: sd, tint: A2.tint(), f: [0, 0, 0, 0, 0, 0, 0, 0] }]; }; })(), { h: 3, frames: 6 });
  function drawStone(c, FX, o, X, Y, T, t) { if (!on()) return G0.drawStone.apply(this, arguments); const p = PIC.stone(), lit = o.lit > 0; if (FX.mem.hdO && FX.mem.hdO.gone) { AF_ART.draw(c, p, X, Y, T, 0, 1); return true; } if (!p.ready) { A2.shade(c, X, Y, T, 0.4); return true; } o.hdl = to(o.hdl || 0, lit ? 1 : 0, 0.12); const ck = min(2, floor((1 - o.hp / o.maxhp) * 3)), k = o.hdl * (0.82 + 0.18 * sin(t * 5 + o.idx)); if (o.hdk != null && ck > o.hdk) { const A = mine(FX.mem).air; A.chips(['shard', 'shard2'], o.x, o.y, 8, { z: 1.2, v: 2.4, up: 2.4, s: 0.9, life: 1.6 }); A.motes(o.x, o.y, 6, { z: 1 }); } o.hdk = ck;
    A2.shade(c, X + T * 0.42, Y + T * 0.08, T * 1.45, 0.42, 0.40); c.save(); c.translate(X, Y); if (o.flash > 0) c.rotate(0.03 * sin(t * 60)); c.scale(o.idx % 2 ? -1 : 1, 1); AF_ART.draw(c, p, 0, 0, T, ck, 1); if (k > 0.03) AF_ART.draw(c, p, 0, 0, T, ck + 3, k); if (o.flash > 0) { c.globalCompositeOperation = 'lighter'; AF_ART.draw(c, p, 0, 0, T, ck, 0.5); } c.restore(); if (k > 0.05) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.34 * k; A2.cel(c, A2.PAINT.light(0), X - T * 1.6, Y - T * 2.5, T * 3.2, T * 3.2); c.restore(); }
    if (lit) A2.word(c, 1, X, Y - T * 2.75, T); return true; }

  function init(FX) { if (FX.mem) FX.mem.hdO = null; const r = G0.init.apply(this, arguments); if (HD.on('dunes')) DUN_SARRUKH_PLAY.flecks(FX); return r; }
  Object.assign(O, { preload: (f => P => (on() || !f ? [] : f(P)))(ONEIRA_GL.preload) /* vNEXT: as 346b */, on: () => on() || G0.on(), fx: () => on() || G0.fx(), mark, init, drawBoss, overlay, drawFx, drawStone });
  const WARM = ['clod', 'clod2', 'shard', 'shard2', 'nacre', 'bone', 'crown', 'crest', 'ripple', 'stone'];
  function jobs(x) { if (x.stage !== 5) return []; bad = 0; A2.land(1); const J = [() => { AF_ART.ready('dunboss1'); }], st1 = DUN_SARRUKH_PLAY.stepOf(MOD); for (let i = 0; i < 46; i++) J.push(st1); J.push(...A2.sheet(true, 1), ...A2.warm(WARM), () => { MOD.build(); AF_ART.ready('dunboss1', true); for (const p of MOD.parts) AF_ART.sendMesh(p.g); }, () => { warmed = { w: 0, h: 0 }; A2.first(warmed, MOD, ITEMS(), WARM); }); return J; }
  HD.use('dunes', 'oneira', { jobs, leave() { MOD.free(); A2.clear(); A2.unstill(); warmed = null; } });
  return { on, mine, jobs, get bad() { return bad; } };
})();
if (typeof window !== 'undefined') window.DUN_ONEIRA_PLAY = DUN_ONEIRA_PLAY;
