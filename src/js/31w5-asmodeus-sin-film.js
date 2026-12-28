/* ---------- HD (v667) · THE SEVENTH SIN: how Asmodeus and the eye move in it (the film: no picture here) ----------
   One take: nothing is cut. The eye sinks from the land's own height to the water's, comes nearer, draws back for the blows and climbs again as it ends; every value is a curve without a corner.
   The rules (20g5: every blow, its place, moment and strength, UT) know nothing of this file: it only says how it is SEEN.
     I    0     THE SEVEN SEALS       night comes over the land, which turns to dark water; a blood moon climbs; Asmodeus grows and its seven blades light one by one
     II   2.2   THE SCARLET CATHEDRAL black glass and gold rise out of the water round it; a rose of seven petals is hung before the moon; the tails arch like a vault
     III  4.4   THE FORBIDDEN BLOOM   its cage opens, the Crucible climbs over its crown, seven petals of crystal open round it
     IV   6.4   THE SEVENTH STING     six blades fall one after the other, each lights a petal of the rose; 9.1 all seven
     V    9.6   THE CRIMSON TESTAMENT a black sun slides over the moon; 10.05 everything is drawn into the heart; silence; 10.45 it breaks, the sign burns in the moon
     VI   11.0  THE LAST WHISPER      petals and embers fall; it bows and goes; the land comes back; 14.3
   begin(o) -> F; F.at(t, dt, G) -> fr { P (its pose), k, el, yaw, px, py (where its feet stand, of the screen), ... } ---------- */
var ASMODEUS_FILM = (() => {
  if (typeof HDAS === 'undefined' || !HDAS) return null;
  const { sin, cos, min, max, abs, PI, sqrt } = Math, TAU = PI * 2, cl = u => (u < 0 ? 0 : u > 1 ? 1 : u), mix = (a, b, u) => a + (b - a) * u, ss = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); }, bump = (t, a, b, c, d) => ss(a, b, t) * (1 - ss(c, d, t));
  /* a curve through its keys [t, v]: smooth everywhere, never past a key's own value */
  function track(K) { const n = K.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((K[i + 1][1] - K[i][1]) / (K[i + 1][0] - K[i][0])); for (let i = 0; i < n; i++) m.push(i === 0 || i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i])); return t => { if (t <= K[0][0]) return K[0][1]; if (t >= K[n - 1][0]) return K[n - 1][1]; let i = 0; while (t > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], u = (t - K[i][0]) / h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * K[i][1] + (u3 - 2 * u2 + u) * h * m[i] + (3 * u2 - 2 * u3) * K[i + 1][1] + (u3 - u2) * h * m[i + 1]; }; }
  const J = {
    /* how near: 0 as in the fight, 1 the stage's own size */ k: [[0, 0], [0.25, 0.02], [1.9, 0.94], [2.6, 0.98], [4.2, 1.02], [5.9, 1.10], [6.5, 1.06], [6.9, 0.96], [9.1, 0.97], [9.6, 1.02], [10.40, 1.14], [10.62, 1.0], [11.4, 0.98], [13.4, 0.86], [14.3, 0.84]],
    /* how low the eye is */ low: [[0, 0], [0.2, 0.02], [2.0, 0.94], [3.2, 1], [11.0, 1], [13.4, 0.80], [14.3, 0.74]],
    /* it turns: 0 toward the eye; a sway under it all */ turn: [[0, 0], [1.2, 0.30], [2.4, 0.22], [3.6, -0.26], [4.8, -0.10], [6.0, 0.12], [6.7, 0.05], [9.4, 0], [10.4, 0.0], [11.4, 0.10], [13.4, -0.14], [14.3, -0.16]],
    arm: [[0, 0.1], [0.9, 0.75], [2.1, 0.55], [2.7, 0.35], [3.5, 1], [4.3, 1], [4.9, 0.35], [5.7, 0.95], [6.3, 0.9], [6.7, 0.30], [9.0, 0.55], [9.3, 0.15], [10.0, 0.35], [10.38, 0.15], [10.56, 1], [11.0, 1], [11.9, 0.30], [13.4, 0.05]],
    reach: [[0, 0], [4.4, 0], [4.9, 0.65], [5.6, 0.1], [6.6, 0.2], [9.05, 0.15], [9.2, 0.8], [9.6, 0.1], [10.0, 0.75], [10.38, 0.95], [10.52, 0], [12.0, 0.25], [13.4, 0.4]],
    head: [[0, 0], [0.7, 0.16], [2.0, -0.10], [3.6, -0.34], [4.8, -0.28], [5.8, -0.36], [6.6, 0.12], [9.0, 0.02], [9.15, 0.26], [9.6, 0.05], [10.36, 0.36], [10.55, -0.45], [11.1, -0.30], [12.1, 0.30], [13.4, 0.62]],
    crouch: [[0, 0], [0.35, 0.45], [1.3, 0.05], [2.2, 0.20], [3.0, 0], [4.4, 0.12], [5.3, 0], [6.6, 0.28], [8.7, 0.22], [8.95, 0.05], [9.12, 0.55], [9.6, 0.1], [10.36, 0.85], [10.55, 0], [11.2, 0.05], [12.6, 0.40], [13.4, 0.75]],
    rear: [[0, 0], [0.5, 0.05], [1.6, 0.75], [2.2, 0.45], [3.4, 0.95], [4.4, 0.7], [5.6, 1], [6.5, 0.25], [8.6, 0.30], [8.98, 0.85], [9.14, 0.1], [9.7, 0.35], [10.36, 0], [10.58, 1], [11.2, 0.8], [12.4, 0.1], [13.4, 0]],
    twist: [[0, 0], [1.0, 0.10], [2.4, -0.06], [3.8, 0.06], [5.2, -0.05], [6.4, 0], [13.4, 0]], claw: [[0, 0.1], [0.5, 0.7], [1.6, 0], [4.7, 0.8], [5.4, 0.1], [9.0, 0.2], [10.0, 0.6], [10.38, 1], [10.54, 0], [13.4, 0.3]] };
  const T = {}; for (const k in J) T[k] = track(J[k]); const D = { diss: 11.55, gone: 13.3, end: 14.3 };
  /* o: { yaw (as it stood), P (its pose then), k (its form), calm, UT, seed } */
  function begin(o) { const U = o.UT, MV = ASMODEUS_MOVES, store = {}, fr = { P: null, k: 0, el: 0.62, t: 0, yaw: o.yaw || 0, look: 0, tw: 0, ln: 0 }, P0 = o.P || {}, q = o.calm ? 0.55 : 1; let ph = P0.t || 0, tw = 0, vt = 0, ln = 0, vl = 0;
    let y0 = o.yaw || 0; { let d = PI / 2 - y0; d = ((d + PI) % TAU + TAU) % TAU - PI; y0 = PI / 2 - d; }
    /* it goes on from the pose the fight left it in */ store.pz = null;
    /* G: { aims: [{ i, A, dx }] (each blow's tail, its mark in tail space, how far to the side), ctr } */
    fr.at = (t, dt, G) => { const d = min(0.1, max(0, dt || 0)); fr.t = t; ph += d; fr.k = T.k(t); fr.el = mix(0.62, 0.20, T.low(t)); fr.yaw = mix(y0, PI / 2, ss(0.05, 1.7, t)) + (T.turn(t) + 0.035 * sin(t * 0.9)) * q;
      const tg = MV.ultPose(t, G); let st = 0, kick = 0; for (let i = 0; i < 6; i++) { const u = t - U.s[i], a = G && G.aims[i]; if (!a) continue; const w = bump(u, -0.20, -0.02, 0.06, 0.32), c = bump(u, -0.34, -0.20, -0.18, -0.04); st += w * a.dx - 0.55 * c * a.dx; kick += w; }
      tg.arm = T.arm(t); tg.reach = T.reach(t); tg.head = T.head(t) + 0.10 * kick; tg.crouch = T.crouch(t) + 0.18 * kick; tg.rear = T.rear(t); tg.claw = T.claw(t); tg.twist = T.twist(t); tg.look = -0.22 * st; tg.tilt = 0.08 * sin(t * 0.8) * (1 - ss(6, 7, t)) + 0.05 * st; tg.pitch = 0.05 * kick - 0.05 * bump(t, U.det, U.det + 0.06, U.det + 0.2, U.p6); tg.live = 0.55; tg.lash = 1; tg.spread = 0.35 * ss(0.2, 1.6, t) * (1 - ss(U.p6, U.len, t)); tg.raise = 0.55 * bump(t, 6.3, 6.8, 8.6, 9.0) + 0.5 * bump(t, 0.6, 1.4, 2.2, 3.0); tg.crown = 0.9 * bump(t, U.det, U.det + 0.10, 11.2, 12.2) + 0.45 * bump(t, 4.8, 5.8, 6.3, 6.8);
      tg.conv = 0.95 * bump(t, U.col - 0.05, U.col + 0.28, U.det - 0.03, U.det + 0.08); tg.cath = bump(t, U.p2, 3.5, 4.7, 5.6); tg.open = bump(t, 4.2, 5.0, 9.9, U.det); tg.heartUp = bump(t, 4.35, 5.35, 11.2, 12.2); tg.bloom = bump(t, 4.7, 6.1, U.col + 0.02, U.det - 0.04) + 1.0 * bump(t, U.det, U.det + 0.12, 11.3, 12.1); tg.core = 0.9 + 0.9 * ss(0.3, 2, t) + 0.7 * ss(4.4, 5.4, t) + 1.1 * bump(t, U.col, U.det - 0.05, U.det + 0.6, 11.6) - 1.9 * ss(11.4, 13, t) + 0.22 * sin(t * 6.2);
      tg.eye = 1 + ss(0.3, 1.2, t) + 0.8 * bump(t, U.det, U.det + 0.08, 11.2, 12) - 1.4 * ss(12, 13.2, t); tg.seq = 7 * ss(0.25, 2.0, t) * (1 - ss(11.4, 12.8, t)); tg.bladeHeat = 0.35 * ss(0.4, 2, t) * (1 - ss(11, 12.4, t)) + 0.5 * bump(t, 6.3, 6.8, 9.1, 9.5) + 0.7 * bump(t, U.det, U.det + 0.06, 10.8, 11.4); tg.glow = 0.12 + 0.18 * ss(4.6, 5.8, t) + 0.35 * bump(t, U.det, U.det + 0.05, 10.8, 11.3) - 0.25 * ss(11.4, 12.6, t);
      /* the weight of a blow goes through the body: a loose spring of its own for the lean and the turn at the waist */ { const n = max(1, Math.ceil(d / 0.017)), h = d / n; for (let i = 0; i < n; i++) { vt += ((-0.26 * st - tw) * 90 - 9.5 * vt) * h; tw += vt * h; vl += ((0.16 * abs(st) + 0.10 * kick - ln) * 80 - 9 * vl) * h; ln += vl * h; } }
      const S = tg.strikes, pz = MV.easePose(store, tg, d); pz.strikes = S; const P = Object.assign(ASMODEUS_GL.idlePose(o.k || 3, ph), pz, { k: o.k || 3, t: ph, yaw: fr.yaw, mv: 0, run: 0, ph: P0.ph || 0, dis: t > D.diss ? ss(D.diss, D.gone, t) : 0, asm: 1, wheel: 0.30 + 0.7 * ss(1.5, 3.5, t) }); P.twist = (P.twist || 0) + tw * q; P.lean = (P.lean || 0) + ln * q; P._film = 1; fr.P = P; fr.kick = kick; fr.st = st; return fr; }; return fr; }
  return { begin, T, D, track, ss, bump, mix, cl };
})();
if (typeof window !== 'undefined') window.ASMODEUS_FILM = ASMODEUS_FILM;
