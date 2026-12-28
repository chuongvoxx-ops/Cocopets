/* ---------- HD (v667) · THE NINTH TIDE: how Abaddon moves in it (the film: no picture here) ----------
   The rules (20g2: every blow, its place, moment and strength, CFG.tide9) know nothing of this file: it only says how it is SEEN. One shot from the first moment to the last: the eye never leaves him,
   and he is never in one place in one frame and somewhere else in the next: every number here is a track, and each track is smooth.
     0      he sinks, gathers himself, then climbs, his claws opening; night runs out over the land, a sea wells up under him
     0.8    THE HOLLOW MOON      a ring of light is drawn behind him and fills: the moon he makes. Rock breaks through the water
     1.7    THE SEA RISES        his claws lift; the sea goes up in two falls that climb, and runs round him in rings
     2.9    THE TIDE DRAWN IN    he leans over it, his claws close to a ring (the sheet's third form); rings, falls and light are drawn into his heart; the moon goes black
     3.55   a held breath: one point of light
     3.95   THE NINTH TIDE       it opens (the blow): the sea stands up all round and runs out
     4.7    it falls back as rain; the light goes down to the pet; he comes home; 5.6 the fight has him again, 6.9 the last of the water is gone
   begin(o) -> F; F.at(t, dt) -> fr { P (his pose), k (his size), up (how high), home (0 at his place in the stage .. 1 in the fight), moon, dark, rings, fall, pull, hush, blow ... } ---------- */
var ABADDON_FILM = (() => {
  if (typeof SAMAEL_FILM === 'undefined' || !SAMAEL_FILM || typeof HDAB === 'undefined' || !HDAB) return null;
  const { track, ss, bump, mix, cl } = SAMAEL_FILM, { sin, cos, min, max, PI } = Math;
  const B = { night: 0.05, moon: 0.55, rise: 1.7, pull: 2.9, hush: 3.55, blow: 3.95, rel: 4.7, end: 5.6, cool: 6.9 };
  /* [when, how much]: between two of them it eases; what must be quick has them close together */
  const J = {
    home: [[0, 1], [0.95, 0], [4.75, 0], [5.58, 1], [7, 1]], k: [[0, 1], [0.9, 0.90], [2.0, 0.96], [2.9, 0.98], [3.60, 1.10], [3.94, 1.12], [4.06, 0.90], [4.7, 0.96], [7, 1]],
    up: [[0, 0], [0.22, -0.20], [1.05, 0.30], [2.2, 0.45], [2.9, 0.40], [3.55, 0.10], [3.94, 0.02], [4.14, 0.95], [4.7, 0.70], [5.4, 0.2], [7, 0.2]],
    spread: [[0, 0], [0.24, -0.25], [0.85, 0.95], [1.7, 0.72], [2.5, 1.05], [2.95, 0.9], [3.5, 0.10], [3.93, 0.0], [4.06, 1.35], [4.6, 1.0], [5.4, 0.1], [7, 0]], align: [[0, 0], [2.75, 0], [3.45, 0.95], [3.94, 1], [4.05, 0], [7, 0]],
    raise: [[0, 0], [0.22, -0.30], [0.85, 0.42], [1.7, 0.10], [2.3, 0.72], [2.8, 0.80], [3.4, 0.10], [3.93, 0.06], [4.05, 0.95], [4.6, 0.6], [5.3, 0.05], [7, 0]], swing: [[0, 0], [0.24, -0.25], [0.8, 0.10], [1.8, 0.20], [2.8, -0.05], [3.5, 0.35], [3.93, 0.45], [4.05, -0.35], [4.7, 0.0], [7, 0]],
    claw: [[0, 0], [0.24, 0.35], [0.80, -0.55], [1.6, -0.20], [2.4, -0.60], [2.9, -0.40], [3.5, 0.25], [3.93, 0.40], [4.04, -0.95], [4.7, -0.55], [5.4, 0], [7, 0]], ext: [[0, 0.2], [0.85, 0.70], [2.4, 0.95], [3.4, 0.45], [3.93, 0.30], [4.05, 1.15], [4.7, 0.8], [5.5, 0.2], [7, 0.2]], pinch: [[0, 0], [0.8, 0.5], [1.7, 0.1], [2.5, 0.55], [3.4, -0.3], [3.93, -0.45], [4.05, 0.9], [4.8, 0.3], [5.5, 0], [7, 0]],
    pitch: [[0, 0], [0.24, 0.12], [0.85, -0.12], [1.8, 0.0], [2.6, -0.10], [3.4, 0.13], [3.93, 0.16], [4.05, -0.20], [4.7, -0.05], [5.4, 0], [7, 0]], ring: [[0, 1], [0.8, 3.0], [2.0, 2.0], [2.9, 4], [3.5, 9], [3.60, 10], [3.90, 1.5], [4.0, 12], [4.7, 4], [5.5, 1], [7, 1]], heart: [[0, 1], [0.7, 0.55], [1.6, 1.4], [2.9, 1.7], [3.5, 2.3], [3.93, 2.4], [4.0, 2.8], [4.7, 1.4], [5.5, 0.9], [7, 0.8]],
    glow: [[0, 0.2], [0.8, 0.55], [2.4, 0.5], [3.4, 0.9], [3.70, 0.55], [3.94, 0.6], [4.0, 1], [4.8, 0.5], [5.5, 0], [7, 0]], ten: [[0, 0], [1.6, 0], [2.4, 0.75], [2.9, 0.65], [3.5, -0.2], [3.93, -0.3], [4.08, 0.95], [4.8, 0.35], [5.5, 0], [7, 0]], eye: [[0, 1], [0.8, 1.5], [2.9, 1.3], [3.5, 2.2], [3.94, 1.2], [4.0, 3], [4.8, 1.4], [5.5, 1], [7, 1]],
    /* the stage */ night: [[0, 0], [0.75, 1], [4.75, 1], [5.85, 0], [7, 0]], sea: [[0, 0], [0.10, 0.4], [0.55, 5], [1.15, 18], [4.9, 18], [5.65, 4.0], [6.5, 2.0], [6.9, 0], [7, 0]], moon: [[0, 0], [0.50, 0], [0.85, 0.22], [1.75, 1], [7, 1]], moonA: [[0, 0], [0.45, 0], [0.6, 1], [4.8, 1], [5.7, 0], [7, 0]], dark: [[0, 0], [2.95, 0], [3.60, 0.92], [3.93, 1], [3.98, 0], [7, 0]], blaze: [[0, 0], [1.6, 0.35], [2.9, 0.25], [3.9, 0], [3.98, 0.9], [4.35, 0.5], [5.6, 0.2], [7, 0]],
    rock: [[0, 0], [0.60, 0], [1.65, 1], [4.30, 1], [5.5, 0], [7, 0]], fall: [[0, 0], [1.55, 0], [2.35, 1], [3.05, 1], [3.55, 0], [7, 0]], rings: [[0, 0], [1.85, 0], [2.75, 1], [7, 1]], pull: [[0, 0], [2.85, 0], [3.58, 1], [3.95, 1], [7, 1]], storm: [[0, 0], [1.0, 0.15], [2.9, 0.5], [3.6, 1], [3.95, 1], [4.8, 0.5], [6, 0.1], [7, 0]], light: [[0, 0], [0.7, 0.35], [1.7, 1], [2.9, 0.9], [3.6, 0.14], [3.93, 0.07], [3.98, 1.9], [4.7, 1.05], [6.0, 0.4], [7, 0]] };
  const T = {}; for (const k in J) T[k] = track(J[k]);
  /* o.from: the pose the fight left him in (a function: it goes on breathing), calm: less sway */
  function begin(o) { const fr = { t: 0, P: null }, q = o.calm ? 0.5 : 1, ks = Object.keys(T);
    fr.at = (t, dt) => { fr.t = t; for (const k of ks) fr[k] = T[k](t); const A = o.from ? o.from() : null, w = max(1 - ss(0, 0.40, t), ss(5.05, 5.55, t)), at = (A && A.t != null ? A.t : t + 3), I = ABADDON_GL.idlePose(3, at), sw = 1 - 0.85 * ss(2.9, 3.5, t) * (1 - ss(3.95, 4.3, t)), P = Object.assign(I, { k: 3, t: at, open: 1, fold: 0, spread: fr.spread + 0.05 * sin(t * 1.7) * sw * q, align: fr.align, ringK: fr.ring, heart: fr.heart + 0.12 * sin(t * 5.2) * sw, glow: fr.glow, ringGlow: 0.4 + 0.6 * fr.glow, eye: fr.eye, tenUp: fr.ten, tenK: 0.8 * ss(1.7, 2.4, t) * (1 - ss(3.5, 3.6, t)), pitch: fr.pitch, yaw: 0.05 * sin(t * 0.9) * sw * q, bank: 0.035 * sin(t * 1.25 + 0.6) * sw * q, lift: 0.18 * sin(t * 1.9) * sw * q, live: 0.55 * sw + 0.1, seam: 0.8 * fr.pull * (1 - ss(3.95, 4.1, t)), dark: 0, stagger: 0,
        arm: [0, 1].map(i => { const l = i * 0.09, s = 0.06 * sin(t * 1.6 + i * 1.9) * sw; return { swing: T.swing(max(0, t - l)) + s, raise: T.raise(max(0, t - l)) + s, ext: T.ext(t), claw: T.claw(max(0, t - l * 0.6)) + s * 0.6, pinch: T.pinch(t), edge: 1.2 * fr.glow, bend: 0.25 * fr.pull * (1 - ss(3.95, 4.1, t)) }; }) });
      /* a shiver while it holds */ const sv = bump(t, 3.45, 3.8, 3.92, 3.95) * q; P.bank += 0.010 * sin(t * 83) * sv; P.pitch += 0.008 * sin(t * 71) * sv;
      if (A && w > 0.001) { for (const n of ['open', 'fold', 'spread', 'align', 'ringK', 'heart', 'glow', 'ringGlow', 'eye', 'tenUp', 'tenK', 'pitch', 'yaw', 'bank', 'lift', 'live', 'seam', 'dark']) P[n] = mix(P[n] || 0, A[n] == null ? (n === 'live' ? 1 : 0) : A[n], w); if (A.arm) for (let i = 0; i < 2; i++) for (const n of ['swing', 'raise', 'ext', 'claw', 'edge', 'pinch', 'bend']) P.arm[i][n] = mix(P.arm[i][n] || 0, (A.arm[i] && A.arm[i][n]) || 0, w); }
      fr.P = P; fr.hush = bump(t, B.hush - 0.05, B.hush + 0.12, B.blow - 0.02, B.blow); fr.over = t - B.blow; return fr; }; return fr; }
  return { begin, B, T, track, ss, bump, mix, cl };
})();
if (typeof window !== 'undefined') window.ABADDON_FILM = ABADDON_FILM;
