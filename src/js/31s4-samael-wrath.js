/* ---------- v654 · WRATH OF THE FALLEN: how SAMAEL moves in it (his film: where he is, how he stands, every joint; no picture here) ----------
   The user, with his own concept sheet: "Remake samael's ult please, the same way you remade leviathan's ... the animation and effect is old and could do better."
   The rules (20g4 stepUL, 20zza2 wrathTick: every blow, its place, moment and strength, UT) know nothing of this file: it only says how he is SEEN.
     I    0     THE AWAKENING          he sinks, the rock under him rises and he with it; 1.25 the black sun takes fire behind him; one hoof lifted, 1.62 it comes down
     II   1.95  THE BREAKING OF THE SEAL  three rings of ruin close round him, plates lock, 2.50 chains bite and drag him down; 3.18 they SNAP, he rears and roars; 3.98 down again, deep
     III  4.35  ASCENSION              he leaps out of the picture; 4.84 a star far off, it comes on: a living meteor goes by from the upper left to the lower right, time slows, he turns his horns on us and fills the picture; 7.30 a breath of darkness, in it a point of light that grows
     IV   8.00  THE FALLEN STAR        (the great blow, where it always was)
     V    8.6   WRATH UNLEASHED        he crouches in the fire and draws it in; 9.40 (the last blow) breast thrown open; 10.1 he walks out of the crater, 10.9 a low growl, his head goes down, ashes
   Every joint is a line through times (`track`); what hangs behind him (tail, crest, neck) reads the same lines a little later: that is his weight.
   A hoof is planted where it was put down and leaves the ground only for a step (`STEPS`): nothing slides.
   begin(o) -> F; F.at(t, dt) -> fr { x, y (tiles, on the floor), up (tiles on the screen over that place), k (his size), P, M (his hooves and tail: 31s2 `M`), W (all of him turned:
     th his nose down, ro rolled, d moved, in his own space: 31s2 `whole`), on (is he seen) ... }
   o: { x, y, tx, ty (tiles), f (1 right, -1 left), P (the pose he leaves), M (his motion then), cata, calm, u (tiles a unit of his model) } ---------- */
var SAMAEL_FILM = (() => {
  const { sin, cos, min, max, abs, hypot, exp, PI } = Math, TAU = PI * 2;
  const cl = u => (u < 0 ? 0 : u > 1 ? 1 : u), mix = (a, b, u) => a + (b - a) * u, ss = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); }, bump = (t, a, b, c, d) => ss(a, b, t) * (1 - ss(c, d, t));
  /* the moments of the picture (the blows' own are UT's: 8.0, 8.35, 8.75, 9.4) */
  const B = { rock: 0.30, ign: 1.25, stamp: 1.62, r1: 1.95, r2: 2.13, r3: 2.31, chain: 2.50, snap: 3.18, land: 3.98, leap: 4.35, gone: 4.80, star: 4.84, slow: 5.8, dark: 7.30, fall: 7.56, hit: 8.0, w2: 8.35, w3: 8.75, fb: 9.4, out: 10.1, growl: 10.9, ash: 11.25, len: 12.4 };
  /* a value drawn through times: smooth, never past its points; `e` after a value: it arrives there at speed and stops dead (a blow) */
  function track(K) { const n = K.length, m = new Float64Array(n), q = new Float64Array(n); for (let i = 0; i < n; i++) { if (i === n - 1 && K[i][2]) m[i] = 1.9 * (K[i][1] - K[i - 1][1]) / (K[i][0] - K[i - 1][0]); if (!i || i === n - 1) continue; const a = (K[i][1] - K[i - 1][1]) / (K[i][0] - K[i - 1][0]), b = (K[i + 1][1] - K[i][1]) / (K[i + 1][0] - K[i][0]); m[i] = q[i] = a * b <= 0 ? 0 : 2 * a * b / (a + b); if (K[i][2]) m[i] = 1.9 * a; }
    return t => { if (t <= K[0][0]) return K[0][1]; if (t >= K[n - 1][0]) return K[n - 1][1]; let i = 0; while (t > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], u = (t - K[i][0]) / h, u2 = u * u, u3 = u2 * u; return K[i][1] * (2 * u3 - 3 * u2 + 1) + q[i] * h * (u3 - 2 * u2 + u) + K[i + 1][1] * (3 * u2 - 2 * u3) + m[i + 1] * h * (u3 - u2); }; }
  const e = 1;
  /* ================= the joints ================= (old units and signs of 02f5 / 31s1: head + is down, pitch + is nose down, dx ahead) */
  const J = {
    crouch: [[0, 0], [0.32, 1.75], [0.58, 1.85], [0.95, 0.7], [1.25, -0.25], [1.50, -0.2], [1.57, 0.0], [1.64, 0.75, e], [1.86, 0.22], [2.40, 0.12], [2.50, 0.30], [2.62, 1.35, e], [2.78, 1.05], [2.92, 1.60], [3.12, 2.25], [3.26, 0.10], [3.70, 0.0], [3.96, 0.3], [4.04, 1.75, e], [4.14, 1.25], [4.29, 2.10], [4.38, -0.3], [4.8, 0], [7.9, 0], [8.05, 2.3], [8.70, 1.9], [9.22, 2.45], [9.38, 1.2], [9.50, -0.2], [9.95, 0.35], [10.3, 0.15], [10.75, 0.25], [11.2, 0.75], [12.4, 1.15]],
    rear: [[0, 0], [3.14, 0], [3.36, 1.0], [3.50, 0.95], [3.78, 1.0], [3.97, 0, e], [9.30, 0], [9.48, 0.42], [9.80, 0.36], [10.05, 0, e], [12.4, 0]],
    pitch: [[0, 0], [0.32, 0.16], [0.60, 0.15], [0.95, -0.08], [1.28, -0.30], [1.50, -0.27], [1.64, 0.06, e], [1.85, -0.04], [2.2, -0.12], [2.45, -0.14], [2.60, 0.14, e], [2.80, 0.06], [3.10, 0.22], [3.34, -0.68], [3.48, -0.58], [3.76, -0.66], [3.97, 0.14, e], [4.12, 0.02], [4.30, 0.10], [4.42, -0.30], [4.9, -0.1], [7.9, 0], [8.05, 0.16], [9.2, 0.18], [9.46, -0.20], [9.8, -0.16], [10.05, 0.06], [10.4, 0], [11.3, 0.05], [12.4, 0.10]],
    dx: [[0, 0], [0.34, -0.9], [1.0, 0.1], [1.5, -0.45], [1.63, 0.45, e], [2.0, 0], [2.47, 0], [2.60, 0.9, e], [2.85, 0.35], [3.12, -0.9], [3.36, -1.6], [3.76, -1.9], [3.98, 0.4, e], [4.30, -1.6], [4.42, 1.2], [4.8, 0], [8.0, 0], [9.2, -0.6], [9.48, 0.5], [9.9, 0.1], [12.4, 0]],
    lift: [[0, 0], [0.6, 0], [1.28, 1.25], [1.5, 1.2], [1.64, 0.1, e], [2.2, 0.55], [2.5, 0.5], [2.62, 0], [3.14, 0], [3.36, 2.6], [3.76, 2.9], [3.97, 0, e], [9.3, 0], [9.5, 0.5], [9.95, 0], [12.4, 0]],
    bank: [[0, 0], [1.32, 0], [1.50, -0.05], [1.64, 0.02, e], [2.5, 0], [2.61, 0.10, e], [2.76, -0.07], [2.88, 0.07], [3.0, -0.05], [3.12, 0.02], [3.40, 0.05], [3.6, -0.04], [3.95, 0], [8, 0], [10.2, 0.05], [10.5, -0.05], [10.8, 0.03], [11.2, 0], [12.4, 0]],
    head: [[0, 0], [0.34, 1.05], [0.66, 1.10], [0.98, 0.45], [1.18, 0.05], [1.36, -0.78], [1.54, -0.66], [1.68, 0.02], [1.92, -0.22], [2.10, -0.25], [2.44, -0.22], [2.52, -0.25], [2.64, 0.66, e], [2.80, 0.34], [2.96, 0.70], [3.12, 0.95], [3.28, -0.40], [3.40, -1.05], [3.76, -0.92], [4.02, 0.55], [4.28, 0.80], [4.42, -0.35], [4.8, -0.35], [5.2, -0.30], [7.3, -0.30], [7.6, -0.1], [7.9, -0.1], [8.05, 0.95], [9.18, 1.15], [9.36, 0.2], [9.50, -0.90], [9.82, -0.75], [10.1, 0.05], [10.45, 0.12], [10.78, 0.02], [10.92, -0.22], [11.1, -0.10], [11.55, 0.75], [12.4, 1.0]],
    look: [[0, 0], [0.8, 0], [1.3, 0.05], [1.8, 0.20], [2.05, 0.18], [2.30, -0.20], [2.48, -0.05], [2.62, 0.22, e], [2.82, -0.30], [3.0, 0.20], [3.2, 0], [3.5, 0.12], [3.8, 0], [8.05, 0.1], [9.3, 0], [10.2, 0.10], [10.6, 0.42], [10.95, 0.35], [11.5, 0.08], [12.4, 0]],
    jaw: [[0, 0], [0.4, 0.05], [1.26, 0.08], [1.40, 0.42], [1.75, 0.20], [2.4, 0.10], [2.60, 0.55], [2.82, 0.25], [3.12, 0.15], [3.34, 1.0], [3.70, 0.88], [3.95, 0.2], [4.30, 0.05], [4.5, 0.45], [5.2, 0.32], [7.3, 0.40], [7.6, 0.05], [8.05, 0.1], [9.32, 0.05], [9.48, 1.0], [9.84, 0.92], [10.1, 0.25], [10.78, 0.15], [10.92, 0.62], [11.15, 0.45], [11.5, 0.08], [12.4, 0.02]],
    crest: [[0, 0], [1.2, 0.1], [1.36, -0.9], [1.9, -0.35], [2.6, 0.5], [3.1, 0.7], [3.36, -1.2], [3.8, -0.8], [4.3, 0.4], [4.5, -0.9], [7.5, -0.9], [8.1, 0.5], [9.3, 0.7], [9.48, -1.2], [10, -0.5], [10.9, -0.8], [11.5, 0.5], [12.4, 0.8]],
    spread: [[0, 0], [1.1, 0.35], [2.5, 0.35], [2.62, 0.75], [3.1, 0.75], [3.3, 0.35], [4.05, 0.7], [4.4, 0], [8.05, 0.8], [9.3, 0.8], [9.8, 0.6], [10.2, 0.2], [12.4, 0.35]],
    squash: [[0, 0], [1.60, 0], [1.65, 0.45, e], [1.85, 0], [3.96, 0], [4.01, 0.75, e], [4.2, 0.25], [4.30, 0.55], [4.38, 0], [7.99, 0], [8.05, 1], [8.6, 0.4], [9.2, 0.7], [9.4, 0], [12.4, 0]],
    mech: [[0, 0], [0.4, 0.35], [1.2, 0.15], [1.3, 0.5], [2.4, 0.3], [2.6, 0.8], [3.10, 1.3], [3.25, 0.5], [3.9, 0.3], [4.28, 0.9], [4.4, 0.1], [9.0, 0.3], [9.36, 1.1], [9.6, 0.3], [10.4, 0], [12.4, 0]],
    core: [[0, 0.9], [0.45, 0.35], [1.2, 0.8], [1.34, 2.4], [2.4, 2.0], [2.62, 1.1], [3.12, 0.7], [3.28, 3.0], [3.8, 2.8], [4.28, 3.0], [4.8, 3.0], [7.3, 3.0], [7.8, 3.0], [8.0, 3], [8.6, 2.2], [9.3, 3], [9.9, 3], [10.8, 1.5], [11.6, 0.8], [12.3, 0.3]],
    coreOpen: [[0, 0], [2.0, 0.1], [3.14, 0.1], [3.36, 1], [3.9, 0.9], [4.35, 0.2], [8.9, 0.1], [9.42, 1], [9.95, 0.8], [10.9, 0], [12.4, 0]],
    coreBig: [[0, 0], [3.15, 0], [3.36, 0.55], [3.9, 0.45], [4.4, 0.3], [9.2, 0.2], [9.44, 0.6], [10, 0.2], [10.8, 0], [12.4, 0]],
    heat: [[0, 0], [0.8, 0.1], [1.34, 0.55], [2.5, 0.6], [3.1, 0.35], [3.28, 1], [7.35, 1], [10, 1], [11.4, 0.25], [12.4, 0]],
    hornHeat: [[0, 0], [1.2, 0], [1.4, 0.6], [2.5, 0.5], [3.1, 0.3], [3.3, 1.2], [4.3, 1.0], [4.6, 1.8], [8.1, 2.0], [9.6, 1.6], [11, 0.4], [12.4, 0]],
    horn: [[0, 0], [3.15, 0], [3.36, 0.9], [3.8, 0.7], [4.2, 0], [9.36, 0], [9.5, 0.8], [10, 0], [12.4, 0]],
    crown: [[0, 0], [1.25, 0], [1.6, 0.35], [2.5, 0.3], [2.62, 0], [3.1, 0], [3.32, 1], [4.1, 0.8], [4.4, 0], [9.38, 0], [9.52, 1], [10.2, 0.4], [11.4, 0], [12.4, 0]],
    vent: [[0, 0], [3.14, 0], [3.3, 1], [4.2, 0.6], [4.5, 0.2], [9.34, 0.2], [9.48, 1], [10.2, 0.3], [11, 0], [12.4, 0]],
    dorsal: [[0, 0], [1.2, 0.1], [1.5, 0.5], [2.6, 0.2], [3.14, 0.1], [3.36, 1], [4.3, 0.6], [9.3, 0.3], [9.5, 1], [10.6, 0.2], [12.4, 0]],
    hornFwd: [[0, 0], [4.16, 0], [4.30, 0.35], [4.55, 1], [7.98, 1], [8.3, 0], [12.4, 0]],
    air: [[0, 0], [4.34, 0], [4.48, 0.55], [4.7, 0.75], [7.9, 0.75], [8.0, 0, e], [12.4, 0]],
    meteor: [[0, 0], [4.40, 0], [4.78, 0.8], [4.9, 1], [7.98, 1], [8.0, 0, e], [12.4, 0]],
    shell: [[0, 0], [4.9, 0], [5.4, 0.18], [7.2, 0.30], [7.45, 0], [7.60, 0.8], [7.88, 1], [8.0, 0, e], [12.4, 0]],
    glow: [[0, 0], [1.2, 0.05], [1.34, 0.45], [2.4, 0.35], [3.1, 0.1], [3.3, 0.9], [4.2, 0.6], [7.3, 0.7], [8.0, 1], [9.0, 0.7], [9.44, 1], [10.2, 0.5], [11.3, 0], [12.4, 0]],
    eye: [[0, 1], [0.4, 0.2], [1.2, 0.4], [1.34, 3], [1.9, 2.2], [3.1, 1.6], [3.3, 3.2], [4.3, 2.5], [8, 3], [10, 2.4], [10.9, 2.8], [11.7, 1.2], [12.2, 0.2]],
    hornSpin: [[0, 1], [1.3, 1], [1.6, 3], [3.1, 2], [3.3, 9], [4.3, 8], [5, 4], [8, 4], [9.4, 7], [10.4, 1], [12.4, 0.4]],
    live: [[0, 0.8], [0.4, 0.3], [2, 0.3], [4.3, 0.1], [10, 0.3], [11, 0.5], [12.4, 0]],
    dis: [[0, 0], [11.25, 0], [12.30, 1], [12.4, 1]],
    /* his turn (from facing along his way), in f's own hand: + toward the eye */
    turn: [[0, 0.35], [0.9, 0.30], [1.35, 0.42], [2.3, 0.50], [2.62, 0.40], [3.1, 0.46], [3.4, 0.36], [3.9, 0.36], [4.3, 0.26], [4.8, 0.10], [6.1, 0.06], [6.75, 0.12], [7.10, 0.92], [7.31, 1.34], [7.35, 0.10], [8.0, 0.45], [9.3, 0.55], [9.5, 0.62], [10.0, 0.70], [10.5, 1.02], [10.95, 1.22], [12.4, 1.24]],
    /* the tail: which way it lies (side) and how it lifts; each joint reads them later than the one before */
    tailS: [[0, 0], [0.5, 0.5], [1.2, -0.6], [1.65, 0.5], [2.4, -0.5], [2.62, 1.0], [2.85, -0.9], [3.05, 0.8], [3.3, -1.2], [3.7, 0.9], [4.0, -0.4], [4.3, 0], [4.9, 0.2], [5.6, -0.35], [6.2, 0.35], [6.9, -0.3], [7.5, 0.2], [8, 0], [9.0, 0.6], [9.5, -1.1], [9.9, 0.5], [10.4, -0.5], [10.9, 0.4], [11.6, 0], [12.4, 0]],
    tailL: [[0, 0], [0.35, -0.8], [1.1, 0.5], [1.4, 1.3], [1.66, 0.2], [2.3, 0.6], [2.62, -1.1], [3.1, -1.4], [3.36, 1.5], [3.75, 0.9], [4.02, -1.2], [4.28, 1.2], [4.45, -1.6], [5.2, -0.6], [7.5, -0.4], [8.05, 1.6], [8.6, 0.4], [9.3, -0.8], [9.5, 1.6], [10, 0.5], [11, 0.1], [11.8, -0.9], [12.4, -1.2]] };
  /* reduced motion: the same beats, half the swing, no leap out of the picture seen close */
  const T = {}; for (const k in J) T[k] = track(J[k]); const KEYS = Object.keys(J).filter(k => !['turn', 'tailS', 'tailL', 'spread'].includes(k));

  /* ================= his hooves ================= 0 fore right (the eye's side when he faces right), 1 fore left, 2 hind right, 3 hind left. A step: [leaves, lands, x, y (old units from under him, + ahead, + outward), how high] */
  const HOME = [[3.65, 2.65], [3.65, 2.65], [-3.94, 1.85], [-3.94, 1.85]];
  const STEPS = [
    [[0.36, 0.62, 3.9, 3.0, 0.9], [1.30, 1.63, 4.7, 2.9, 4.4, e], [2.52, 2.66, 4.9, 3.6, 0.8], [3.14, 3.97, 4.1, 3.1, 0], [4.08, 4.20, 3.5, 3.3, 0.6], [7.9, 8.0, 4.3, 3.6, 0], [9.36, 10.02, 4.5, 3.1, 0], [10.42, 10.78, 8.2, 2.8, 1.9]],
    [[0.66, 0.90, 3.5, 2.9, 0.9], [2.66, 2.84, 4.4, 3.5, 0.9], [3.14, 3.99, 4.5, 3.0, 0], [4.10, 4.24, 3.6, 3.2, 0.6], [7.9, 8.0, 3.6, 3.5, 0], [9.36, 10.05, 3.9, 3.0, 0], [10.06, 10.42, 6.4, 2.8, 1.9]],
    [[0.80, 1.02, -4.3, 2.2, 0.7], [2.98, 3.12, -3.3, 2.5, 0.6], [4.12, 4.25, -2.7, 2.4, 0.6], [7.9, 8.0, -3.9, 2.6, 0], [10.22, 10.56, -1.7, 2.1, 1.4]],
    [[0.98, 1.20, -3.7, 2.1, 0.7], [3.02, 3.15, -3.8, 2.4, 0.6], [4.14, 4.27, -3.2, 2.3, 0.6], [7.9, 8.0, -3.4, 2.5, 0], [10.60, 10.94, -0.6, 2.0, 1.4]]];
  /* how far he has walked out (old units) */ const WALK = track([[10.0, 0], [10.42, 1.7], [10.78, 3.6], [11.0, 4.0], [12.4, 4.0]]);
  function hoof(i, t, o) { const L = STEPS[i], h = HOME[i]; let x = h[0], y = h[1], up = 0, pt = 0; for (const s of L) { if (t >= s[1]) { x = s[2]; y = s[3]; continue; } if (t <= s[0]) break; const u = (t - s[0]) / (s[1] - s[0]), w = s[5] ? (u < 0.80 ? ss(0, 0.80, u) * 0.92 : mix(0.92, 1, (u - 0.80) / 0.20)) : ss(0.05, 0.95, u); up = s[5] ? s[4] * (u < 0.80 ? sin(PI / 2 * cl(u / 0.62)) : 1 - Math.pow((u - 0.80) / 0.20, 2)) : s[4] * sin(PI * u); pt = sin(PI * u) * min(1, s[4]); x = mix(x, s[2], w); y = mix(y, s[3], w); break; } o.bx = x; o.by = y; o.lift = up; o.pitch = pt; return o; }

  /* ================= the way he goes ================= in tiles on the screen from the place he will strike, along his way and up; his size; how far his nose is down (radians) */
  const FX = track([[4.84, -5.0], [5.30, -2.55], [5.75, -0.95], [6.20, -0.25], [6.70, 0.40], [6.95, 0.90], [7.14, 1.0], [7.32, 0.5], [7.36, 0], [8.0, 0]]), FY = track([[4.84, 10.0], [5.30, 7.75], [5.75, 6.35], [6.20, 5.6], [6.70, 4.75], [6.95, 3.85], [7.14, 1.9], [7.32, -1.7], [7.36, 11.6], [7.56, 10.6], [7.80, 6.6], [8.0, 0, e]]),
    FK = track([[4.84, 0.22], [5.30, 0.86], [5.75, 1.12], [6.60, 1.20], [6.95, 1.42], [7.14, 1.95], [7.32, 3.1], [7.36, 0.28], [7.56, 0.40], [8.0, 0.86]]), FP = track([[4.84, 0.80], [5.8, 0.76], [6.5, 0.74], [6.95, 0.66], [7.14, 0.10], [7.32, -0.46], [7.36, 1.46], [8.0, 1.48]]), FR = track([[4.84, -0.9], [5.4, -0.42], [6.1, -0.12], [6.9, 0.22], [7.32, 0.10], [7.36, 0], [8, 0]]);
  /* how large he is seen: he grows with the rock that lifts him (the rules' place and size stay what they are) */ const SZ = track([[0, 1], [0.35, 1.0], [1.25, 1.40], [4.35, 1.40], [4.8, 1.75]]), SZ2 = 1.18;
  const LZ = track([[4.33, 0], [4.42, 1.0], [4.58, 5.8], [4.80, 14.5]]), LX = track([[4.33, 0], [4.45, 0.4], [4.80, 1.9]]), LP = track([[4.33, 0], [4.43, -0.55], [4.60, -0.95], [4.80, -1.10]]);
  const CP = track([[0, 0], [0.30, 0], [0.62, 0.55], [1.10, 1.05], [1.22, 1], [2.60, 1], [3.05, 0.94], [3.4, 1], [4.0, 0.95], [4.30, 0.90], [4.5, 1]]);

  /* the film sets its hooves by the old body's homes (HOME, its units); the pose since the stride (31s1 v654) wants where each hoof IS, how it rolls and folds, what it bears */
  function legs(M, P) { const L = M.L || (M.L = Object.assign({}, M, { F: M.F.map(() => ({ bx: 0, by: 0, lift: 0, roll: 0, fold: 0, ext: 0, wt: 1, ld: 0, yw: 0 })), B: null, sp: 0 })), K = HDSM.K1; for (let i = 0; i < 4; i++) { const l = HDSM.LEGS[i], s = i & 1 ? -1 : 1, m = M.F[i], f = L.F[i], q = cl(m.pitch) * cl(m.lift * 2);
      f.bx = l.foot[0] + l.st + (m.bx - HOME[i][0]) * K; f.by = l.foot[1] + (m.by - HOME[i][1] * s) * K; f.lift = m.lift * K; f.roll = q * 0.7; f.fold = q * 0.8; f.ext = 0; f.wt = m.lift > 0.02 ? 0 : 1; f.ld = m.ld || 0; f.yw = P.yaw || 0; }
    for (const n of ['sx', 'sy', 'sz', 'yr', 'h', 'n']) L[n] = M[n]; L.tail = M.tail; L.tailP = M.tailP; L.steps = M.steps; return L; }
  function begin(o) { const f = o.f || 1, P = Object.assign({}, o.P), M = { F: [0, 1, 2, 3].map(() => ({ bx: 0, by: 0, lift: 0, pitch: 0, ld: 0, sw: 0 })), tail: new Float32Array(15), tailP: new Float32Array(15), sx: 0, sy: 0, sz: 0, yr: 0, steps: [], n: 0, h: 0 }, W = { th: 0, ro: 0, st: 0, c: [0, 0, 1.7], d: [0, 0, 0] }, H = { bx: 0, by: 0, lift: 0, pitch: 0 }, F0 = o.M && o.M.F ? o.M.F.map((q, i) => { const l = HDSM.LEGS[i], s = i & 1 ? -1 : 1; return [(q.bx - l.foot[0] - l.st) / HDSM.K1 + HOME[i][0], (q.by - l.foot[1]) / HDSM.K1 + HOME[i][1] * s]; }) : null, P0 = Object.assign({}, o.P), yaw0 = o.P ? o.P.yaw : null; let clock = P.t || 0, last = 0;
    const fr = { x: o.x, y: o.y, up: 0, k: 1, P, M, W, on: true, t: 0, fly: 0, rock: 0, spin: 0, nose: 0, roll: 0 }, u = o.u, K1 = 0.178, cata = o.cata || 0, calm = o.calm;
    /* the height the rock gives him (tiles, on the ground's own scale), when it has come up whole */ fr.H = 0.98;
    fr.at = (t, dt) => { const d = min(0.1, max(0, dt || 0)); clock += d * (t > B.slow && t < 6.7 ? 0.45 : 1); fr.t = t; const w0 = ss(0, 0.36, t), q = calm ? 0.6 : 1;
      for (const k of KEYS) { let v = T[k](t); if (calm && (k === 'pitch' || k === 'bank' || k === 'mech' || k === 'rear')) v *= q; if (w0 < 1 && isFinite(P0[k])) v = mix(P0[k] || 0, v, w0); P[k] = v; }
      P.core += 0.5 * cata; P.heat = min(1, P.heat + 0.35 * cata * (1 - ss(11, 12, t))); P.crouch = max(-0.3, P.crouch); const jt = bump(t, 2.60, 2.9, 3.12, 3.18); P.bank += 0.022 * sin(t * 61) * jt * q; P.head += 0.05 * sin(t * 53 + 1) * jt * q;
      P.k = 3; P.t = clock; P.live = T.live(t); P.mv = 0; P.gal = 0; P.feet = null; P.asm = 1; P.stagger = 0; P.shift = 0; P.drill = 0; P.celest = 0; P.tail = 0; P.gaitK = 1; P.ph = 0;
      const tn = T.turn(t), yT = f > 0 ? tn : PI - tn; let y = yT; if (yaw0 != null && w0 < 1) { let a = yT - yaw0; a -= TAU * Math.round(a / TAU); y = yaw0 + a * w0; } P.yaw = y; fr.yaw = y;
      /* the hooves */ const wk = WALK(t), rr = P.rear, sp = T.spread(t); for (let i = 0; i < 4; i++) { hoof(i, t, H); const m = M.F[i], s = i & 1 ? -1 : 1, hd = i > 1; let x = H.bx - wk, yy = (H.by + (t < 4.4 || t > 8 ? sp * 0.4 : 0)) * s, up = H.lift, pt = H.pitch;
          if (!hd && t > 3.1 && t < 4.0) { const a = ss(3.16, 3.36, t) * (1 - ss(3.84, 3.97, t)), pw = sin((t - 3.3) * 15 + (i ? PI : 0)) * bump(t, 3.30, 3.42, 3.62, 3.8); x += a * (0.4 + (i ? 1.0 : 0) + 1.3 * pw); up = max(up, a * (10.4 + (i ? 1.5 : 0) + 1.7 * pw)); pt = max(pt, a * (0.65 + 0.35 * pw)); }   /* (reared: they strike at the air, one after the other) */
          if (!hd && t > 9.3 && t < 10.06) { const a = ss(9.36, 9.50, t) * (1 - ss(9.88, i ? 10.05 : 10.02, t)); x += a * -0.2; up = max(up, a * (2.6 + (i ? 0.5 : 0))); pt = max(pt, a * 0.5); }
          if (t > 4.33 && t < 8) { const a = ss(4.33, 4.45, t), b = ss(4.5, 4.95, t), fl = 0.35 * sin(t * 5.2 + i * 1.9) * b; if (hd) { x += a * (-2.8 - 1.7 * b - (i > 2 ? 0.7 : 0) + fl); up += a * (0.6 + 4.9 * b + 0.4 * fl); } else { x += a * (2.0 - 7.6 * b + (i ? 1.0 : 0) + fl); up += a * (4.6 + 1.5 * b + (i ? 0.5 : 0) + 0.5 * fl); } pt = max(pt, a); }   /* (in the air: hinds drawn out behind, fores under his breast, each its own way) */
          if (F0 && w0 < 1 && t < 0.36) { const a = ss(0.02 + i * 0.05, 0.20 + i * 0.05, t); x = mix(F0[i][0], x, a); yy = mix(F0[i][1], yy, a); up = max(up, 0.5 * sin(PI * cl((t - 0.02 - i * 0.05) / 0.18))); }
          m.bx = x; m.by = yy; m.lift = up; m.pitch = pt; }
      for (let i = 0; i < 15; i++) { const tl = t - 0.028 * i, a = 0.45 + 0.09 * i, fl = t > 4.5 && t < 8 ? 1 : 0; M.tail[i] = T.tailS(tl) * a + 0.35 * fl * sin(t * 7 - i * 0.75) * (i / 12) + 0.16 * sin(clock * 1.3 - i * 0.5) * (1 - fl); M.tailP[i] = T.tailL(tl) * (0.8 + 0.05 * i) + 0.3 * fl * sin(t * 5.3 - i * 0.6) * (i / 12); }
      /* the neck and the crown come after the body */ M.sx = 0.5 * (T.pitch(t - 0.09) - T.pitch(t)) * -2.2; M.sy = (T.bank(t - 0.08) - T.bank(t)) * 3; M.sz = 0; M.yr = 0;
      /* where he is */ const W3 = W; let th = 0, ro = 0; fr.fly = 0; if (t < B.leap - 0.02) { fr.rock = CP(t); fr.x = o.x; fr.y = o.y; fr.up = 0; fr.k = SZ(t); fr.on = true; } else if (t < B.star) { fr.fly = 1; fr.x = o.x + f * LX(t); fr.y = o.y; fr.up = LZ(t); fr.k = SZ(t); th = LP(t); fr.on = t < B.gone; }
      else if (t < B.hit) { fr.fly = 2; fr.x = o.tx + f * FX(t); fr.y = o.ty; fr.up = FY(t); fr.k = FK(t); th = FP(t); ro = FR(t) * f; fr.on = true; } else { fr.x = o.tx + f * wk * K1 * u * SZ2 * cos(tn); fr.y = o.ty + wk * K1 * u * SZ2 * sin(tn); fr.up = 0; fr.k = SZ2; fr.on = t < 12.36; }
      fr.nose = th; fr.roll = ro; const rk = t < B.leap + 0.3 ? 1 : 0; W3.d[2] = rk * fr.rock * fr.H / u + (t > B.hit ? -0.30 * (1 - ss(10.15, 10.85, t)) * (1 - ss(12.4, 13, t)) : 0);
      W3.th = th; W3.ro = ro; W3.st = fr.fly ? 1 + 0.24 * ss(4.5, 4.9, t) : 0; fr.wk = wk; return fr; };
    return fr; }
  return { begin, legs, track, B, T, STEPS, ss, bump, mix, cl };
})();
if (typeof window !== 'undefined') window.SAMAEL_FILM = SAMAEL_FILM;
