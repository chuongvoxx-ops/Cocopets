/* ---------- AF_VOICE: the seven mini-bosses' voices, synthesised (30k4 plays them) ----------
   PURE: no Web Audio in here. A sound is a short program that writes samples into a Float32Array, so node renders the very samples the
   game plays (tests/_forest-boss-sound.js measures them). No files; nothing sampled; every sound is made from the few parts below.
     AF_VOICE.warn(boss id, move index, lead s) -> samples   the warning of one move: it starts with the wind-up and ENDS as the first
                    blow lands (lead = the wind-up plus the first sub-hit's own delay), always growing towards that moment
     AF_VOICE.arrive(boss id) -> samples    its call: on its way in (30k4 'arrive', after the ground's rumble), lower and softer in flight
     AF_VOICE.blow(boss id) -> samples      its blow meeting the ground (the engine has a sound for a pet that is struck, none for a blow)
   Each boss keeps to its own matter, so a player knows WHO before WHAT: Thornwake stone, hooves and creaking roots; Raku hoots, drums and
   embers; the Hollow Cantor bells and a choir behind them; Vesperax glass, blades and a music box; Orivane horn and electricity; Sirocca
   whistles and moving air; Nacrecoil drops, pearls and running water. Within a boss each move keeps the shape of its tell: as many
   beats as there are blows, a turning sound for what turns, a drawn breath for what pulls.
   A telephone's speaker gives little under 300 Hz: every sound has its body above that. */
const AF_VOICE = (() => {
  const SR = 22050, TAU = Math.PI * 2, PEAK = 0.85, LOUD = 0.31;   /* (samples a second: half the usual, all these sounds need; the highest sample; the loudest 80 ms, root mean square) */
  const BLK = 16, SIN = new Float32Array(1024); for (let i = 0; i < 1024; i++) SIN[i] = Math.sin(TAU * i / 1024);
  /* a saw without the harsh edge a computer's saw has (its step rounded over one sample) */
  const saw = (q, dt) => { let r = 2 * q - 1; if (q < dt) { const z = q / dt; r -= z + z - z * z - 1; } else if (q > 1 - dt) { const z = (q - 1) / dt; r -= z * z + z + z + 1; } return r; };
  const cl = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, u) => a + (b - a) * u, gl = (a, b, u) => a * Math.pow(b / a, u);
  /* envelopes over u = 0..1 of a sound's own length. What grows does not grow from nothing: the first moment is the one that must be heard */
  const E = { swell: u => 0.14 + 0.86 * u * u, rise: u => 0.3 + 0.7 * Math.pow(u, 1.3), late: u => u * u * u, arc: u => Math.sin(Math.PI * u), hit: u => Math.exp(-5 * u), ring: u => Math.exp(-3.2 * u), hold: u => Math.min(1, u * 8), fall: u => 1 - u, breath: u => 0.35 + 0.65 * Math.pow(u, 0.8) };
  /* a sheet to write on, T seconds long. Nothing is written past its end: a warning is over when the blow lands */
  function sheet(T, seed) {
    const n = Math.max(1, Math.round(T * SR)), b = new Float32Array(n); let s = (seed * 2654435761) >>> 0 || 1;
    const rnd = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
    const span = (t, d) => { const i0 = Math.max(0, Math.round(t * SR)), i1 = Math.min(n, Math.round((t + d) * SR)); return [i0, i1, Math.max(1, Math.round(d * SR))]; };
    const fq = f => (typeof f === 'function' ? f : Array.isArray(f) ? u => gl(f[0], f[1], u) : () => f);
    /* the slow things (pitch, loudness, trembling) are worked out every 16 samples and drawn straight between: ten times cheaper, and nobody can
       hear it. The two ends of every part are eased over 4 ms: no clicks */
    const ease = (k, L) => cl(Math.min(k / 88, (L - k) / 88), 0, 1), at = (v, u) => (typeof v === 'function' ? v(u) : v);
    const Q = {
      T, rnd,
      /* a pitched part: f a number, [from, to] or a function of u; w: 0 round, 1 triangle, 2 saw, 3 hollow (odd harmonics); vib / am: [times a second, depth] */
      tone(t, d, f, a, o) { o = o || {}; const [i0, i1, L] = span(t, d), F = fq(f), env = E[o.e || 'arc'], w = o.w | 0, vb = o.vib, am = o.am, lp = o.lp; let p = o.ph || 0, x1 = 0, vp = 0, mp = 0, g0 = 0;
        for (let i = i0; i < i1; i += BLK) { const k = i - i0, e = Math.min(i1, i + BLK), u = k / L; let fr = F(u); if (vb) { fr *= 1 + vb[1] * SIN[(vp * 1024) & 1023]; vp += vb[0] * BLK / SR; } const dt = Math.min(0.45, fr / SR); let g1 = a * env(Math.min(1, u + BLK / L)) * ease(k + BLK, L);
          if (am) { mp += at(am[0], u) * BLK / SR; g1 *= 1 - am[1] * (0.5 + 0.5 * SIN[(mp * 1024) & 1023]); } const c = lp ? 1 - Math.exp(-TAU * at(lp, u) / SR) : 0, gd = (g1 - g0) / BLK; let g = g0; g0 = g1;
          for (let j = i; j < e; j++) { p += dt; if (p >= 1) p -= 1; g += gd; let v; if (w === 0) v = SIN[(p * 1024) & 1023]; else if (w === 1) v = 1 - 4 * Math.abs(p - 0.5); else { v = saw(p, dt); if (w === 3) { const q = p < 0.5 ? p + 0.5 : p - 0.5; v = (v - saw(q, dt)) * 0.8; } } if (c) { x1 += c * (v - x1); v = x1 * 1.5; } b[j] += v * g; } } },
      /* moving air, grit, water: noise through a band at f (as above), q its narrowness */
      air(t, d, f, q, a, o) { o = o || {}; const [i0, i1, L] = span(t, d), F = fq(f), env = E[o.e || 'arc'], am = o.am, D = 1 / (q || 1), k0 = Math.sqrt(D) * 1.6; let lo = 0, bp = 0, mp = 0, g0 = 0;
        for (let i = i0; i < i1; i += BLK) { const k = i - i0, e = Math.min(i1, i + BLK), u = k / L, c = 2 * Math.sin(Math.PI * Math.min(0.16, F(u) / SR)); let g1 = a * k0 * env(Math.min(1, u + BLK / L)) * ease(k + BLK, L); if (am) { mp += at(am[0], u) * BLK / SR; g1 *= 1 - am[1] * (0.5 + 0.5 * SIN[(mp * 1024 + 256) & 1023]); }
          const gd = (g1 - g0) / BLK; let g = g0; g0 = g1; for (let j = i; j < e; j++) { lo += c * bp; const hi = rnd() * 2 - 1 - lo - D * bp; bp += c * hi; g += gd; b[j] += (o.hi ? hi * 0.5 : bp) * g; } } },
      /* a struck bell: a hum, the strike note, a minor third, a fifth, an octave and above; rev: heard backwards, swelling into its end */
      bell(t, d, f, a, o) { o = o || {}; const P = o.glass ? [[1, 1, 1], [2.76, 0.5, 1.7], [5.4, 0.25, 2.6]] : [[0.5, 0.55, 0.7], [1, 1, 1], [1.19, 0.6, 1.2], [1.5, 0.4, 1.5], [2, 0.65, 1.6], [2.74, 0.35, 2.4], [3.76, 0.2, 3.2]], [i0, i1, L] = span(t, d);
        for (const [m, g, dk] of P) { const dt = f * m / SR; if (dt > 0.45) continue; let p = 0, g0 = 0; for (let i = i0; i < i1; i += BLK) { const k = i - i0, e = Math.min(i1, i + BLK), u = Math.min(1, (k + BLK) / L), g1 = a * g * 0.5 * Math.exp(-3.4 * dk * (o.rev ? 1 - u : u)) * ease(k + BLK, L), gd = (g1 - g0) / BLK; let q = g0; g0 = g1; for (let j = i; j < e; j++) { q += gd; b[j] += SIN[(p * 1024) & 1023] * q; p += dt; if (p >= 1) p -= 1; } } } },
      /* a knock: a pitch that drops at once, with a touch of grit */
      knock(t, f, a, d, grit) { Q.tone(t, d || 0.09, u => f * (1 + 0.9 * Math.exp(-14 * u)), a, { e: 'hit' }); if (grit !== 0) Q.air(t, 0.035, f * (grit || 5), 1.2, a * 0.7, { e: 'hit' }); },
      /* a drop of water: a short pitch that runs up */
      drop(t, f, a, d) { Q.tone(t, d || 0.07, u => f * (1 + 1.3 * u * u), a, { e: 'hit' }); },
      /* sparks: n tiny clicks between t and t + d, closer together towards the end */
      crackle(t, d, n2, f, a) { for (let i = 0; i < n2; i++) { const u = Math.pow((i + rnd()) / n2, 0.7), x = t + d * u; Q.air(x, 0.012 + 0.01 * rnd(), f * (0.7 + 0.8 * rnd()), 2, a * (0.4 + 0.6 * u), { e: 'hit' }); } },
      /* n beats from t that end at t + d, each gap k times the one before */
      beats(t, d, n2, k, fn) { let s0 = 0, g = 1; const at = []; for (let i = 0; i < n2; i++) { at.push(s0); s0 += g; g *= k; } for (let i = 0; i < n2; i++) fn(t + d * at[i] / s0, i, (i + 1) / n2); },
      /* a throat singing a vowel: a saw's harmonics through two bands */
      sing(t, d, f, a, v, o) { const V = { o: [430, 820], a: [760, 1240], u: [330, 700], e: [470, 1900] }[v || 'o'], F = fq(f); o = o || {}; const [i0, i1, L] = span(t, d), env = E[o.e || 'arc'], vd = o.v == null ? 0.012 : o.v, c0 = 2 * Math.sin(Math.PI * V[0] / SR), c1 = 2 * Math.sin(Math.PI * V[1] / SR); let p = 0, l0 = 0, b0 = 0, l1 = 0, b1 = 0, vp = 0, g0 = 0;
        for (let i = i0; i < i1; i += BLK) { const k = i - i0, e = Math.min(i1, i + BLK), u = k / L, dt = F(u) * (1 + vd * SIN[(vp * 1024) & 1023]) / SR, g1 = a * env(Math.min(1, u + BLK / L)) * ease(k + BLK, L), gd = (g1 - g0) / BLK; vp += 5.4 * BLK / SR; let g = g0; g0 = g1;
          for (let j = i; j < e; j++) { p += dt; if (p >= 1) p -= 1; const x = 2 * p - 1; l0 += c0 * b0; b0 += c0 * (x - l0 - 0.14 * b0); l1 += c1 * b1; b1 += c1 * (x - l1 - 0.14 * b1); g += gd; b[j] += (b0 * 0.5 + b1 * 0.35) * g; } } },
      out: () => b,
    };
    return Q;
  }
  /* what all end on: the loudest 80 ms at one level, no sample over the peak (rounded off, never cut) */
  function level(b, loud) {
    let dc = 0; for (let i = 0; i < b.length; i++) { const x = b[i]; dc += 0.012 * (x - dc); b[i] = x - dc; }      /* (what lies under 40 Hz only eats room) */
    const W = Math.min(b.length, Math.round(0.08 * SR)); let s = 0, m = 1e-9; for (let i = 0; i < b.length; i++) { s += b[i] * b[i]; if (i >= W) s -= b[i - W] * b[i - W]; if (i >= W - 1 && s > m) m = s; }
    const k = (loud || LOUD) / Math.sqrt(m / W); for (let i = 0; i < b.length; i++) { const x = b[i] * k, a = Math.abs(x); b[i] = a < 0.5 ? x : Math.sign(x) * (0.5 + (PEAK - 0.5) * Math.tanh((a - 0.5) / (PEAK - 0.5))); }
    const f = Math.min(b.length, Math.round(0.006 * SR)); for (let i = 0; i < f; i++) b[b.length - 1 - i] *= i / f;
    return b;
  }

  /* ---- the 42 warnings: (Q, T) with T the seconds until the first blow ---- */
  const W = {
    thornwake: [
      /* Furrow: the hoof cuts twice, then the gallop, nearer and nearer */
      (Q, T) => { for (const t of [0, 0.2]) Q.air(t * T, 0.17 * T, [1500, 420], 1.6, 0.8, { e: 'fall' }); Q.beats(0.44 * T, 0.56 * T, 8, 0.86, (t, i, u) => Q.knock(t, i % 2 ? 150 : 190, 0.3 + 0.8 * u, 0.08, 4)); Q.tone(0.4 * T, 0.6 * T, [95, 210], 0.4, { w: 2, e: 'swell', lp: 900 }); },
      /* Tusk mill: one horn dragged along stone, up and round */
      (Q, T) => { Q.tone(0, T, u => 210 + 420 * u * u, 0.7, { w: 2, e: 'rise', am: [31, 0.85], lp: 2200 }); Q.air(0, T, [700, 2600], 3, 0.5, { e: 'swell', am: [31, 0.6] }); },
      /* Hindquake: the rump goes up, everything holds its breath, and it falls */
      (Q, T) => { Q.tone(0, 0.62 * T, [170, 520], 0.6, { w: 1, e: 'arc' }); Q.tone(0, 0.62 * T, [340, 1040], 0.25, { w: 1, e: 'arc' }); Q.tone(0.74 * T, 0.26 * T, [900, 130], 1, { w: 1, e: 'swell' }); Q.air(0.74 * T, 0.26 * T, [2400, 300], 1, 0.6, { e: 'swell' }); },
      /* Stone orchard: pebbles rise in three lines, a stone knock for each, every one higher */
      (Q, T) => { for (let k = 0; k < 3; k++) { const t = k * T / 3; Q.knock(t, 300 * (1 + 0.5 * k), 1, 0.13, 3); for (let i = 0; i < 6; i++) Q.knock(t + 0.06 * T + i * T * 0.04, (900 + 90 * i) * (1 + 0.45 * k), 0.24 + 0.09 * k, 0.03, 2); } Q.air(0.6 * T, 0.4 * T, [420, 1100], 1.2, 0.9, { e: 'swell', am: [23, 0.8] }); },
      /* Yoke: two roots pulled till they creak, one against the other, with less and less slack */
      (Q, T) => { Q.beats(0, T, 9, 0.84, (t, i, u) => { const f = i % 2 ? 560 : 830; Q.tone(t, 0.62 * T * (1 - 0.75 * u), [f * (0.8 + 0.3 * u), f * (1.1 + 0.5 * u)], 0.45 + 0.4 * u, { w: 2, e: 'arc', am: [46 + 8 * i, 0.9], lp: 2600 }); Q.air(t, 0.04, 1500 + 160 * i, 5, 0.4 + 0.4 * u, { e: 'hit' }); }); },
      /* Fault crown: a deep chord that beats odd, even, odd, even, faster, with light in the cracks */
      (Q, T) => { for (const f of [147, 220, 294]) Q.tone(0, T, f, 0.32, { w: 2, e: 'rise', lp: u => 400 + 2600 * u * u }); Q.beats(0.12 * T, 0.88 * T, 10, 0.86, (t, i, u) => Q.tone(t, 0.09, i % 2 ? 587 : 392, 0.3 + 0.5 * u, { w: 3, e: 'hit' })); Q.air(0.5 * T, 0.5 * T, [300, 1200], 0.8, 0.5, { e: 'late' }); },
    ],
    raku: [
      /* Knuckle roll: fists on a hollow log, left, right, quicker */
      (Q, T) => Q.beats(0, T, 9, 0.84, (t, i, u) => { Q.knock(t, i % 2 ? 390 : 520, 0.5 + 0.6 * u, 0.1, 2.4); }),
      /* Tail tax: the tail winds up like a spring and hooks */
      (Q, T) => { Q.tone(0, 0.84 * T, [330, 1000], 0.7, { w: 1, e: 'rise', vib: [17, 0.16] }); Q.air(0.76 * T, 0.24 * T, [1200, 6000], 2, 1, { e: 'swell' }); },
      /* Seed pitch: three figs go up, a hoot each */
      (Q, T) => { [620, 780, 980].forEach((f, k) => { const t = k * T / 3; Q.tone(t, 0.3 * T, u => f * (1 + 0.35 * Math.sin(Math.PI * u)), 0.6 + 0.2 * k, { w: 1 }); Q.sing(t, 0.26 * T, f * 0.5, 0.4, 'u'); }); },
      /* False retreat: a chuckle that walks away, a silence, and back with a screech */
      (Q, T) => { for (let i = 0; i < 5; i++) Q.sing(i * 0.1 * T, 0.08 * T, [560 - 46 * i, 430 - 40 * i], 1 - 0.14 * i, 'a'); Q.tone(0.76 * T, 0.24 * T, [700, 2300], 1, { w: 3, e: 'swell', vib: [28, 0.05] }); },
      /* Hot coals: two palms begin to glow: a sizzle and embers over a low fifth */
      (Q, T) => { Q.air(0, T, [3200, 6200], 0.8, 0.75, { e: 'rise', hi: 1 }); Q.crackle(0, T, 34, 3600, 1.2); Q.tone(0, T, [392, 440], 0.34, { w: 1, e: 'breath', am: [6, 0.5] }); Q.tone(0, T, [587, 660], 0.3, { w: 1, e: 'breath', am: [6, 0.5] }); },
      /* Throne breaker: he whoops himself up, four times, each higher and louder */
      (Q, T) => Q.beats(0, T, 4, 0.82, (t, i, u) => { const d = i === 3 ? (T - t) * 1.25 : T * (0.29 - 0.035 * i), f = 300 * Math.pow(1.26, i); Q.sing(t, d, [f, f * 1.9], 0.7 + 0.5 * u, 'a'); Q.tone(t, d, [f, f * 1.9], 0.25 + 0.3 * u, { w: 3 }); Q.knock(t, 220, 0.5 * u, 0.12, 3); }),
    ],
    hollowcantor: [
      /* Vesper: a bell swings out: ding, dong, ding, dong */
      (Q, T) => { for (let i = 0; i < 4; i++) Q.bell(i * T / 4, T / 4 + 0.3, i % 2 ? 392 : 523, 0.55 + 0.17 * i); },
      /* Clapper: two hands from far apart, one voice up, one down, until they meet */
      (Q, T) => { Q.tone(0, T, [230, 740], 0.6, { w: 1, e: 'rise' }); Q.tone(0, T, [2400, 740], 0.45, { w: 1, e: 'rise' }); Q.bell(0, T, 740, 0.6, { rev: 1 }); },
      /* Procession: three masks step up from left to right, a hummed note each, and they hold */
      (Q, T) => { [220, 262, 311].forEach((f, k) => { const t = k * 0.27 * T; Q.sing(t, T - t, f * 1.5, 0.55, 'u', { e: 'hold' }); Q.knock(t, 240 + 60 * k, 0.8, 0.1, 2); Q.knock(t + 0.13 * T, 240 + 60 * k, 0.5, 0.08, 2); }); },
      /* Blackout: the cloak folds in: all of it sucked down into the mask */
      (Q, T) => { Q.tone(0, T, [1400, 140], 0.65, { w: 1, e: 'breath' }); Q.sing(0, T, [700, 90], 0.5, 'o', { e: 'breath' }); Q.air(0, T, [5200, 240], 1.4, 0.8, { e: 'swell' }); },
      /* Hanging choir: two bells answer one another in quick turns over a held choir */
      (Q, T) => { for (const f of [330, 494]) Q.sing(0, T, f, 0.4, 'a', { e: 'rise' }); for (let i = 0; i < 8; i++) Q.bell(i * T / 8, 0.22, i % 2 ? 988 : 1319, 0.3 + 0.05 * i, { glass: 1 }); },
      /* Last toll: the great bell, three times, each lower and heavier; its hum comes back on itself */
      (Q, T) => { [294, 262, 220].forEach((f, k) => Q.bell(k * T / 3, T / 3 + 0.5, f, 0.6 + 0.25 * k)); Q.bell(0.3 * T, 0.7 * T, 220, 0.6, { rev: 1 }); Q.sing(0.33 * T, 0.67 * T, 110, 0.4, 'o', { e: 'swell' }); },
    ],
    vesperax: [
      /* Seam ripper: a blade leaves its sheath */
      (Q, T) => { Q.air(0, T, [2600, 7600], 5, 1, { e: 'rise' }); for (const f of [2093, 3136, 4400]) Q.tone(0.12 * T, 0.88 * T, [f, f * 1.12], 0.3, { e: 'breath' }); },
      /* Needle flight: wing cases hum, tighter and tighter, to a point */
      (Q, T) => { Q.tone(0, T, [240, 620], 0.6, { w: 2, e: 'rise', am: [u => 34 + 20 * u, 0.7], lp: 3000 }); Q.tone(0.5 * T, 0.5 * T, [1800, 4200], 0.5, { e: 'swell' }); },
      /* Petal mines: four buds fall: four notes of a music box, down */
      (Q, T) => { [1568, 1319, 1175, 988].forEach((f, k) => { const t = k * T / 4; Q.bell(t, 0.42, f, 0.8 + 0.1 * k, { glass: 1 }); Q.tone(t + 0.05, T / 4 - 0.05, [f, f * 0.8], 0.14 + 0.05 * k, { w: 1, e: k === 3 ? 'swell' : 'arc' }); }); Q.tone(0.76 * T, 0.24 * T, [494, 988], 0.5, { w: 1, e: 'swell' }); },
      /* Lovers' knot: a heart beats twice under two voices that lean together */
      (Q, T) => { for (const t of [0, 0.5]) { Q.knock(t * T, 260, 0.9, 0.12, 1.5); Q.knock((t + 0.16) * T, 200, 1, 0.14, 1.5); } Q.tone(0, T, [659, 831], 0.4, { e: 'rise', vib: [6, 0.012] }); Q.tone(0, T, [1109, 880], 0.36, { e: 'rise', vib: [5, 0.012] }); },
      /* Silk carousel: a windmill turning up to speed, a little round tune on it */
      (Q, T) => { Q.air(0, T, [900, 2400], 1.5, 1, { e: 'rise', am: [u => 3 + 13 * u, 0.95] }); Q.beats(0, T, 13, 0.9, (t, i, u) => Q.bell(t, 0.14, [880, 1047, 1319][i % 3], 0.35 + 0.3 * u, { glass: 1 })); },
      /* Bloom eclipse: five petals open, each higher; then the light draws in */
      (Q, T) => { [523, 659, 784, 988, 1175].forEach((f, k) => { Q.bell(k * 0.11 * T, T - k * 0.11 * T, f, 0.5, { glass: 1 }); }); for (const f of [523, 988, 1175]) Q.tone(0.5 * T, 0.5 * T, [f, f * 2], 0.36, { e: 'late', vib: [9, 0.01] }); Q.air(0.45 * T, 0.55 * T, [7000, 900], 1, 0.7, { e: 'swell' }); },
    ],
    orivane: [
      /* Split sky: three antler tips catch, one after another */
      (Q, T) => { for (let k = 0; k < 3; k++) { const t = k * T / 3; Q.tone(t, 0.13, [2600 + 500 * k, 700 + 200 * k], 0.8, { w: 3, e: 'hit' }); Q.crackle(t, 0.2, 8, 4200, 1); Q.tone(t + 0.08, T / 3 - 0.08, [440 * (1 + 0.33 * k), 480 * (1 + 0.33 * k)], 0.25 + 0.12 * k, { w: 2, e: 'rise', lp: 2400 }); } },
      /* Gilt rake: a wing tucked, a long claw drawn down metal */
      (Q, T) => { Q.tone(0, T, [1150, 330], 0.6, { w: 2, e: 'rise', vib: [43, 0.12], lp: 3200 }); Q.air(0, T, [5200, 1500], 4, 0.6, { e: 'rise' }); },
      /* Crown lance: the charge climbs and climbs, trembling faster */
      (Q, T) => { Q.tone(0, T, [260, 1900], 0.6, { w: 3, e: 'rise', am: [u => 7 + 34 * u * u, 0.6] }); Q.tone(0, T, [390, 2850], 0.22, { w: 0, e: 'rise' }); },
      /* Ground fault: a cable's hum that steps down twice */
      (Q, T) => { [[0, 233], [0.36, 185], [0.7, 139]].forEach(([t, f], k) => { for (const m of [1, 2, 3.01]) Q.tone(t * T, (k < 2 ? 0.34 : 0.3) * T, f * m, 0.42 / Math.sqrt(m), { w: 3, e: k === 2 ? 'rise' : 'hold', am: [50, 0.4], lp: 1800 }); Q.knock(t * T, 170, 0.8, 0.1, 6); }); },
      /* Conductors: three leaves ring, and a spark runs from each to the next */
      (Q, T) => { [784, 1175, 988].forEach((f, k) => { const t = k * T / 3; Q.tone(t, 0.3, f, 0.9, { w: 1, e: 'ring' }); Q.crackle(t + 0.12 * T, T * 0.2, 12, 5200, 0.9); Q.tone(t + 0.1 * T, T * 0.23, [f, [1175, 988, 1568][k]], 0.24, { w: 3, e: 'rise' }); }); },
      /* Royal storm: a horn calls twice, thunder rolls in under it and begins to turn */
      (Q, T) => { [[0, 0.3, 294], [0.3, 0.7, 440]].forEach(([t, d, f]) => { for (const m of [1, 1.004, 1.5]) Q.tone(t * T, d * T, f * m, 0.3, { w: 2, e: 'hold', lp: u => 700 + 1400 * u }); }); Q.air(0.35 * T, 0.65 * T, [260, 900], 0.7, 1.1, { e: 'swell', am: [u => 2 + 8 * u, 0.7] }); Q.crackle(0.6 * T, 0.4 * T, 14, 4600, 0.8); },
    ],
    sirocca: [
      /* Shear run: a hawk's scream falls out of the sky, the wind behind it */
      (Q, T) => { Q.tone(0, 0.7 * T, [3000, 1150], 0.75, { w: 1, e: 'arc', vib: [11, 0.02] }); Q.air(0.3 * T, 0.7 * T, [600, 3400], 1.2, 1, { e: 'swell' }); },
      /* Split rudder: a swish to the left, a swish to the right, and again, quicker */
      (Q, T) => Q.beats(0, T, 5, 0.76, (t, i, u) => { Q.air(t, 0.2 * T, i % 2 ? [3800, 1300] : [900, 2900], 3, 0.6 + 0.6 * u); Q.tone(t, 0.16 * T, i % 2 ? [1500, 1000] : [1000, 1500], 0.2 + 0.2 * u, { w: 1 }); }),
      /* Backdraft: a very long breath in */
      (Q, T) => { Q.air(0, T, [4600, 520], 1.1, 1, { e: 'swell' }); Q.air(0, T, [2300, 260], 4, 0.7, { e: 'rise' }); Q.tone(0, T, [660, 330], 0.25, { w: 0, e: 'swell' }); },
      /* Kite line: one string, drawn tight and still; five plucks on it */
      (Q, T) => { Q.tone(0, T, u => 1320 * (1 + 0.03 * u), 0.4, { w: 1, e: 'rise', vib: [7, 0.012] }); for (let i = 0; i < 5; i++) Q.tone((0.1 + 0.18 * i) * T, 0.2, 660 * Math.pow(1.122, i), 0.7, { w: 2, e: 'hit', lp: 3400 }); },
      /* Eye wall: two whirlwinds, one behind the other, turning */
      (Q, T) => { Q.tone(0, T, u => 950 + 260 * Math.sin(TAU * (3 * u + 1.5 * u * u)), 0.45, { w: 0, e: 'rise' }); Q.tone(0, T, u => 1290 - 330 * Math.sin(TAU * (3 * u + 1.5 * u * u)), 0.36, { w: 0, e: 'rise' }); Q.air(0, T, u => 1500 + 900 * Math.sin(TAU * (3 * u + 1.5 * u * u)), 2.2, 0.9, { e: 'rise' }); },
      /* Scissor sky: two lines cross, and cross again, higher */
      (Q, T) => { for (let k = 0; k < 2; k++) { const t = k * T / 2, d = T / 2, m = 1 + 0.35 * k; Q.tone(t, d, [560 * m, 2500 * m], 0.5 + 0.2 * k, { w: 1, e: 'hold' }); Q.tone(t, d, [2500 * m, 560 * m], 0.42 + 0.2 * k, { w: 1, e: 'hold' }); Q.air(t, d, [800, 5200], 1.5, 0.45 + 0.3 * k, { e: 'swell' }); } },
    ],
    nacrecoil: [
      /* River bite: three drops, closer, then the water parts */
      (Q, T) => { Q.beats(0, 0.72 * T, 4, 0.72, (t, i, u) => Q.drop(t, 420 + 150 * i, 0.7 + 0.3 * u, 0.1)); Q.tone(0.64 * T, 0.36 * T, [420, 1500], 0.8, { w: 0, e: 'swell' }); Q.air(0.6 * T, 0.4 * T, [900, 3600], 1, 0.7, { e: 'swell' }); },
      /* Sluice: a wave lifts behind one long sung note */
      (Q, T) => { Q.air(0, T, [380, 2100], 0.8, 1.1, { e: 'swell' }); Q.tone(0, T, u => 392 * (1 + 0.335 * u * u), 0.5, { w: 0, e: 'arc', vib: [5, 0.015] }); },
      /* Pearl volley: three pearls, each bouncing twice as it settles */
      (Q, T) => { [1047, 1319, 1568].forEach((f, k) => { const t = k * T / 3; [[0, 1], [0.13, 0.55], [0.215, 0.34]].forEach(([dt, a]) => Q.bell(t + dt * T, 0.16, f, a * (0.8 + 0.15 * k), { glass: 1 })); Q.drop(t, f * 0.5, 0.35, 0.08); }); Q.beats(0.86 * T, 0.14 * T, 5, 0.8, (t, i, u) => Q.bell(t, 0.06, 1568, 0.4 + 0.5 * u, { glass: 1 })); },
      /* Floodplain: two streams, one running up, one running down */
      (Q, T) => { Q.air(0, T, [600, 1900], 1.4, 0.9, { e: 'rise', am: [6.5, 0.5] }); Q.air(0, T, [3600, 1100], 1.4, 0.7, { e: 'rise', am: [9, 0.5] }); for (let i = 0; i < 16; i++) Q.drop(i * T / 16, i % 2 ? 560 + 34 * i : 1500 - 50 * i, 0.55 + 0.03 * i, 0.07); },
      /* Undertow: bubbles going down, thick and round, round a whirl that turns faster */
      (Q, T) => { Q.beats(0, T, 13, 0.93, (t, i, u) => Q.tone(t, 0.09, [820 * Math.pow(0.93, i), 1500 * Math.pow(0.93, i)], 0.8 + 0.4 * u, { e: 'hit' })); Q.tone(0, T, u => 392 - 170 * u + 60 * Math.sin(TAU * (2 * u + 3 * u * u)), 0.42, { w: 1, e: 'rise' }); Q.air(0.3 * T, 0.7 * T, 520, 2.4, 0.5, { e: 'swell', am: [u => 4 + 12 * u, 0.9] }); },
      /* Moon basin: a far song under the water, a fifth above it, and the ring drawing in */
      (Q, T) => { Q.tone(0, 0.62 * T, u => 330 * (1 + 0.5 * Math.sin(Math.PI * u)), 0.7, { w: 0, e: 'arc', vib: [4.5, 0.012] }); Q.tone(0.34 * T, 0.66 * T, u => 494 * (1 + 0.5 * Math.sin(Math.PI * 0.7 * u)), 0.6, { w: 0, e: 'rise', vib: [5, 0.012] }); Q.beats(0.3 * T, 0.7 * T, 14, 0.88, (t, i, u) => Q.bell(t, 0.12, 1976 - 60 * i, 0.12 + 0.24 * u, { glass: 1 })); },
    ],
  };
  /* ---- the seven calls: [seconds, (Q, T)] ---- */
  const CALL = {
    /* a bison's bellow with stone in it, two hoof-falls after */
    thornwake: [2.0, (Q, T) => { Q.sing(0, 1.35, u => 128 * (1 + 0.45 * Math.sin(Math.PI * Math.min(1, u * 1.2))), 1.2, 'o', { v: 0.03 }); Q.tone(0.05, 1.3, u => 256 * (1 + 0.45 * Math.sin(Math.PI * Math.min(1, u * 1.2))), 0.4, { w: 2, am: [27, 0.6], lp: 1400 }); Q.air(0, 1.3, [500, 340], 1, 0.4); Q.knock(1.45, 170, 1.2, 0.16, 4); Q.knock(1.72, 150, 1.4, 0.2, 4); }],
    /* a troop leader's hoots, up, up, up, and a slap of the hand */
    raku: [1.7, (Q, T) => { [0, 0.26, 0.5, 0.72].forEach((t, i) => Q.sing(t, 0.22, [330 + 70 * i, 560 + 110 * i], 0.9, i < 3 ? 'u' : 'a')); Q.sing(0.92, 0.45, u => 900 - 380 * u, 1.1, 'a', { v: 0.05 }); Q.knock(1.45, 420, 1.3, 0.12, 5); Q.crackle(1.4, 0.3, 9, 3800, 0.8); }],
    /* one cracked bell, and voices that begin after it and stop before it does */
    hollowcantor: [2.6, (Q, T) => { Q.bell(0, 2.6, 311, 1); Q.bell(0.02, 2.4, 329, 0.4); for (const f of [311, 370, 466]) Q.sing(0.55, 1.3, f, 0.3, 'u'); Q.bell(1.7, 0.9, 622, 0.25); }],
    /* two halves of a phrase on glass, wings opened between them */
    vesperax: [1.9, (Q, T) => { [[0, 1319], [0.14, 1661], [0.28, 1976]].forEach(([t, f]) => Q.bell(t, 0.7, f, 0.7, { glass: 1 })); Q.tone(0.5, 0.5, [260, 420], 0.5, { w: 2, am: [38, 0.8], lp: 3000 }); [[1.02, 1976], [1.16, 1661], [1.3, 1245]].forEach(([t, f]) => Q.bell(t, 0.6, f, 0.7, { glass: 1 })); Q.air(0.5, 0.6, [2500, 6500], 4, 0.4); }],
    /* a hunting horn's rising fourth over a growl, answered by the sky */
    orivane: [2.3, (Q, T) => { [[0, 0.5, 330], [0.48, 1.1, 440]].forEach(([t, d, f]) => { for (const m of [1, 1.005, 2]) Q.tone(t, d, f * m, 0.36 / Math.sqrt(m), { w: 2, e: 'arc', lp: u => 900 + 1600 * Math.sin(Math.PI * u) }); }); Q.sing(0, 1.5, 110, 0.6, 'a', { v: 0.04 }); Q.air(1.45, 0.85, [2600, 300], 0.6, 1.1, { e: 'hit' }); Q.crackle(1.35, 0.4, 16, 4600, 1); }],
    /* a kite's cry, twice, drawn out by the wind */
    sirocca: [1.9, (Q, T) => { Q.tone(0, 0.55, u => 2300 * (1 + 0.28 * Math.sin(Math.PI * u) - 0.35 * u), 0.8, { w: 1, vib: [13, 0.02] }); Q.tone(0.6, 1.1, u => 2700 * (1 - 0.55 * u), 0.8, { w: 1, vib: [9, 0.025] }); Q.air(0.1, 1.8, u => 900 + 1400 * Math.sin(Math.PI * u), 1.4, 0.7); }],
    /* a long song from under the river; drops fall off it */
    nacrecoil: [2.4, (Q, T) => { Q.tone(0, 1.5, u => 294 * (1 + 0.5 * Math.sin(Math.PI * u * 0.9)), 0.9, { w: 0, vib: [4.6, 0.014] }); Q.tone(0.5, 1.6, u => 587 * (1 + 0.2 * Math.sin(Math.PI * u)), 0.45, { w: 0, vib: [5.2, 0.014] }); Q.air(0, 2.2, u => 500 + 700 * Math.sin(Math.PI * u), 0.8, 0.35); [1.7, 1.86, 2.0, 2.2].forEach((t, i) => Q.drop(t, 760 + 180 * i, 0.6 - 0.1 * i, 0.09)); }],
  };
  /* ---- the seven blows, a quarter of a second each ---- */
  const BLOW = {
    thornwake: Q => { Q.knock(0, 130, 1.3, 0.22, 4); Q.air(0, 0.2, [1100, 260], 0.8, 0.9, { e: 'hit' }); }, raku: Q => { Q.knock(0, 240, 1.2, 0.14, 4); Q.crackle(0.02, 0.18, 9, 3600, 1); Q.air(0, 0.16, [2200, 500], 1, 0.7, { e: 'hit' }); },
    hollowcantor: Q => { Q.bell(0, 0.26, 220, 1.1); Q.knock(0, 180, 0.8, 0.14, 3); }, vesperax: Q => { Q.air(0, 0.12, [7000, 2400], 2, 1.1, { e: 'hit' }); Q.bell(0, 0.24, 1760, 0.6, { glass: 1 }); Q.knock(0, 300, 0.6, 0.08, 4); },
    orivane: Q => { Q.air(0, 0.24, [5200, 400], 0.6, 1.3, { e: 'hit' }); Q.tone(0, 0.12, [1800, 160], 0.7, { w: 3, e: 'hit' }); Q.crackle(0.05, 0.18, 7, 4600, 0.9); }, sirocca: Q => { Q.air(0, 0.22, [3400, 700], 1.6, 1.3, { e: 'hit' }); Q.tone(0, 0.12, [1300, 420], 0.5, { w: 1, e: 'hit' }); },
    nacrecoil: Q => { Q.air(0, 0.25, [1500, 480], 0.7, 1.1, { e: 'hit' }); Q.drop(0.02, 300, 0.8, 0.1); Q.drop(0.11, 620, 0.5, 0.08); },
  };
  const ids = Object.keys(W);
  const FALL = {};      /* (vNEXT HD: a guest's: 339b) */
  return {
    SR, PEAK, LOUD, ids,
    /* vNEXT HD: the voice of a beast that is not the forest's (its six warnings, call, blow, fall): kept beside, not counted in ids */
    guest(id, w, call, blow, fall) { W[id] = w; CALL[id] = call; BLOW[id] = blow; if (fall) FALL[id] = fall; }, fall(id) { const c = FALL[id]; if (!c) return null; const Q = sheet(c[0], 150); c[1](Q, c[0]); return level(Q.out()); },
    warn(id, ix, lead) { const f = W[id] && W[id][ix]; if (!f || !(lead > 0.1)) return null; const T = Math.min(4, lead), Q = sheet(T, 7 + ids.indexOf(id) * 6 + ix); f(Q, T); return level(Q.out()); },
    arrive(id) { const c = CALL[id]; if (!c) return null; const Q = sheet(c[0], 90 + ids.indexOf(id)); c[1](Q, c[0]); return level(Q.out()); },
    blow(id) { const f = BLOW[id]; if (!f) return null; const Q = sheet(0.26, 120 + ids.indexOf(id)); f(Q); return level(Q.out(), LOUD * 0.8); },
    /* the seconds from the wind-up's start to the first blow, from a boss's own rules (AF_BOSS.def); a rule that cannot be asked so early: the wind-up */
    lead(spec, ix) { const M = spec.data.moves[ix], mv = spec.moves[ix]; let t0 = 0; try { const c = { ix, mv, M, b: { x: 0, y: 0, a: 0, r: spec.r, own: {} }, t: 0, ph: 0, tgt: null, tx: 4, ty: 0, side: 1, extra: 0 }; AF_BOSS.frame(c, 0, 0, 0); if (mv.begin) mv.begin(c); t0 = AF_VOICE.first(mv.subs(c)); } catch (e) { t0 = 0; } return M.w + t0; },
    first(subs) { let t = Infinity; for (const s of subs || []) if (s.t0 < t) t = s.t0; return t > 0 && t < 2.5 ? t : 0; },
  };
})();
