/* ---------- HD (v667) · EDEN REBORN: how Gabriel and the Oracle move in it (the film: no picture here) ----------
   The user's word (Dec 28): one flowing piece, no cuts, no close picture of her. So there is ONE figure on ONE stage from the first moment to the last; the sheet's six pictures are places it passes through.
   The rules (20g7b: every blow, its place, moment and strength, UT) know nothing of this file: it only says how it is SEEN.
     0     THE PRAYER     the phoenix sinks, draws its wings in round its heart and bows; she strains at her chains; light gathers
     3.05  THE HEART OPENS  the chains break; its wings are thrown wide, it calls; she rises out of the heart, growing, her arms opening
     4.2   EDEN           roses open at the water; behind them, slowly, the garden comes up; they climb together before its gate; she folds her hands
     8.6   THE HARVEST    a heart of threads is woven round her: 9.85 the wave, 10.2 the marks, 11.0 a breath (her arms cross, its wings close about her), 11.35 all of it opens, 11.7 the light goes down to the pets
     11.8  BENEDICTION    she sinks back into the heart, its wings spread low over them; 13.0 it calls; 13.1 it goes to petals and the garden with it; 14.2
   Every value runs along one smooth line (no line starts anew in the middle), and the solver's springs (02f8, 31u1) lie under them.
   begin(o) -> F; F.at(t, dt) -> fr { S (its pose), k (its size), up (how high, its units), lift (how high it holds its wings), el (how far the eye looks down), gr (how much she has grown), eye, white } ---------- */
var GABRIEL_FILM = (() => {
  if (typeof SAMAEL_FILM === 'undefined' || !SAMAEL_FILM || typeof HDGB === 'undefined' || !HDGB) return null;
  const { track, ss, bump, mix, cl } = SAMAEL_FILM, { sin, cos, min, max, PI } = Math;
  const B = { snap: 3.05, bloom: 4.2, eden: 4.6, gate: 7.0, harv: 8.6, wave: 9.85, det: 10.2, hush: 11.0, open: 11.35, last: 11.7, home: 11.8, cry: 13.0, diss: 13.1, end: 14.2, cool: 16.4 };
  const J = {
    /* the phoenix */
    wing: [[0, 0.80], [0.55, 0.94], [1.6, 0.46], [2.6, 0.26], [3.02, 0.22], [3.55, 1], [6.0, 0.94], [8.6, 1], [9.45, 0.84], [9.95, 1], [11.05, 0.70], [11.30, 0.64], [11.60, 1], [13.0, 0.96], [14.2, 1], [15, 1]],
    lift: [[0, 0], [2.9, 0], [3.9, 0.42], [6.2, 0.14], [8.4, 0.34], [9.35, 0.16], [10.0, 0.62], [11.2, 0.22], [11.65, 0.78], [12.7, 0.20], [13.2, 0.12], [14.2, 0.60], [15, 0.6]],
    beat: [[0, 0.50], [0.9, 0.24], [1.7, 0.06], [3.0, 0.02], [3.35, 0.95], [4.8, 0.66], [6.8, 0.50], [8.6, 0.42], [9.95, 0.72], [11.1, 0.12], [11.55, 0.90], [12.7, 0.50], [13.3, 0.62], [14.2, 0.95], [15, 0.95]],
    up: [[0, 0], [0.55, 0.16], [1.9, -0.30], [2.95, -0.38], [3.6, 0.34], [4.9, 0.62], [7.2, 1.10], [8.7, 0.95], [9.95, 1.15], [11.2, 0.80], [11.65, 1.10], [12.9, 0.42], [13.3, 0.42], [14.2, 1.35], [15, 1.5]],
    k: [[0, 0.98], [1.7, 1.05], [2.95, 1.09], [3.7, 1.0], [5.2, 0.97], [7.4, 0.90], [8.8, 0.92], [10.0, 0.99], [11.2, 1.05], [11.7, 0.99], [13.0, 1.02], [14.2, 1.05], [15, 1.05]],
    el: [[0, 0.40], [2.9, 0.33], [5.0, 0.24], [7.4, 0.22], [9.9, 0.20], [11.3, 0.19], [12.8, 0.30], [14.2, 0.34], [15, 0.34]],
    glow: [[0, 0.15], [1.4, 0.55], [2.95, 1], [3.7, 0.55], [5.2, 0.16], [8.6, 0.16], [9.9, 0.40], [11.2, 0.20], [11.6, 0.55], [12.7, 0.18], [13.3, 0.35], [14.1, 1], [15, 1]], cry: [[0, 0], [3.08, 0], [3.34, 1], [4.0, 0.75], [4.35, 0], [12.80, 0], [13.02, 1], [13.6, 0.8], [13.95, 0], [15, 0]],
    bow: [[0, 0], [0.5, -0.06], [2.0, 0.34], [2.95, 0.42], [3.5, -0.22], [4.6, -0.05], [8.8, 0.10], [9.9, -0.06], [11.2, 0.30], [11.7, -0.16], [12.7, 0.12], [13.1, -0.24], [14.2, -0.2]],
    /* the Oracle */
    rise: [[0, 0], [3.02, 0], [3.55, 0.62], [4.3, 1], [11.80, 1], [12.10, 0.25], [12.35, 0], [15, 0]], free: [[0, 0], [3.0, 0], [3.12, 1], [12.6, 1], [13.0, 0], [15, 0]], strain: [[0, 0], [1.0, 0.15], [2.3, 0.65], [2.98, 1], [3.10, 0], [15, 0]],
    spread: [[0, 0], [3.05, 0], [3.7, 0.75], [4.7, 1], [6.0, 0.15], [7.4, 0.10], [8.5, 0.55], [9.25, 0.10], [9.62, 0.40], [9.92, 1], [10.7, 0.86], [11.05, 0], [11.28, 0], [11.52, 1], [12.2, 0.75], [12.9, 0], [15, 0]], pray: [[0, 0], [5.0, 0], [6.1, 1], [7.3, 1], [8.3, 0], [8.8, 0], [9.28, 0.90], [9.70, 0], [10.75, 0], [11.06, 1], [11.28, 1], [11.44, 0], [12.1, 0], [12.7, 0.6], [13.1, 0], [15, 0]], raise: [[0, 0], [9.36, 0], [9.70, 0.9], [9.94, 0], [15, 0]],
    pit: [[0, -0.12], [2.0, -0.30], [2.95, -0.34], [3.4, 0.14], [4.7, 0.12], [6.1, -0.22], [7.4, -0.18], [8.5, 0.08], [9.3, -0.22], [9.92, 0.06], [11.12, -0.30], [11.5, 0.16], [12.6, -0.12], [15, 0]], eye: [[0, 1], [1.4, 0.55], [2.9, 0.10], [3.12, 2.2], [4.0, 1.3], [6.1, 0.7], [7.4, 0.9], [8.6, 1.3], [9.9, 2.1], [10.7, 1.3], [11.15, 0.6], [11.45, 2.3], [12.4, 1.2], [15, 1.2]] };
  const T = {}; for (const k in J) T[k] = track(J[k]);
  function begin(o) { const evo = o.evo || 7, calm = !!o.calm, S = Object.assign(GABRIEL_GL.idle(evo, 0), { faceFree: true, wingShape: 'ult', t: o.S && o.S.t || 0 }), fr = { S, k: 1, up: 0, lift: 0, el: 0.4, al: 1, eye: 1, t: 0, white: 0 }; let ph = 0;
    fr.at = (t, dt) => { const d = min(0.1, max(0, dt || 0)), q = calm ? 0.5 : 1, y = PI / 2 - 0.02 + (0.075 * sin(t * 0.62) + 0.025 * sin(t * 1.31 + 1)) * q; fr.t = t; S.t += d; S.face = Math.atan2(sin(y) * sin(0.62), cos(y)); fr.yaw = y;
      ph += d * (3.7 + 2.3 * T.beat(t)); S.wingPhase = ph; S.wingBeat = T.beat(t) * q; S.wing = T.wing(t); S.glow = T.glow(t); S.cry = S.beakOpen = T.cry(t); S.neck = { pitch: 0.12 + 0.10 * T.cry(t) + 0.5 * T.bow(t) }; S.look = null; S.head = { yaw: 0.10 * sin(t * 0.55) * q, pitch: 0.8 * T.bow(t) };
      S.crownOpen = ss(3.3, 4.6, t) * (1 - ss(11.9, 12.7, t)); S.dissolve = t > B.diss ? ss(B.diss, B.end - 0.06, t) : 0; S.enter = 1; S.legsFold = 0.75; S.tailSpread = 1; S.tailSwish = (0.35 * sin(t * 1.25) + 0.15 * sin(t * 2.1)) * q; S.ribbons = 1; S.bank = 0.05 * sin(t * 0.9) * q; S.speed = 0; S.haloSpin = 1.4 + 1.2 * T.glow(t); S.haloGlow = 1.1; S.haloScale = 1; S.heartPulse = 0.5 + 0.5 * Math.pow(max(0, sin(t * 5.2)), 6); S.heartGlow = T.glow(t); S.fly = 1;
      S.orHead = S.orHead || {}; S.orHead.yaw = 0.06 * sin(t * 0.7); S.orHead.roll = 0.03 * sin(t * 0.9 + 1); S.orHead.pitch = T.pit(t); S.orCast = S.orOpen = S.orDirect = S.orClasp = 0; S.orArmL = S.orArmR = null; S.orRise = T.rise(t); S.restraintsOpen = T.free(t); S.orStruggle = T.strain(t) * q; S.orPray = T.pray(t); S.orSpread = T.spread(t); S.orRaise = T.raise(t); S.orGlow = 1 + 0.4 * T.rise(t);
      fr.k = T.k(t); fr.up = T.up(t) + (0.10 * sin(t * 1.7) + 0.04 * sin(t * 2.9 + 1)) * q; fr.lift = T.lift(t); fr.el = T.el(t); fr.eye = T.eye(t); fr.al = 1; fr.white = max(0.45 * bump(t, B.snap - 0.05, B.snap + 0.03, B.snap + 0.06, B.snap + 0.6), 0.55 * bump(t, B.open - 0.05, B.open, B.open + 0.03, B.open + 0.45));
      return fr; }; return fr; }
  return { begin, B, T, track, ss, bump, mix, cl };
})();
if (typeof window !== 'undefined') window.GABRIEL_FILM = GABRIEL_FILM;
