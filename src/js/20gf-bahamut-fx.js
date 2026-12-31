/* ---------- (BH) Bahamut's effects on the GPU: the effect engine (BAHA_FX.create(H), made by 20gd BAHA_MOVES, shared with 20ge) ----------
   Pictures only: nothing here deals damage or decides a hit. The moves (20gd / 20ge) resolve their blows on the fight's own clock and tell
   this engine what happened; it draws from the same numbers, and from his real joints (H.anW: the model's anchors, picture-plane world units).
   Everything recurring lives in fixed pools of typed arrays (ribbon samples, the tail's swept samples, the tail tip's arc, events, particles)
   that are aged every frame and never allocate while a fight plays; a full pool replaces its oldest entry.
     Scarlet Cross   each blade's cutting edge (bladeRoot .. bladeTip) is recorded as it swings (a smear of light along the real blade), and the
                     crescent it looses carries on as an edge travelling the floor: ONE triangle strip between successive samples of that edge
                     (1380: a white-hot leading line, plasma streaming off it, a wake fraying into flecks). Where the second cut crosses the
                     first: the X's two strokes fading from their ends (1381), a blinding four-pointed flash (1409), a fan of gold sparks along
                     the second cut (1382, and pooled sparks), embers, and the X scorched into the floor for a moment (1400).
     Aether Bind     the ribbons are the model's own eight tendrils (posed through S.tendrils); here: the pulses that race down each as it
                     tightens, two woven loops cinching round each captive (1383) with showers of sparks, a scarlet rune circle turning at the
                     gathering centre (1401), and the snap: a sharp ring, cracks of light across the floor (1402), streaks recoiling up the lines.
     Eclipse Sweep   the tail's anchors (tail0..11) are recorded through the turn and carried out to the hit radius along the front's own
                     angle: over that swept path a dark core (1403) under a gold corona whose bright edge leads (1384); the floor lit under the
                     passing edge (1385: a true circle, where the hits are); a skirt of dust, grit and pebbles that settles (1390 / 1391), gold
                     motes; the tail tip's own path left as an arc of light through its delayed flick (1404).
     Starfall        a pulse from each wing tip lights its sigil; six sigils overhead, engraved rings turning against each other round a band
                     of glyphs and a hexagram (1386), each throwing a soft cone of light down (1405); the marked circles on the floor (1387); the
                     targeting line sharpening into a white-gold lance with a scarlet helix wound behind it (1388); a compact white impact
                     (1389), a ring and a brief light on the floor, fragments; the last with a broader corona.
     Arrival         the Star Core's blue-white ignition (1409), light running out along each wing as it unfolds, scarlet motes shed from the
                     tips, a ring across the floor at the roar. Dismissal: he goes to embers from every joint.
   Final Judgement's volumes are M3 below: a few resident 3D meshes (a sphere, a column, tori) built once and drawn many times with their own
   transforms through GLM_FXV (20k5uz: the volumes' own small program on the mesh system's context and depth buffer: a billowing displacement
   in the vertex stage, fire and smoke in the fragment stage); 20ge places them. Without the painter (no WebGL, a software rasteriser) every
   effect has a plain 2D picture. Fewer effects (lowFx) thins the particles and the decorative extras; reduced motion removes flashes and
   shakes (the moves ask). */
const BAHA_FX = (() => {
  const { sin, cos, hypot, max, min, abs, floor, PI, sqrt, atan2, exp, pow } = Math, TAU = PI * 2;
  const cl = u => (u < 0 ? 0 : u > 1 ? 1 : u), lerp = (a, b, u) => a + (b - a) * u, sstep = (a, b, x) => { const u = cl((x - a) / (b - a)); return u * u * (3 - 2 * u); }, eout = u => 1 - pow(1 - cl(u), 3), bump = (t, a, b, c, d) => sstep(a, b, t) * (1 - sstep(c, d, t));
  const K = { RIB: 1380, XM: 1381, FAN: 1382, LOOP: 1383, FRONT: 1384, LIT: 1385, SIG: 1386, MARK: 1387, LANCE: 1388, IMP: 1389, GRIT: 1390, PEB: 1391, ORB: 1392, RING: 1393, BEAM: 1394, BURST: 1395, SHOCK: 1396, COLL: 1397, FRAG: 1398, BLOOM: 1399,
    SCOR: 1400, RUNE: 1401, CRACK: 1402, UMBRA: 1403, ARC: 1404, CONE: 1405, BOLT: 1406, HALO: 1407, ASH: 1408, FLARE: 1409 };
  const MK = { plasma: 0, column: 1, cap: 2, ring: 3, dust: 4 };   // (the volumes' kinds in GLM_FXV's fragment stage)

  /* ===== vertices straight into the painter's batch (its format: x y u v kind r g b a q0 q1 q2), for the strips, the laid-over kinds and the kinds that take extra numbers in r g b ===== */
  function room(Q, solid, nv) { const ka = solid ? 'smk' : 'lit', n = solid ? Q.ns : Q.nl; let A = Q[ka]; if ((n + nv) * 12 > A.length) { let L = A.length; while (L < (n + nv) * 12) L *= 2; const q = new Float32Array(L); q.set(A); A = q; Q[ka] = q; } return A; }
  function vtx(Q, A, o, x, y, u, v, kind, r, g, b, a, q0, q1, q2) { A[o] = Q.X(x, y); A[o + 1] = Q.Y(x, y); A[o + 2] = u; A[o + 3] = v; A[o + 4] = kind; A[o + 5] = r; A[o + 6] = g; A[o + 7] = b; A[o + 8] = a > 1 ? 1 : a; A[o + 9] = q0; A[o + 10] = q1; A[o + 11] = q2; return o + 12; }
  const QV = [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]];
  /* a laid-over quad (dust, pebbles, scorch, ash): centre, half axes, colour 0..1 */
  function solidQuad(Q, kind, x, y, ux, uy, vx, vy, r, g, b, a, q0, q1, q2) { if (!(a > 0.004)) return; const A = room(Q, true, 6); let o = Q.ns * 12; for (let j = 0; j < 6; j++) { const su = QV[j][0], sv = QV[j][1]; o = vtx(Q, A, o, x + ux * su + vx * sv, y + uy * su + vy * sv, su, sv, kind, r, g, b, a, q0 || 0, q1 || 0, q2 || 0); } Q.ns += 6; }
  /* a quad of light whose kind reads three more numbers from r g b */
  function litQuad(Q, kind, x, y, ux, uy, vx, vy, a, q0, q1, q2, c0, c1, c2) { if (!(a > 0.004)) return; const A = room(Q, false, 6); let o = Q.nl * 12; for (let j = 0; j < 6; j++) { const su = QV[j][0], sv = QV[j][1]; o = vtx(Q, A, o, x + ux * su + vx * sv, y + uy * su + vy * sv, su, sv, kind, c0 || 0, c1 || 0, c2 || 0, a, q0 || 0, q1 || 0, q2 || 0); } Q.nl += 6; }

  /* ===== FXC: the cloud of Final Judgement as ONE ray-marched volume (fire and smoke), one quad a frame =====
     Its own small program on the mesh system's context (GLM.canvas: no second WebGL context), compiled in the background as he arrives and drawn once into a 16 px pass then.
     The world here is the volumes' (x right, y toward the view, z up, tiles, round the impact; the same oblique view). The shape is a distance: a rolling ring and a dome (the cap), a flared
     stem, a low ring of dust rolling out on the ground, the fireball; its surface is pushed out by billows (|noise| in four sizes, so round heads with sharp creases between them) that ROLL
     (the cap's round its own ring, the stem's upward and twisting, the ground ring's outward), and the density rises over about half a tile, so every silhouette is soft. The march walks by
     the distance in clear air and in short steps inside. Colour is heat: near the stem, under the cap and down in the creases it burns white, gold, orange; the outer heads are dark red smoke
     lit from the fire's side. uS [cap height, cap radius, cap thickness, stem radius], uG [ground ring's radius, its height, the fireball's radius, how far it has burnt out], uH [heat, cooled
     0..1, torn 0..1, clock since the detonation], uHim his own place (x, y, radius on the screen plane) and how much thinner the smoke is there. Nothing is kept clear for the Cocopet or anyone else: the blast covers whoever stands in it. Premultiplied, laid over */
  const FXC = (() => {
    const VS = 'attribute vec2 aP; uniform vec4 uB; varying vec2 vS; void main() { vS = mix(uB.xy, uB.zw, aP); gl_Position = vec4(aP.x * 2.0 - 1.0, 1.0 - aP.y * 2.0, 0.0, 1.0); }';
    const FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vS; uniform vec4 uS, uG, uH, uHim; uniform vec3 uQ;
float h3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h3(i), h3(i + vec3(1.0, 0.0, 0.0)), f.x), mix(h3(i + vec3(0.0, 1.0, 0.0)), h3(i + vec3(1.0, 1.0, 0.0)), f.x), f.y), mix(mix(h3(i + vec3(0.0, 0.0, 1.0)), h3(i + vec3(1.0, 0.0, 1.0)), f.x), mix(h3(i + vec3(0.0, 1.0, 1.0)), h3(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z); }
float sm(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
/* a billow: round heads, sharp creases (0 in a crease .. 1 on a head) */
float bl(vec3 p) { float v = n3(p) * 2.0 - 1.0; return min(1.0, sqrt(v * v + 0.012) * 1.75 - 0.12); }
/* the parts' distances: x the cap, y the stem, z the ground ring, w the fireball */
vec4 parts(vec3 p, float r) { float zc = uS.x, Rc = uS.y, rl = uS.z, q = p.z - zc;
  float t = length(vec2(r - Rc * 0.6, (q + rl * 0.12) * 1.12)) - rl * 0.92, d = (length(vec2(r / (Rc * 0.7), (q - rl * 0.1) / (rl * 1.32))) - 1.0) * rl;
  float cap = sm(t, d, rl * 0.45), h = clamp(p.z / max(zc, 0.5), 0.0, 1.0), rw = uS.w * (0.86 + 0.9 * exp(-p.z * 0.8) + (uQ.z > 4.5 ? 2.5 * h * h * h * h * h + 0.9 * exp(-p.z * 1.7) : 1.3 * h * h * h * h));
  float st = max((r - rw) * 0.85, max(-p.z - 0.1, p.z - zc - 0.2));
  float g = length(vec2((r - uG.x * 0.74) * 0.6, p.z - uG.y * 0.35)) - uG.y; g = max(g, -p.z - 0.15);
  return vec4(cap, st, g, length(p - vec3(0.0, 0.0, uG.z * 0.5)) - uG.z); }
/* the billowed surface: returns [distance less its billows, how deep in a crease 0..1, which part 0 cap 1 stem 2 ground] */
vec3 field(vec3 p, float oct) { float r = length(p.xy), T = uH.w; vec4 d = parts(p, r); vec2 az = p.xy / max(r, 0.05); vec3 q; float amp, wh;
  if (d.y < d.x && d.y < d.z) { float tw = p.z * 0.35 - T * 1.1, c = cos(tw), s = sin(tw); q = vec3(p.x * c - p.y * s, p.x * s + p.y * c, p.z * 0.55 - T * 3.4) * 1.25; amp = 0.5; wh = 1.0; }
  else if (d.x < d.z) { vec2 o = vec2(r - uS.y * 0.6, p.z - uS.x); float ro = (0.55 * (1.0 - exp(-T * 1.1)) + 0.1 * T) * smoothstep(0.0, uS.y * 0.9, r), c = cos(ro), s = sin(ro); o = vec2(o.x * c + o.y * s, o.y * c - o.x * s); q = vec3(az * max(0.0, uS.y * 0.6 + o.x), o.y - T * 0.45) * 0.78; amp = 1.7; wh = 0.0; }
  else { q = vec3(az * (r - T * 1.2), p.z * 1.1 + T * 0.5) * 0.9; amp = 1.3; wh = 2.0; }
  if (uQ.z > 4.5 && wh != 1.0) q = vec3(q.x * 0.36 + q.y * 0.48 - q.z * 0.80, -q.x * 0.80 + q.y * 0.60, q.x * 0.48 + q.y * 0.64 + q.z * 0.60); /* (v722: off the grid's own axes) */
  q += uQ.x; float a = bl(q), b = bl(q * 2.13 + 5.1), n = a * 0.54 + b * 0.31; if (oct > 2.5) n += bl(q * 4.4 + 9.7) * 0.11; else n += 0.055; if (oct > 3.5) n += n3(q * 8.9 + 2.3) * 0.05; else n += 0.025;
  float dd = min(min(d.x, d.y), d.z); dd = sm(dd, min(d.x, min(d.y, d.z)) + 0.0, 0.01); if (uQ.z > 4.5) { dd = sm(sm(d.x, d.y, 1.5), d.z, 1.1); n += (bl(q * 8.3 + 1.7) - 0.5) * 0.085; } float tear = uQ.z > 4.5 ? uH.z * 1.5 : uH.z * (1.1 + 1.6 * n3(q * 0.8 + 3.3)) * (wh == 1.0 ? 1.7 : 1.0);
  return vec3(dd - amp * (n - 0.42) + tear, 1.0 - smoothstep(0.05, 0.6, a * 0.5 + b * 0.5), wh); }
/* threads of fire: the noise's middle line, on axes that lie across the grid's own and bent by a second one, so that no thread runs straight */
float thr(vec3 p, float w) { p = vec3(p.x * 0.36 + p.y * 0.48 - p.z * 0.80, -p.x * 0.80 + p.y * 0.60, p.x * 0.48 + p.y * 0.64 + p.z * 0.60); float a = n3(p * 0.9 + 3.1); p += 1.15 * (vec3(a, n3(p * 1.1 + 8.7), 1.0 - a) - 0.5); float v = n3(p) * 0.66 + n3(p * 2.17 + 5.3) * 0.34; return smoothstep(w, 0.0, abs(v - 0.5)); }
vec3 heat(float T) { vec3 c = mix(vec3(0.05, 0.004, 0.008), vec3(0.42, 0.018, 0.02), smoothstep(0.0, 0.2, T)); c = mix(c, vec3(0.95, 0.13, 0.04), smoothstep(0.16, 0.42, T)); c = mix(c, vec3(1.0, 0.46, 0.09), smoothstep(0.38, 0.64, T)); c = mix(c, vec3(1.0, 0.8, 0.36), smoothstep(0.6, 0.86, T)); return mix(c, vec3(1.0, 0.97, 0.88), smoothstep(0.82, 1.15, T)); }
void main() {
  vec3 V = vec3(0.0, 0.9325, 0.361), o = vec3(vS.x, vS.y * 0.361, -vS.y * 0.9325); float zc = uS.x, Rc = uS.y, rl = uS.z, far = max(max(Rc, uG.x), uG.z) + 2.5;
  /* outside the cloud's own outline on the screen nothing is marched */
  float up = -vS.y; if (abs(vS.x) > far || up > max((zc + rl * 1.8) * 0.94 + far * 0.36, uG.z * 1.6 + 1.2) || up < -far * 0.42 - 1.0) { gl_FragColor = vec4(0.0); return; }
  float s = far * 1.02, jit = h3(vec3(gl_FragCoord.xy, 3.7)) /* (v675: grain, not lines) */, N = uQ.y; vec3 C = vec3(0.0); float A = 0.0; s -= jit * 0.24;
  vec3 K = vec3(0.0, 0.0, zc - rl * 0.75);
  float him = uHim.w > 0.0 ? uHim.w * (1.0 - smoothstep(0.1, 1.5, length((vS - uHim.xy) / vec2(uHim.z * 1.25, uHim.z)))) : 0.0;   /* (his side of the blast thins first: he comes back through it) */
  for (int i = 0; i < 112; i++) { if (float(i) >= N || s < -far * 1.02 || A > 0.975) break; vec3 p = o + V * s; if (p.z < -0.6) { if (V.z * 1.0 > 0.0) break; }
    float r = length(p.xy); vec4 d0 = parts(p, r); float dm = min(min(d0.x, d0.y), d0.z), fb = d0.w;
    if (min(dm, fb) > 1.6) { s -= max(0.35, min(dm, fb) - 1.1); continue; }
    float st = (0.22 + 0.91 / N * float(i)) * (0.92 + 0.16 * fract(jit * 7.31 + float(i) * 0.618)), dens = 0.0, T = 0.0, lit = 0.0, rim = 0.0; vec3 f = vec3(9.0, 0.0, 0.0);
    if (dm < 1.6) { f = field(p, uQ.z); if (him > 0.0 && (f.z < 0.5 || f.z > 1.5)) f.x += him * (0.15 + 3.4 * smoothstep(0.2, 0.75, n3(p * 0.62 + vec3(uQ.x, 0.0, -uH.w * 0.5)) + 0.35 * (him - 0.6))); dens = smoothstep(0.3, -0.6, f.x) * (1.0 - 0.75 * uH.z);
      if (uQ.z > 4.5) { /* v676: the film's cloud keeps an edge as it cools, and goes as smoke goes: holes open in it, fine ones, drawn upward, until only threads are left (it used to grow thin all over, like a picture taken away) */
        dens = smoothstep(mix(0.3, 0.12, uH.y), mix(-0.6, -0.34, uH.y), f.x); if (uH.z > 0.001 && dens > 0.004) { vec3 w = vec3(p.xy, p.z * 0.62 - uH.w * 0.9); w.xy += 0.5 * (vec2(n3(w * 0.9 + 4.0), n3(w * 0.9 + 9.0)) - 0.5); float h = n3(w * 0.85 + uQ.x) * 0.46 + n3(w * 2.1 + 7.0) * 0.32 + n3(w * 4.7 + 2.0) * 0.22, e = mix(0.16, 0.92, uH.z) + smoothstep(0.0, 0.25, uH.z) * (0.17 - 0.30 * clamp(p.z / max(zc, 1.0), 0.0, 1.0) - 0.10 * exp(-r * r / (uS.w * uS.w * 0.5))) /* (from the ground up: the foot goes first, the stem is drawn up into the cap and never parts from it) */; dens *= smoothstep(e - 0.02, e + 0.10, h); rim = smoothstep(e + 0.12, e + 0.02, h) * smoothstep(0.0, 0.2, uH.z); if (dens < 0.004) st *= 1.7; } } }
    if (dens > 0.004) { vec3 l = K - p; float dl = length(l); vec3 ln = l / max(dl, 0.01); float nr = exp(-dl * dl / (rl * rl * 5.5)), ax = exp(-r * r / (uS.w * uS.w * 2.6)), und = smoothstep(0.35, -0.9, (p.z - zc) / rl), low = exp(-p.z * 0.55) * exp(-max(0.0, r - 2.0) * 0.28);
      vec3 ld = f.z > 1.5 ? normalize(vec3(-p.xy / max(r, 0.3) * 0.8 + vec2(0.0, 0.35), 0.75)) : vec3(-0.38, 0.66, -0.65);   /* (the light on the heads: the ground's fire from below and before for the cap, the stem's and the cap's for the ring) */
      float sh = smoothstep(-0.25, 1.0, field(p + ld * 0.9, 2.0).x - f.x);
      float deep = smoothstep(0.1, -1.1, f.x);
      if (f.z < 0.5) T = 0.1 + 0.5 * nr + 0.3 * und + 0.42 * sh * (0.55 + 0.45 * max(und, nr)) + 0.16 * f.y * (0.3 + 0.7 * nr) + 0.12 * deep - 0.2 * (1.0 - sh) - 0.1 * smoothstep(-0.2, 1.0, (p.z - zc) / rl);
      else if (f.z < 1.5) T = 0.9 + 0.55 * exp(-r * r / (uS.w * uS.w * 0.8)) + 0.08 * f.y + (uQ.z > 4.5 ? 0.95 : 0.35) * (n3(vec3(p.xy * 2.2, p.z * 0.7 - uH.w * 4.0)) - 0.5) - 0.42 * smoothstep(0.55, 1.1, r / (uS.w * (0.86 + 0.9 * exp(-p.z * 0.8)))) * (1.0 - 0.7 * f.y) + 0.12 * sh;
      else T = 0.02 + 0.5 * low + 0.46 * sh * (0.4 + 0.6 * exp(-max(0.0, r - 3.0) * 0.25)) + 0.1 * deep + 0.08 * f.y - 0.16 * (1.0 - sh) + 0.3 * (n3(vec3(p.xy * 0.9, uH.w * 0.8 + p.z)) - 0.5);
      float cool = f.z > 1.5 ? smoothstep(0.08, 0.6, uH.y) : 0.0; if (cool > 0.0) { float em = n3(vec3(p.xy * 0.7, p.z * 0.9 + uH.w * 0.4) + uQ.x); T = mix(T, 0.62 * smoothstep(0.52, 0.8, em) + 0.2 * exp(-max(0.0, r - 1.5) * 0.6) + 0.1 * sh, cool); }   /* (the ground ring cools to dark rolling smoke with embers of light in it) */
      if (uQ.z > 4.5) { /* cap, stem and ring share their heat where they meet, and all cool at one rate: what is left of the fire sinks into the creases as veins */
        float kc = smoothstep(-1.1, 1.1, d0.y - d0.x), kg = smoothstep(-1.0, 1.0, min(d0.x, d0.y) - d0.z), core = exp(-r * r / (uS.w * uS.w * 1.5)), Ts = 0.74 + 0.5 * core + 0.10 * f.y + 0.50 * (n3(vec3((p.x * cos(p.z * 0.45 - uH.w) - p.y * sin(p.z * 0.45 - uH.w)) * 2.1 + p.z * 0.6, p.y * 1.4, p.z * 0.7 - uH.w * 3.4)) - 0.5) + 0.10 * sh, Tc = 0.1 + 0.5 * nr + 0.3 * und + 0.42 * sh * (0.55 + 0.45 * max(und, nr)) + 0.16 * f.y * (0.3 + 0.7 * nr) - 0.2 * (1.0 - sh), Tg = 0.02 + 0.5 * low + 0.46 * sh * (0.4 + 0.6 * exp(-max(0.0, r - 3.0) * 0.25)) + 0.08 * f.y - 0.16 * (1.0 - sh);
        float Tm = mix(mix(Ts, Tc, kc), Tg, kg), tw = p.z * 0.45 - uH.w * 1.0, ct = cos(tw), sn = sin(tw), vein = 0.0; vec3 pv = mix(vec3(p.xy, p.z - uH.w * 0.5), vec3(p.x * ct - p.y * sn, p.x * sn + p.y * ct, p.z * 0.45 - uH.w * 1.6), (1.0 - kc) * (1.0 - kg)); if (uH.y > 0.05 && A < 0.75) vein = thr(pv * 1.25 + uQ.x, 0.060) * 0.85 + thr(pv * 2.9 + 1.7, 0.050) * 0.40; float by = mix(1.0, 0.80, kc) * (0.45 + 0.55 * exp(-max(0.0, r - 2.0) * 0.22));
        T = mix(T, mix(Tm, Tm * (0.42 - 0.20 * kg) * (0.35 + 1.5 * smoothstep(0.28, 0.75, n3(pv * 0.9 + 6.0) * 0.6 + n3(pv * 2.3 + 2.0) * 0.4)) + (vein * (0.55 + 0.35 * f.y) + 0.22 * core) * by, smoothstep(0.0, 0.85, uH.y)), smoothstep(0.0, 0.25, uH.y)) * uH.x * (1.0 - 0.35 * uH.y - 0.30 * uH.z) + rim * 0.34; cool = max(cool * kg, smoothstep(0.25, 1.0, uH.y) * 0.8); }
      else T *= uH.x * (1.0 - uH.y * (0.62 - 0.3 * f.y)); lit = 0.35 + 0.65 * sh;
      vec3 smoke = mix(mix(vec3(0.17, 0.03, 0.032), vec3(0.1, 0.036, 0.042), uH.y), uQ.z > 4.5 ? vec3(0.27, 0.095, 0.070) : vec3(0.17, 0.085, 0.088), cool) * (0.35 + 1.7 * lit), c = heat(T) * (0.8 + 0.35 * lit) * (1.0 - cool * (1.0 - smoothstep(0.08, 0.34, T))) + smoke * (1.0 - smoothstep(0.1, 0.5, T));
      float a = 1.0 - exp(-dens * 3.4 * st); C += (1.0 - A) * a * c; A += (1.0 - A) * a; }
    if (uQ.z > 4.5 && fb < 1.3 && uG.w < 0.99) { /* v722, the film's fireball: a skin of boiling heads that roll outward, soot on every head, white fire in the cracks between them and under the skin where it is torn */ vec3 dv = p - vec3(0.0, 0.0, uG.z * 0.5); float rr = length(dv); vec3 nq = dv / max(rr, 0.1), q = nq * (2.7 + 0.5 * uG.z) + nq * (rr - uH.w * 3.0) * 0.5 + uQ.x; q = vec3(q.x * 0.36 + q.y * 0.48 - q.z * 0.80, -q.x * 0.80 + q.y * 0.60, q.x * 0.48 + q.y * 0.64 + q.z * 0.60); q += 1.5 * (vec3(n3(q * 0.7 + 3.0), n3(q * 0.7 + 11.0), n3(q * 0.7 + 21.0)) - 0.5); vec3 q2 = vec3(q.y * 0.8 + q.z * 0.6, q.x, -q.y * 0.6 + q.z * 0.8) * 2.2 + 4.0, q3 = vec3(q2.x * 0.6 - q2.y * 0.8, q2.x * 0.8 + q2.y * 0.6, q2.z) * 2.1 + 5.0; float b1 = bl(q), b2 = bl(q2), b3 = bl(q3), b = b1 * 0.54 + b2 * 0.30 + b3 * 0.16, f2 = fb - (b - 0.42) * (0.55 + 0.26 * uG.z) + uG.w * (0.5 + 0.9 * uG.z) * (0.45 + 1.1 * (1.0 - b)), e = smoothstep(0.24, -0.40, f2) * (1.0 - uG.w * uG.w * uG.w); /* (it does not grow pale: it is torn from its skin inward) */
      if (e > 0.004) { float sk = smoothstep(-1.15, 0.05, f2), hd = smoothstep(0.16, 0.66, b), TT = mix(1.12, mix(1.02, 0.13, hd), sk) * (1.10 - 0.50 * uG.w) - 0.16 * nq.z * sk, a = 1.0 - exp(-e * 3.1 * st); vec3 c2 = heat(TT) + vec3(0.10, 0.034, 0.028) * sk * hd * (0.5 + 0.7 * b2); C += (1.0 - A) * a * c2; A += (1.0 - A) * a; } }
    else if (uQ.z <= 4.5 && fb < 0.9 && uG.w < 0.99) { float nz = n3(p * 1.1 + vec3(uQ.x, 0.0, -uH.w * 2.2)) * 0.65 + n3(p * 2.7 - vec3(0.0, uQ.x, uH.w * 3.0)) * 0.35, e = smoothstep(0.55, -0.7, fb + (nz - 0.5) * 1.7) * (1.0 - uG.w); if (e > 0.004) { float TT = (0.58 + 0.75 * smoothstep(0.5, -0.32 * uG.z, fb + (nz - 0.5) * 2.4)) * (1.12 - 0.5 * uG.w), a = 1.0 - exp(-e * 1.7 * st); C += (1.0 - A) * a * heat(TT); A += (1.0 - A) * a; } }
    s -= st; }
  gl_FragColor = vec4(min(C, vec3(1.0)), A); }`;
    const UN = ['uB', 'uS', 'uG', 'uH', 'uHim', 'uQ'], ST = { W: 0, H: 0, draws: 0 }; let gl = null, pr = null, pend = null, par = null, buf = null, U = null, bad = false;
    const ctx = () => { try { if (typeof GLM === 'undefined' || !GLM.skinOk) return null; let cv = GLM.canvas; if (!cv && typeof GLM_FXV !== 'undefined') { GLM_FXV.ok(false); cv = GLM.canvas; } if (!cv) return null; const g = cv.getContext('webgl2') || cv.getContext('webgl'); return g && !g.isContextLost() ? g : null; } catch (e) { return null; } };
    function link() { const p = pend; pend = null; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { bad = true; try { console.warn('Bahamut cloud: ' + gl.getProgramInfoLog(p) + ' | ' + String(gl.getShaderInfoLog(p.fs)).slice(0, 500)); } catch (e) {} return false; } U = {}; for (const n of UN) U[n] = gl.getUniformLocation(p, n); pr = p;
      buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); return true; }
    /* can the cloud be drawn now? The first ask starts the compile (in the background where the driver can; `wait` finishes it); a context lost and restored starts again */
    function ok(wait) { if (bad) return false; const g = ctx(); if (!g) return false; if (g !== gl) { gl = g; pr = pend = null; } if (pr) { if (gl.isProgram(pr)) return true; pr = null; } if (pend && !gl.isProgram(pend)) pend = null;
      if (!pend) { const sh = (t, x) => { const q = gl.createShader(t); gl.shaderSource(q, x); gl.compileShader(q); return q; }; const p = gl.createProgram(); p.fs = sh(gl.FRAGMENT_SHADER, FS); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, p.fs); gl.bindAttribLocation(p, 0, 'aP'); gl.linkProgram(p); pend = p; par = gl.getExtension('KHR_parallel_shader_compile'); if (par && !wait) return false; }
      if (!wait && par && !gl.getProgramParameter(pend, par.COMPLETION_STATUS_KHR)) return false; return link(); }
    /* one pass: W x H px of the canvas's lower left, box [x0, y0, x1, y1] the screen plane in tiles; the context's state is left as the mesh system's passes leave it */
    function render(W, Hh, box, S, G, HH, him, seed, steps, oct, wait) { if (!ok(wait)) return null; const cv = gl.canvas; if (cv.width < W || cv.height < Hh) { cv.width = max(cv.width, Math.ceil(W / 32) * 32); cv.height = max(cv.height, Math.ceil(Hh / 32) * 32); }
      if (typeof PERF !== 'undefined' && W > 16) PERF.copy(); gl.viewport(0, cv.height - Hh, W, Hh); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(0); gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.uniform4fv(U.uB, box); gl.uniform4fv(U.uS, S); gl.uniform4fv(U.uG, G); gl.uniform4fv(U.uH, HH); gl.uniform4fv(U.uHim, him); gl.uniform3f(U.uQ, seed, steps, oct); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.enableVertexAttribArray(1); gl.enableVertexAttribArray(2); gl.depthMask(true); gl.enable(gl.DEPTH_TEST); ST.W = W; ST.H = Hh; ST.draws++; return cv; }
    return { ok, render, stats: ST, get failed() { return bad; }, get ready() { return !!pr; }, bytes: VS.length + FS.length, VS, FS };
  })();

  function create(H) {
    const AIR = '#FF2410';   // (the aether's light in the air: scarlet on the warm side, so that it never turns pink over the cool floor)
    const T = H.T, sx = H.sx, sy = H.sy, lowFx = H.lowFx, rmo = H.rmo, X = H.X, COL = H.COL, CFG = H.CFG;
    const LQ = () => (lowFx() ? 0.5 : 1);
    /* his drawn size against the size these pictures were first tuned beside (BAHA_MOVES.BIG 0.73): what hangs on his body (sigils, flares, the sphere, the beam) grows with him; what marks the floor (hit circles, the rune) keeps the fight's own measures */
    const SK = () => { try { const b = typeof BAHA_MOVES !== 'undefined' && BAHA_MOVES.BIG; return b > 0 ? max(0.6, min(2.4, b / 0.73)) : 1; } catch (e) { return 1; } }, SKs = () => 0.35 + 0.65 * SK();   // (SKs: two thirds as fast, for what must not crowd the screen)
    let RS = 1 + ((Math.random() * 2147483640) | 0); const rnd = () => (RS = RS * 16807 % 2147483647) / 2147483647;   // (the pictures' own dice)
    const AW = { x: 0, y: 0, z: 0 }, AW2 = { x: 0, y: 0, z: 0 };
    const WNM = ['wingTip0L', 'wingTip0R', 'wingTip1L', 'wingTip1R', 'wingTip2L', 'wingTip2R'], SHN = ['shoulderL', 'shoulderR'], TRN = [], TTN = [], TNAME = [];
    for (let i = 0; i < 8; i++) { TRN.push('tendrilRoot' + i); TTN.push('tendrilTip' + i); } for (let i = 0; i < 12; i++) TNAME.push('tail' + i);
    const EMB = WNM.concat(TTN, ['head', 'hornCrest', 'clawL', 'clawR', 'star', 'bladeTipL', 'bladeTipR', 'tail2', 'tail5', 'tail8', 'tailTip', 'shoulderL', 'shoulderR']);   // (where he sheds embers as he goes)

    /* ===== ribbons: per crescent slot, a ring of edge samples (ax ay bx by born), newest first when drawn ===== */
    const NR = 6, NS = 16, RLIFE = 0.26, BLIFE = 0.13, RB = []; for (let i = 0; i < NR; i++) RB.push({ on: 0, cr: null, a: null, n: 0, h: 0, S: new Float32Array(NS * 5), end: -1, seed: 0, idx: 0, born: 0, t: 0, emT: 0 });
    /* the blades' own smears while they swing (before a crescent leaves): two per Bahamut, kept on the engine (one Bahamut at a time holds them) */
    const BT = [{ n: 0, h: 0, S: new Float32Array(NS * 5), end: -1, seed: 3.1, idx: 0 }, { n: 0, h: 0, S: new Float32Array(NS * 5), end: -1, seed: 7.7, idx: 1 }]; let clock = 0, bladeA = null;
    function push(R, ax, ay, bx, by) { const j = R.h * 5; R.S[j] = ax; R.S[j + 1] = ay; R.S[j + 2] = bx; R.S[j + 3] = by; R.S[j + 4] = clock; R.h = (R.h + 1) % NS; if (R.n < NS) R.n++; }
    function cut(a) { bladeA = a; ANI = a; BT[0].n = 0; BT[1].n = 0; }
    /* a crescent leaves: its ribbon begins with what its blade just drew in the air */
    function loose(cr, a) { const R = RB[cr.slot % NR]; R.on = 1; R.cr = cr; R.a = a; R.n = 0; R.h = 0; R.end = -1; R.seed = rnd() * 40; R.idx = cr.idx; R.born = clock; R.cast = cr.cast; R.emT = 0;
      /* it leaves the REAL blade: the blade's edge of this frame (bladeRoot .. bladeTip of the drawn body) is where the ribbon's edge begins, and over
         its first tiles of flight that edge opens into the crescent's own (edgeOf). One continuous edge: no facet between a swing and a crescent. */
      R.bl = 0; if (H.anW(a, cr.idx ? 'bladeRootR' : 'bladeRootL', AW) && H.anW(a, cr.idx ? 'bladeTipR' : 'bladeTipL', AW2)) { edgeOf0(cr, E4); const d0 = hypot(AW.x - E4[0], AW.y - E4[1]) + hypot(AW2.x - E4[2], AW2.y - E4[3]), d1 = hypot(AW2.x - E4[0], AW2.y - E4[1]) + hypot(AW.x - E4[2], AW.y - E4[3]);
        if (d0 <= d1) { R.b0 = AW.x; R.b1 = AW.y; R.b2 = AW2.x; R.b3 = AW2.y; } else { R.b0 = AW2.x; R.b1 = AW2.y; R.b2 = AW.x; R.b3 = AW.y; } R.bl = 1;
        for (let i = 0; i < 5 * LQ(); i++) { const u = rnd(); part(4, lerp(AW.x, AW2.x, u), lerp(AW.y, AW2.y, u), 0, cr.ux * (2 + rnd() * 4) + (rnd() - 0.5) * 2, cr.uy * (2 + rnd() * 4) + (rnd() - 0.5) * 2, 0, 0.25 + rnd() * 0.25, 0.6 + rnd() * 0.6); } } }
    /* the crescent's edge in picture-plane units: its two ends on the floor line it travels, lifted from the blade's height down to the target's */
    function edgeOf0(cr, out) { const cxp = cr.ox + cr.ux * cr.s, cyp = cr.oy + cr.uy * cr.s, z = lerp(CFG.hover.zAtk * 0.75, 0.5, cl(cr.s / 2.6)); out[0] = cxp - cr.ex * cr.half; out[1] = cyp - cr.ey * cr.half - z; out[2] = cxp + cr.ex * cr.half; out[3] = cyp + cr.ey * cr.half - z; }
    function edgeOf(cr, a, out, R) { edgeOf0(cr, out); if (R && R.bl) { const f = sstep(0, 2.4, cr.s), g = 1 - f; out[0] = out[0] * f + R.b0 * g; out[1] = out[1] * f + R.b1 * g; out[2] = out[2] * f + R.b2 * g; out[3] = out[3] * f + R.b3 * g; } }
    const E4 = [0, 0, 0, 0];

    /* ===== the tail's swept samples (Eclipse Sweep): a ring of 13 points a sample, from near his centre to the hit radius ===== */
    const TN = 13, TS = 112, TLIFE = 0.24, TB = { n: 0, h: 0, P: new Float32Array(TS * TN * 2), born: new Float32Array(TS), an: new Float32Array(TS), on: 0, seed: 0, a: null, cx: 0, cy: 0, R: 0, th: 0, dir: 1, swept: 0, lit: 0 };
    const FSPAN = 2.1;   /* (the wake's length behind the front, rad: its width is an angle, so it does not squeeze into a hard line as the tail slows) */
    const FLAG = 0.55;   /* (how far the front's inner end trails its outer end, rad) */
    /* the tail tip's own path (through the sweep and its delayed flick): an arc of light */
    const NT = 72, ALIFE = 0.3, TT = { n: 0, h: 0, P: new Float32Array(NT * 3), a: null, until: 0 };
    /* THE WAKE (what the Sweep looks like): one crescent on the floor along the path the drawn tail's tip really takes. That path is a circle seen obliquely (WSQ: its height against its width), and the tip trails the
       cast's own angle, so the light follows the tip itself and not the hit sector. A sample: the tip's angle round his place on that circle, its radius (eased: a whip's tremble is not the arc's), when, how strong */
    const NW = 96, WSQ = 0.57, WLIFE = 0.3, mkW = (an, a, w) => ({ an, amp: a, wid: w, n: 0, h: 0, th: new Float32Array(NW), r: new Float32Array(NW), born: new Float32Array(NW), k: new Float32Array(NW), id: -1, R: 0, cx: 0, cy: 0, dir: 1, a: null, until: 0, seed: 0 }), WK = mkW('tailTip', 1, 1), WK2 = mkW('tail8', 0.75, 0.8), WKS = [WK, WK2];   /* (the tip's, and inside it a slighter one from two thirds down the tail: on a phone the tip itself passes beyond the screen's side, and the turn's first half would show nothing) */
    function wakeStep(W, dt) { if (!W.a) return; if (clock > W.until + WLIFE) { W.a = null; W.n = 0; return; } if (clock > W.until || !H.anW(W.a, W.an, AW)) return;
      const dx = AW.x - W.cx, dy = (AW.y - W.cy) / WSQ, r = hypot(dx, dy), th = atan2(dy, dx); W.R = W.R > 0 ? W.R + (r - W.R) * min(1, dt * 20) : r; const kk = sstep(1.0, 2.6, W.R) * sstep(0.0, 0.3, TB.swept) * W.amp;
      const put = (t2, k2, b2, r2) => { W.th[W.h] = t2; W.r[W.h] = r2; W.k[W.h] = k2; W.born[W.h] = b2; W.h = (W.h + 1) % NW; if (W.n < NW) W.n++; };
      if (!W.n) { put(th, kk, clock, W.R); return; } const j = (W.h - 1 + NW) % NW, t0 = W.th[j], b0 = W.born[j], k0 = W.k[j], r0 = W.r[j]; let d = th - t0; while (d > PI) d -= TAU; while (d < -PI) d += TAU; if (d * W.dir <= 0.004) return;   /* (only onward: the tail's recoil draws nothing) */
      const m = max(1, min(24, Math.ceil(abs(d) / 0.05))); for (let q = 1; q <= m; q++) { const f = q / m; put(t0 + d * f, k0 + (kk - k0) * f, b0 + (clock - b0) * f, r0 + (W.R - r0) * f); }   /* (the radius too: left at the frame's own value it rose in stairs, one a frame) */ }
    /* the crescent as a strip: no width at its head and none at its end, so it has no radial edge at any moment; the shader tears it */
    const WV = [-1, -0.6, -0.2, 0.15, 0.4, 0.7, 1];
    function wake(Q, W) { let m = 0; for (let k = 0; k < W.n; k++) { const j = (W.h - 1 - k + NW * 2) % NW; if (clock - W.born[j] < WLIFE) m++; else break; } if (m < 4) return; const nv = (m - 1) * (WV.length - 1) * 6, A = room(Q, false, nv), head = W.th[(W.h - 1 + NW) % NW], end = W.th[(W.h - m + NW * 2) % NW], span = max(0.05, abs(head - end)); let o = Q.nl * 12;
      const px = (th, r, w, v) => sx(W.cx + cos(th) * r * (1 + (v > 0 ? 0.13 : 0.42) * W.wid * v * w)), py = (th, r, w, v) => sy(W.cy + sin(th) * r * WSQ * (1 + (v > 0 ? 0.13 : 0.42) * W.wid * v * w));
      for (let k = 0; k < m - 1; k++) { const j0 = (W.h - 1 - k + NW * 2) % NW, j1 = (W.h - 2 - k + NW * 2) % NW, q0 = abs(head - W.th[j0]) / span, q1 = abs(head - W.th[j1]) / span, w0 = sstep(0, 0.3, q0) * (1 - q0 * q0), w1 = sstep(0, 0.3, q1) * (1 - q1 * q1), a0 = W.k[j0] * (1 - sstep(0.35, 1, (clock - W.born[j0]) / WLIFE)), a1 = W.k[j1] * (1 - sstep(0.35, 1, (clock - W.born[j1]) / WLIFE)), t0 = W.th[j0], t1 = W.th[j1], r0 = W.r[j0], r1 = W.r[j1];
        for (let i = 0; i < WV.length - 1; i++) { const v0 = WV[i], v1 = WV[i + 1], x00 = px(t0, r0, w0, v0), y00 = py(t0, r0, w0, v0), x01 = px(t0, r0, w0, v1), y01 = py(t0, r0, w0, v1), x10 = px(t1, r1, w1, v0), y10 = py(t1, r1, w1, v0), x11 = px(t1, r1, w1, v1), y11 = py(t1, r1, w1, v1);
          o = vtx(Q, A, o, x00, y00, q0, v0, K.FRONT, 1, 1, 1, a0, 1, W.seed, t0); o = vtx(Q, A, o, x01, y01, q0, v1, K.FRONT, 1, 1, 1, a0, 1, W.seed, t0); o = vtx(Q, A, o, x10, y10, q1, v0, K.FRONT, 1, 1, 1, a1, 1, W.seed, t1);
          o = vtx(Q, A, o, x10, y10, q1, v0, K.FRONT, 1, 1, 1, a1, 1, W.seed, t1); o = vtx(Q, A, o, x01, y01, q0, v1, K.FRONT, 1, 1, 1, a0, 1, W.seed, t0); o = vtx(Q, A, o, x11, y11, q1, v1, K.FRONT, 1, 1, 1, a1, 1, W.seed, t1); } }
      Q.nl += nv; const jh = (W.h - 1 + NW) % NW, kh = W.k[jh] * (1 - sstep(0.1, 0.7, (clock - W.born[jh]) / WLIFE)); if (kh > 0.02) Q.glow(sx(W.cx + cos(head) * W.r[jh]), sy(W.cy + sin(head) * W.r[jh] * WSQ), T() * 1.5, COL.gold, 0.2 * kh, 0.5); }
    function front(a, A, x, y, th0, th1, R) { for (const W of WKS) { if (W.id !== A.id) { W.id = A.id; W.n = 0; W.h = 0; W.R = 0; W.seed = rnd() * 40; } W.a = a; W.cx = x; W.cy = y; W.dir = A.dir; W.until = clock + 0.2; } const B = TB; ANI = a; if (B.a !== a || B.cast !== A.id) { B.n = 0; B.h = 0; B.a = a; B.cast = A.id; B.seed = rnd() * 40; B.swept = 0; TT.n = 0; TT.h = 0; } B.on = 1; B.cx = x; B.cy = y; B.R = R; B.th = th1; B.dir = A.dir; B.swept = abs(th1 - (A.th0 || th1)); B.lit = 1; if (B.swept > 0.5) { TT.a = a; TT.until = clock + 0.3; }   /* (the tail's uncoiling before that is no arc: it left a hooked white line across him) */
      /* this frame's edge: a rigid, slightly trailing line from near his centre to the hit radius, on the front's own angle. (It used to be the tail's 12 anchors: a bent line that
         changes shape while it turns runs back over itself, and the strip between its samples then ends at the fold in a hard edge: the tan wedge and the sliver of the first frames.
         A line whose radius only grows and whose shape is fixed cannot fold.) Between the last edge and this one, edges are put in every 0.06 rad: a long frame still leaves an arc */
      const dA = abs(th1 - th0), prev = B.n ? ((B.h - 1 + TS) % TS) : -1, sub = prev >= 0 ? max(1, min(12, Math.ceil(dA / 0.06))) : 1, pb = prev >= 0 ? B.born[prev] : clock;
      for (let q = 1; q <= sub; q++) { const f = q / sub, o = B.h * TN * 2, tq = th0 + (th1 - th0) * f; for (let i = 0; i < TN; i++) { const u = i / (TN - 1), rr = R * (0.1 + 0.9 * u), an = tq - A.dir * FLAG * (1 - u) * (1 - u); B.P[o + i * 2] = x + cos(an) * rr; B.P[o + i * 2 + 1] = y + sin(an) * rr; }
        B.born[B.h] = pb + (clock - pb) * f; B.an[B.h] = abs(tq - (A.th0 || tq)); B.h = (B.h + 1) % TS; if (B.n < TS) B.n++; }
      B.gpA = (B.gpA || 0) + abs(th1 - th0); if (B.gpA > 0.3 && WK.n && WK.R > 3.6) { B.gpA = 0; const jh = (WK.h - 1 + NW) % NW, an = WK.th[jh], px = x + cos(an) * WK.r[jh], py = y + sin(an) * WK.r[jh] * WSQ; GP.emit(1, px, py, 0.1, -sin(an) * A.dir + cos(an) * 0.5, (cos(an) * A.dir + sin(an) * 0.5) * WSQ, 70, 4.5, 0.45, 0.035, 0, O_SWEEP); }   /* (gold thrown off the passing edge, outward and along the turn) */
      // the skirt: dust, grit and pebbles lifted along the edge that just passed, thrown outward and a little along the turn; gold motes left hanging
      const dth = abs(th1 - th0), n = Math.round(dth * 7 * LQ() + rnd() * 0.7); for (let k = 0; k < n; k++) { const an = lerp(th0, th1, rnd()), rr = R * (0.5 + 0.5 * sqrt(rnd())), px = x + cos(an) * rr, py = y + sin(an) * rr; if (py < y - 0.6 && abs(px - x) < 3) continue;   /* (behind him: it would be drawn over his body) */ const tx = -sin(an) * A.dir, ty = cos(an) * A.dir, v = 1.2 + rnd() * 2.2, w = rnd();
        if (w < 0.5) part(1, px, py, 0.05, cos(an) * v * 0.6 + tx * 0.8, sin(an) * v * 0.6 + ty * 0.8, 0.4 + rnd() * 0.5, 0.6 + rnd() * 0.5, 0.2 + rnd() * 0.18);
        else if (w < 0.8) part(2, px, py, 0.05, cos(an) * v + tx * 1.4, sin(an) * v + ty * 1.4, 1.6 + rnd() * 2.2, 0.5 + rnd() * 0.35, 0.05 + rnd() * 0.05);
        else part(7, px, py, 0.1 + rnd() * 0.4, cos(an) * v * 0.5 + tx, sin(an) * v * 0.5 + ty, 0.5 + rnd() * 0.8, 0.5 + rnd() * 0.5, 0.6 + rnd() * 0.6); } }
    function flick(a) { if (!H.anW(a, 'tailTip', AW)) return; GP.emit(0, AW.x, AW.y, 0, 0, 0, 160, 5, 0.5, 0.05, 0, O_CROWN); ev(4, AW.x, AW.y, 0.35, 0.6, 0, 0, 0); TT.a = a; TT.until = clock + 0.3; for (let i = 0; i < 12 * LQ(); i++) { const an = rnd() * TAU, v = 2 + rnd() * 4; part(i % 3 ? 0 : 7, AW.x, AW.y, 0, cos(an) * v, sin(an) * v * 0.6, 0, 0.2 + rnd() * 0.25, 0.8 + rnd() * 0.6); } }
    function sweepHit(x, y, nx, ny) { for (let i = 0; i < 7 * LQ(); i++) { const v = 2 + rnd() * 4; part(0, x, y - 0.4, 0, nx * v + (rnd() - 0.5) * 2, ny * v * 0.7 + (rnd() - 0.5) * 2, 0, 0.18 + rnd() * 0.16, 0.8 + rnd() * 0.5); } ev(4, x, y - 0.4, 0.22, 0.5, 0, 0, 0); }

    /* ===== events (pooled): 0 kind 1 x 2 y 3 t 4 life 5 r 6..9 a b c d 10 seed =====
       kinds: 0 the X's strokes (a, b: the first edge's direction; c, d: the second's) 1 the gold spark fan (a, b its direction) 2 a captive's snap 3 the Bind's burst on the floor
       4 a gold flash 5 a lance's impact (a its index, b 1 the last) 7 a soft scarlet flash 8 a white flash 9 a gold ring on the floor 10 the X scorched into the floor (a..d as 0)
       11 a scarlet ring across the floor 12 a lance's light and ring on the floor (b 1 the last) */
    const NE = 56, EF = 11, ED = new Float32Array(NE * EF); let EC = 0;
    function ev(kind, x, y, life, r, a, b, c, d) { if (!(x === x && y === y)) return; if (EC >= NE) { ED.copyWithin(0, EF, EC * EF); EC--; } const j = EC * EF; ED[j] = kind; ED[j + 1] = x; ED[j + 2] = y; ED[j + 3] = 0; ED[j + 4] = life; ED[j + 5] = r; ED[j + 6] = a || 0; ED[j + 7] = b || 0; ED[j + 8] = c || 0; ED[j + 9] = d || 0; ED[j + 10] = rnd() * 40; EC++; }
    function xflash(x, y, ux, uy, ex2, ey2) { // (x, y on the floor; the strokes hang at the target's height: the two edges' own directions, the sparks along the second cut's travel)
      const px = -uy, py = ux, c = cos(CFG.cross.ang), s = sin(CFG.cross.ang), e1x = px * c + ux * s, e1y = py * c + uy * s; GP.emit(1, x, y, 0.5, ux, uy, 260, 10, 0.55, 0.065, 0, O_FAN); GP.emit(0, x, y, 0.5, 0, 0, 150, 4.5, 0.6, 0.055, 1, O_CROWN); ev(0, x, y - 0.5, 0.46, CFG.cross.half * 1.2, e1x, e1y, ex2, ey2); ev(1, x, y - 0.5, 0.34, 1.9, ux, uy); ev(8, x, y - 0.5, 0.2, 0.9); ev(10, x, y, 1.5, CFG.cross.half * 1.05, e1x, e1y, ex2, ey2);
      for (let i = 0; i < 12 * LQ(); i++) { const sp = 0.8 * (rnd() - 0.5), v = 4 + rnd() * 6, cx2 = ux * cos(sp) - uy * sin(sp), cy2 = ux * sin(sp) + uy * cos(sp); part(0, x, y - 0.5, 0, cx2 * v, cy2 * v, 0, 0.18 + rnd() * 0.24, 0.9 + rnd() * 0.6); }
      for (let i = 0; i < 8 * LQ(); i++) { const q = i & 1, u = (rnd() * 2 - 1) * CFG.cross.half, ex = q ? ex2 : e1x, ey = q ? ey2 : e1y; part(5, x + ex * u, y + ey * u, 0.1 + rnd() * 0.5, (rnd() - 0.5) * 0.8, (rnd() - 0.5) * 0.5, 0.5 + rnd() * 0.8, 0.5 + rnd() * 0.6, 0.6 + rnd() * 0.6); } }
    function wrapped(a, i, e) { const x = e.x, y = e.y - e.z; ev(7, x, y, 0.22, 0.55); for (let k = 0; k < 3 * LQ(); k++) { const an = rnd() * TAU, v = 1.2 + rnd() * 2.4; part(4, x + cos(an) * 0.3, y + sin(an) * 0.2, 0, cos(an) * v, sin(an) * v * 0.6, 0, 0.22 + rnd() * 0.2, 0.6 + rnd() * 0.5); } }
    function snap(x, y, r) { GP.emit(0, x, y, r * 0.8, 0, 0, 90, 3.6, 0.5, 0.05, 1, O_SNAP); ev(2, x, y - r * 0.8, 0.32, r + 0.6); for (let i = 0; i < 9 * LQ(); i++) { const an = rnd() * TAU, v = 1.8 + rnd() * 3.6; part(i % 3 ? 4 : 0, x, y - r * 0.8, 0, cos(an) * v, sin(an) * v * 0.7, 0, 0.25 + rnd() * 0.25, 0.7 + rnd() * 0.6); }
      // the line recoils: streaks run back up it toward him
      const a = ANI; if (a && H.anW(a, 'tailRoot', AW)) { const dx = AW.x - x, dy = AW.y - (y - r * 0.8), d = hypot(dx, dy) || 1; for (let i = 0; i < 3 * LQ(); i++) { const v = 9 + rnd() * 9; part(6, x + dx / d * rnd() * 0.6, y - r * 0.8 + dy / d * rnd() * 0.6, 0, dx / d * v + (rnd() - 0.5) * 1.5, dy / d * v + (rnd() - 0.5) * 1.5, 0, 0.16 + rnd() * 0.14, 0.9 + rnd() * 0.6); } } }
    function bindPulse(x, y) { GP.emit(0, x, y, 0.2, 0, 0, 320, 6.5, 0.7, 0.06, 1, O_BIG); GP.emit(2, x, y, 0.2, 0, 0, 160, 2.8, 1.0, 0.05, 3, O_PLUME); ev(3, x, y, 0.85, 3.4); ev(8, x, y - 0.3, 0.16, 0.45); }
    function marks() {}
    /* where Starfall's sigil i hangs: over its own wing tip of the drawn body (0L 0R 1L 1R 2L 2R), a little outward; without a body, above the target */
    const SG = { x: 0, y: 0 };
    /* where Starfall's six sigils stand: an arch over the targets, inside the play area whatever his size (at twice the size his wing tips are off a phone's
       screen): one a wing still, ordered left to right as the wings are, each tied to its own wing tip by a thin line of gold light (drawAir) */
    const SLOT = [1, 4, 0, 5, 2, 3];
    function sigAt(a, i, cx, cy, out) { const an = PI * (1 + (SLOT[i] + 0.5) / 6), z = CFG.star.zSig; out.x = cx + cos(an) * 3.3; out.y = cy - z * 0.62 + sin(an) * z * 0.36; return out; }
    function impact(x, y, R, i, last, n) { GP.emit(0, x, y, 0.1, 0, 0, last ? 420 : 170, last ? 7.5 : 5.5, 0.6, 0.06, 0, O_LANCE); GP.emit(2, x, y, 0.1, 0, 0, last ? 220 : 90, 3.2, 0.9, 0.05, 3, O_PLUME); ev(5, x, y, last ? 0.5 : 0.34, R * (last ? 2.1 : 1.2), i, last ? 1 : 0); ev(12, x, y, last ? 0.7 : 0.5, R * (last ? 1.7 : 1.15), i, last ? 1 : 0); try { if (X.light) X.light(x, y, last ? 4.4 : 3, last ? 0.4 : 0.22); } catch (e) {}   // (a brief light on the armour and floor about it: the game's own light)
      const k = (last ? 16 : 7) * LQ(); for (let q = 0; q < k; q++) { const an = rnd() * TAU, v = 2 + rnd() * (last ? 6 : 4); if (q % 3 === 2) part(2, x, y, 0.05, cos(an) * v * 0.7, sin(an) * v * 0.7, 2 + rnd() * 2.5, 0.45 + rnd() * 0.3, 0.045 + rnd() * 0.04); else part(3, x, y, 0.1, cos(an) * v, sin(an) * v, 1.5 + rnd() * 3, 0.3 + rnd() * 0.3, 0.6 + rnd() * 0.7); }
      if (last) for (let q = 0; q < 5 * LQ(); q++) part(1, x + (rnd() - 0.5) * R, y + (rnd() - 0.5) * R * 0.6, 0.05, (rnd() - 0.5) * 1.6, (rnd() - 0.5), 0.5 + rnd() * 0.5, 0.6 + rnd() * 0.4, 0.3 + rnd() * 0.25); void n; }
    /* the arrival's two beats (the rest of its light is read from his arrival clock in drawBody): 0 the Star Core lights, 1 the roar as the wings are out */
    /* the charge of Final Judgement: motes of scarlet light drawn in to his jaws from all round, behind him (the emitter follows the anchor) */
    let CHG = -1, CHA = null; function charge(a, life) { if (!H.anW(a, 'muzzle', AW)) return; O_INF.total = max(0.3, life); CHG = GP.emit(5, AW.x, AW.y, 0, 0, 0, 520, 0, 0.85, 0.07 * SKs(), 1, O_INF); CHA = a; }
    function arrive(a, stage) { ANI = a; if (stage === 0) PWN = 2; if (stage === 0 && H.anW(a, 'star', AW)) GP.emit(0, AW.x, AW.y, 0, 0, 0, 420, 6 * SKs(), 1.1, 0.06, 3, O_ARR); if (stage === 0) { if (H.anW(a, 'star', AW)) { for (let i = 0; i < 10 * LQ(); i++) { const an = rnd() * TAU, v = 1 + rnd() * 3; part(4, AW.x, AW.y, 0, cos(an) * v, sin(an) * v, 0, 0.4 + rnd() * 0.4, 0.6 + rnd() * 0.6); } } }
      else { GP.emit(0, a.x, a.y, 0.2, 0, 0, 280, 6.5, 0.8, 0.06, 1, O_BIG); ev(11, a.x, a.y, 0.8, 5.2); ev(9, a.x, a.y, 0.7, 4.2); ev(7, a.x, a.y - CFG.hover.z, 0.45, 2.6);
        for (let i = 0; i < 6; i++) if (H.anW(a, WNM[i], AW)) for (let k = 0; k < 3 * LQ(); k++) { const an = rnd() * TAU, v = 1 + rnd() * 3; part(4, AW.x, AW.y, 0, cos(an) * v + (AW.x - a.x) * 0.8, sin(an) * v, 0, 0.5 + rnd() * 0.5, 0.6 + rnd() * 0.6); } } }

    /* ===== particles: 0 x 1 y (floor) 2 z 3 vx 4 vy 5 vz 6 t 7 life 8 size 9 kind 10 seed =====
       kinds: 0 a gold spark streak 1 a puff of dust (laid over) 2 a pebble (laid over) 3 a fragment of light 4 a scarlet mote 5 an ember rising 6 a scarlet streak
       7 a gold mote adrift 8 a flake of ash sinking (laid over) 9 a chunk of debris thrown (laid over, glowing) */
    const NP = 420, PF = 11, PD = new Float32Array(NP * PF); let PC = 0;
    const pcap = () => (lowFx() ? 150 : NP);
    function part(kind, x, y, z, vx, vy, vz, life, s) { if (PC >= pcap() || !(x === x && y === y)) return; const j = PC * PF; PD[j] = x; PD[j + 1] = y; PD[j + 2] = z; PD[j + 3] = vx; PD[j + 4] = vy; PD[j + 5] = vz; PD[j + 6] = 0; PD[j + 7] = life; PD[j + 8] = s; PD[j + 9] = kind; PD[j + 10] = rnd() * 40; PC++; }

    /* ===== GP: particles moved on the GPU (GLM_FXP, 20k5uz). Here only EMITTERS live (a pool of 28 records in one typed array): where and when a burst
       began, its shape, speed, life, size and colours; the thousands of particles themselves are never stored: the vertex stage places each from its seed
       and the emitter's age. Shapes: 0 a crown (radial, rising), 1 a fan round a direction, 2 a plume, 3 ejecta (thrown, falling, bouncing), 4 an eddy
       (slow motes turning round their origin, for as long as the emitter lives). One added pass a frame while any lives, laid 'lighter'; the Cocopet's
       place thinned. Fewer effects: about a third of the particles, a coarser pass. Flag room: owned by the room (the aftermath, his last embers): kept
       through clear(), not counted as his. Without the program (no WebGL): nothing, the pooled particles below stay as they are. */
    const GP = (() => { const NEm = 28, ES = 26, E = new Float32Array(NEm * ES), D = new Float32Array(NEm * ES), Wd = new Float32Array(NEm * 4), ST = { draws: 0, parts: 0, W: 0, H: 0 }, PV = [0, 0, 0], EMO = {}; let n = 0;
      const PAL = [[1, 0.8, 0.3, 1, 0.3, 0.08], [1, 0.25, 0.3, 0.55, 0.02, 0.06], [1, 0.55, 0.15, 0.6, 0.06, 0.03], [1, 0.9, 0.6, 1, 0.45, 0.1]];   // gold, scarlet, ember, pale gold: hot then cool
      const G = () => (typeof GLM_FXP !== 'undefined' ? GLM_FXP : null), sync = () => typeof window !== 'undefined' && window.__BH_SYNC === 1;
      function emit(shape, x, y, z, dx, dy, count, speed, life, size, pal, o) { if (!(x === x && y === y) || H.noFx()) return -1; o = o || EMO; let i = -1; for (let k = 0; k < NEm; k++) if (!E[k * ES + 24]) { i = k; break; }
        if (i < 0) { i = 0; for (let k = 1; k < NEm; k++) if (!(Wd[k * 4 + 3] & 2) && (Wd[i * 4 + 3] & 2 || E[k * ES + 4] > E[i * ES + 4])) i = k; }   // (a full pool: the oldest burst of his gives way)
        const p = i * ES, c = PAL[pal || 0]; E[p + 2] = z || 0; E[p + 4] = 0; E[p + 5] = life; E[p + 6] = speed; E[p + 7] = size; E[p + 8] = shape; E[p + 9] = o.spread == null ? 1 : o.spread; E[p + 10] = o.g || 0; E[p + 11] = o.stag || 0; E[p + 12] = dx || 1; E[p + 13] = dy || 0; E[p + 14] = rnd() * 9; E[p + 15] = o.drag == null ? 2.2 : o.drag;
        E[p + 16] = max(8, Math.round(count * (lowFx() ? 0.35 : 1))); E[p + 17] = o.curl == null ? 1 : o.curl; for (let q = 0; q < 6; q++) E[p + 18 + q] = c[q]; E[p + 24] = 1; Wd[i * 4] = x; Wd[i * 4 + 1] = y; Wd[i * 4 + 2] = o.total || (life + (o.stag || 0)); Wd[i * 4 + 3] = (o.room ? 2 : 0) | (o.under ? 1 : 0); if (i >= n) n = i + 1; return i; }
      const move = (i, x, y) => { if (i >= 0 && i < NEm && E[i * ES + 24] && x === x && y === y) { Wd[i * 4] = x; Wd[i * 4 + 1] = y; } }, alive = i => i >= 0 && i < NEm && !!E[i * ES + 24];
      function update(dt) { for (let i = 0; i < n; i++) { const p = i * ES; if (!E[p + 24]) continue; E[p + 4] += dt; if (E[p + 4] >= Wd[i * 4 + 2]) E[p + 24] = 0; } while (n > 0 && !E[(n - 1) * ES + 24]) n--; }
      const count = () => { let k = 0; for (let i = 0; i < n; i++) if (E[i * ES + 24] && !(Wd[i * 4 + 3] & 2)) k++; return k; }, any = () => n > 0;
      function clear(all) { for (let i = 0; i < n; i++) if (all || !(Wd[i * 4 + 3] & 2)) E[i * ES + 24] = 0; while (n > 0 && !E[(n - 1) * ES + 24]) n--; }
      /* the pass: the game canvas's own view at a reduced scale; roomK the strength of the room's own emitters (the aftermath fading) */
      function draw(c, roomK, under) { if (!n) return false; const uf = under ? 1 : 0; const g = G(); let okp = false; try { okp = !!g && g.ok(sync()); } catch (e) {} if (!okp) return false; const M = c.getTransform(), cv0 = c.canvas, k = Math.sqrt(abs(M.a * M.d - M.b * M.c)) || 1, Tz = T();
        const sc = min(lowFx() ? 0.42 : 0.62, 1300 / max(cv0.width, cv0.height)) * (g.soft ? 0.75 : 1), W = max(8, Math.round(cv0.width * sc)), Hh = max(8, Math.round(cv0.height * sc)); let live = 0;
        for (let i = 0; i < n; i++) { const p = i * ES; D[p + 24] = E[p + 24] && (Wd[i * 4 + 3] & 1) === uf ? 1 : 0; if (!D[p + 24]) continue; live++; for (let q = 2; q < 24; q++) D[p + q] = E[p + q]; const X0 = sx(Wd[i * 4]), Y0 = sy(Wd[i * 4 + 1]); D[p] = (M.a * X0 + M.e) * sc; D[p + 1] = (M.d * Y0 + M.f) * sc; D[p + 3] = Tz * k * sc; if (Wd[i * 4 + 3] & 2) { const a = roomK == null ? 1 : roomK; for (let q = 18; q < 24; q++) D[p + q] *= a; } }
        if (!live) return false; const pet = null;
        let cvs = null; try { cvs = g.render(W, Hh, D, n, ES, pet, sync()); } catch (e) { return false; } if (!cvs) return false; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'lighter'; c.imageSmoothingEnabled = true; c.drawImage(cvs, 0, 0, W, Hh, 0, 0, cv0.width, cv0.height); c.restore();
        try { const s2 = g.stats; ST.draws = s2.draws; ST.parts = s2.parts; } catch (e) {} ST.W = W; ST.H = Hh; return true; }
      /* the program compiled as he arrives, then every shape drawn once into a 16 px pass nobody sees (no first-use stall at a burst) */
      let wantW = false, warmedW = false; const warm = () => { wantW = true; try { const g = G(); return !!g && g.ok(false); } catch (e) { return false; } };
      function age() { if (!wantW || warmedW) return; const g = G(); let rdy = false; try { rdy = !!g && g.ok(false); } catch (e) {} if (!rdy) return; warmedW = true; wantW = false; try { for (let sh = 0; sh < 6; sh++) { const p = sh * ES; for (let q = 0; q < ES; q++) D[p + q] = 0; D[p] = 8; D[p + 1] = 8; D[p + 3] = 4; D[p + 4] = 0.2; D[p + 5] = 1; D[p + 6] = 1; D[p + 7] = 0.1; D[p + 8] = sh; D[p + 9] = 1; D[p + 12] = 1; D[p + 15] = 2; D[p + 16] = 8; D[p + 18] = 0.01; D[p + 24] = 1; } g.render(16, 16, D, 6, ES, null, false); } catch (e) {} }
      return { emit, update, count, any, clear, draw, warm, age, move, alive, stats: ST, get n() { return n; }, get warmed() { return warmedW; } }; })();
    /* shared option records for the bursts (no object made while a fight plays) */
    const O_FAN = { spread: 1.1, g: 2.5, drag: 3 }, O_CROWN = { g: 2, drag: 2.6 }, O_SNAP = { g: 0.6, drag: 3 }, O_BIG = { g: 3, drag: 2.4 }, O_PLUME = { drag: 1.2, curl: 1.6, stag: 0.25 }, O_LANCE = { g: 7, drag: 2.2 }, O_SWEEP = { spread: 0.8, g: 2.5, drag: 2.6, stag: 0.12, under: true },
      O_EJ = { g: 7, drag: 0.6, stag: 0.12 }, O_RISE = { drag: 0.8, curl: 1.5, stag: 1.3 }, O_EDDY = { spread: 5.5, room: true, curl: 0.6, total: 13 }, O_EDDY2 = { spread: 2.6, room: true, curl: 0.5, total: 13 }, O_LEAVE = { drag: 1.0, curl: 1.8, stag: 0.7, room: true, under: true, total: 2.6 }, O_ARR = { g: 1.5, drag: 2.4, under: true }, O_INF = { spread: 3.2, under: true, curl: 0.3, total: 1 }, O_SUB = { drag: 0.5, curl: 1.4, stag: 1.6, g: -0.4 };
    /* the detonation's ejecta: a crown of white-gold sparks, chunks of light thrown high that fall and bounce, embers drawn up the stem */
    function blast(x, y) { GP.emit(0, x, y, 0.3, 0, 0, 900, 17, 1.0, 0.12, 0, O_BIG); GP.emit(3, x, y, 0.2, 0, 0, 1300, 15, 3.1, 0.2, 3, O_EJ); GP.emit(2, x, y, 0.5, 0, 0, 700, 7, 2.6, 0.1, 2, O_RISE); GP.emit(0, x, y, 0.4, 0, 0, 900, 9, 3.4, 0.075, 2, O_SUB);   /* (O_SUB: the motes the ejecta shed, drifting out behind them and rising as they cool) */ }

    /* ===== the aftermath of Final Judgement: embers adrift, slow motes, falling cinders, thin smoke, the scorched floor's glow and its cooling cracks =====
       One state, owned by the room the judgement fell in: it outlives the cloud, the ultimate's 6 s and Bahamut himself (clear() leaves it; the moves
       keep drawing while after() says so), holds no pool and no hit, fades over its last seconds, goes quickly once the Cocopet is in another room and
       at once when the stage ends (clearAll). Its motes are not stored: the painter's kind 1399 places each from a seed and this clock (a few
       hundred of them for one quad). Fewer effects: a shorter life, a smaller field. */
    const AF = { on: 0, x: 0, y: 0, t: 0, seed: 0, room: -9, out: 0, cs: 0 }, AFL = () => (lowFx() ? 8 : 13);
    const roomAt = (x, y) => { try { const M = X.M; if (!M || !M.RM || !M.MW) return -2; const tx = floor(x), ty = floor(y); if (tx < 0 || ty < 0 || tx >= M.MW || (M.MH && ty >= M.MH)) return -1; const r = M.RM[ty * M.MW + tx]; return r == null ? -1 : r; } catch (e) { return -2; } };
    function aftermath(x, y, crackSeed) { if (!(x === x && y === y)) return; O_EDDY.total = O_EDDY2.total = AFL(); GP.emit(4, x, y, 0, 0, 0, 1300, 0, 5.5, 0.05, 2, O_EDDY); GP.emit(4, x, y, 0, 0, 0, 700, 0, 4, 0.045, 3, O_EDDY2);   /* (slow eddies of embers and pale motes, dense by the crater) */ AF.on = 1; AF.x = x; AF.y = y; AF.t = 0; AF.seed = rnd() * 40; AF.cs = crackSeed || 0; AF.room = roomAt(x, y); AF.out = 0; }
    const afterK = () => (AF.on ? sstep(0.7, 2.3, AF.t) * (1 - sstep(AFL() - 5, AFL(), AF.t)) * (1 - AF.out) : 0);
    function afterGround(Q, Tz) { const k = afterK(); if (k < 0.01) return; const x = sx(AF.x), y = sy(AF.y), cool = 1 - sstep(2, AFL() - 2, AF.t);
      Q.glow(x, y, Tz * 7.5, COL.ember, 0.34 * k * (0.35 + 0.65 * cool), 0.5); Q.glow(x, y, Tz * 3, COL.gold, 0.3 * k * cool * cool, 0.5); Q.shape(K.CRACK, x, y, Tz * 8.5, 0, 0, Tz * 8.5 * 0.5, COL.scarlet, min(1, 0.55 * k * (0.2 + 0.8 * cool)), 1, AF.cs, 1, 0, 1); }
    function afterAir(Q, Tz) { const k = afterK(); if (k < 0.01) return; const R = Tz * (lowFx() ? 6 : 8.5); Q.shape(K.BLOOM, sx(AF.x), sy(AF.y) - Tz * 2.6, R, 0, 0, R * 0.78, COL.ember, min(1, k), 2, AF.seed, AF.t, 0, 1); }

    /* ===== (BH-aether) what the tendrils shed: motes and short filaments that peel off along them, drift with the stream, curl and die. A small pool of their
       own (90 records, 26 with Fewer effects), drawn in the batch that is open over his body anyway: no pass of its own while he only hovers, and not
       counted among his casts (it lives as long as he does). A few a second in the hover, many while he binds or gathers; then the GPU's particles join in ===== */
    const NA = 90, AFD = 9, AD = new Float32Array(NA * AFD), TMN = [], TON = [], ATN = []; let AC = 0, aAcc = 0, aGP = 0; for (let i = 0; i < 8; i++) { TMN.push('tendrilMid' + i); TON.push('tendrilOut' + i); ATN.push('tendrilTip' + i); }
    const O_AE = { drag: 1.4, curl: 1.7, stag: 0.3 }, drive = S2 => { let k = max(num0(S2.converge), sstep(0.4, 0.95, num0(S2.charge)), sstep(0.65, 1.3, num0(S2.tendrilGlow))); const L = S2.tendrils; if (L) for (let i = 0; i < L.length; i++) if (L[i] && L[i].tension > k) k = min(1, L[i].tension); return k; }, num0 = v => (v === v && v ? +v : 0);
    function aether(a, dt) {
      if (a && a.bh && a.bhS && a.st !== 'leave' && !(a.st === 'enter' && a.bh.en < CFG.enter * 0.8) && !H.noFx()) { const dk = drive(a.bhS); aAcc = min(6, aAcc + dt * (7 + 42 * dk) * LQ());
        while (aAcc >= 1) { aAcc -= 1; const ti = (rnd() * 8) | 0, w = rnd(); if (AC >= (lowFx() ? 26 : NA) || !H.anW(a, TMN[ti], AW) || !H.anW(a, w < 0.62 ? TON[ti] : ATN[ti], AW2)) continue; let dx = AW2.x - AW.x, dy = AW2.y - AW.y; const l = hypot(dx, dy) || 1, sp = (0.3 + 0.5 * rnd()) * (1 + 1.6 * dk), sd = (rnd() - 0.5) * 0.7; dx /= l; dy /= l; const at = w < 0.3 ? AW : AW2, j = AC++ * AFD;
          AD[j] = at.x + (rnd() - 0.5) * 0.35; AD[j + 1] = at.y + (rnd() - 0.5) * 0.35; AD[j + 2] = dx * sp - dy * sd; AD[j + 3] = dy * sp + dx * sd; AD[j + 4] = 0; AD[j + 5] = (1.3 + 1.3 * rnd()) * (1 - 0.35 * dk); AD[j + 6] = 0.6 + 0.8 * rnd(); AD[j + 7] = rnd() < 0.34 ? 1 : 0; AD[j + 8] = rnd() * 6.28; }
        if (dk > 0.55 && !lowFx()) { aGP -= dt; if (aGP <= 0) { aGP = 0.3; const ti = (rnd() * 8) | 0; if (H.anW(a, TMN[ti], AW) && H.anW(a, TON[ti], AW2)) { const dx = AW2.x - AW.x, dy = AW2.y - AW.y, l = hypot(dx, dy) || 1; GP.emit(1, AW2.x, AW2.y, 0, dx / l, dy / l, 90, 2.6, 0.7, 0.05, 1, O_AE); } } } else aGP = 0; }
      const dr = exp(-0.9 * dt); for (let i = AC - 1; i >= 0; i--) { const j = i * AFD; AD[j + 4] += dt; if (AD[j + 4] >= AD[j + 5]) { AC--; if (i !== AC) AD.copyWithin(j, AC * AFD, AC * AFD + AFD); continue; } const an = AD[j + 8] + AD[j + 4] * 2.1; AD[j + 2] = AD[j + 2] * dr + cos(an) * 0.55 * dt; AD[j + 3] = AD[j + 3] * dr + sin(an) * 0.55 * dt; AD[j] += AD[j + 2] * dt; AD[j + 1] += AD[j + 3] * dt; } }
    function motes(c, a) { if (!AC || !a) return; const Tz = T(), sk = SKs(), al = a.alpha == null ? 1 : a.alpha; c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.strokeStyle = '#FF3A18';
      for (let i = 0; i < AC; i++) { const j = i * AFD, u = AD[j + 4] / AD[j + 5], k = sstep(0, 0.15, u) * (1 - u) * al, x = sx(AD[j]), y = sy(AD[j + 1]), r = Tz * 0.05 * AD[j + 6] * sk;
        if (AD[j + 7]) { const vx = AD[j + 2], vy = AD[j + 3], l = hypot(vx, vy) || 1, L = Tz * (0.1 + 0.16 * u) * AD[j + 6] * sk; c.globalAlpha = 0.8 * k; c.lineWidth = max(0.8, r * 0.7); c.beginPath(); c.moveTo(x - vx / l * L, y - vy / l * L); c.quadraticCurveTo(x - vy / l * L * 0.35, y + vx / l * L * 0.35, x + vx / l * L, y + vy / l * L); c.stroke(); }
        else { lay(c, 0, x, y, r * 4.5, 0.85 * k); lay(c, 1, x, y, r * 1.3, k); } }
      c.restore(); }
    function drawAether(Q, a, Tz, al) { const S2 = a.bhS, sk = SKs();
      /* arcs between neighbouring tendrils while he gathers: two or three at a time, each a moment long */
      const dk = max(num0(S2.converge), sstep(0.5, 0.95, num0(S2.charge))); if (dk > 0.05 && !lowFx()) { const bt = clock * 7; for (let q = 0; q < 3; q++) { const n = floor(bt + q * 0.37), f = bt + q * 0.37 - n, h = abs(sin(n * 12.9898 + q * 78.233) * 43758.5453) % 1; if (h > 0.3 + 0.5 * dk) continue; const pr = floor(h * 997) % 6, ti = pr < 3 ? pr : pr + 1, N = floor(h * 311) & 1 ? TMN : TON;
          if (!H.anW(a, N[ti], AW) || !H.anW(a, N[ti + 1], AW2)) continue; const d = hypot(AW2.x - AW.x, AW2.y - AW.y); if (d > 4.5) continue; P.bolt(Q, sx(AW.x), sy(AW.y), sx(AW2.x), sy(AW2.y), Tz * (0.22 + 0.06 * d) * sk, n % 97, h * 40 + q, dk * al * (1 - f * f)); } } }

    /* ===== aging: the fight's own time (it pauses, slows and stops with the game) ===== */
    let flashT = 0, ANI = null, lingerT = 0, emAcc = 0, moteAcc = 0, lvPrev = -1, lvPrevG = null;
    function flash(a, col, cap) { if (rmo() || flashT > 0) return; flashT = 0.4; try { X.flash(min(a, cap == null ? 0.25 : cap), col || '#FFE9E0'); } catch (e) {} }   // (the flash limiter: one a while, never bright, none with reduced motion)
    function update(dt) { if (!(dt > 0)) return; clock += dt; if (flashT > 0) flashT -= dt; GP.update(dt); GP.age(); if (CHG >= 0) { if (!GP.alive(CHG)) { CHG = -1; CHA = null; } else if (CHA && H.anW(CHA, 'muzzle', AW)) GP.move(CHG, AW.x, AW.y); }
      if (AF.on) { AF.t += dt; if (AF.room >= 0) { const rp = roomAt(H.me.x, H.me.y); if (rp >= 0 && rp !== AF.room) AF.out = min(1, AF.out + dt * 2); else AF.out = max(0, AF.out - dt * 2); } if (AF.t >= AFL() || (AF.out >= 1 && AF.room >= 0 && roomAt(H.me.x, H.me.y) !== AF.room && AF.t > 3)) AF.on = 0; }
      // the blades' edges while they swing toward the cut (the ribbon's beginning), then each crescent's edge as it travels
      const a = bladeA; if (a && a.bhS && a.bh && a.bh.act && a.bh.act.kind === 'cross') { for (let q = 0; q < 2; q++) { const ph = q ? a.bhS.slashR : a.bhS.slashL; if (ph > 0.1 && ph <= 0.62) { H.anW(a, q ? 'bladeRootR' : 'bladeRootL', AW); H.anW(a, q ? 'bladeTipR' : 'bladeTipL', AW2); push(BT[q], AW.x, AW.y, AW2.x, AW2.y); } } } else bladeA = null;
      for (const R of RB) { if (!R.on) continue; const cr = R.cr; if (cr && cr.on && cr.cast === R.cast && cr.idx === R.idx) { edgeOf(cr, R.a, E4, R);
          const w = cl((clock - R.born) / 0.07); if (w < 1 && R.n) { const j = ((R.h - 1 + NS) % NS) * 5; E4[0] = lerp(R.S[j], E4[0], w); E4[1] = lerp(R.S[j + 1], E4[1], w); E4[2] = lerp(R.S[j + 2], E4[2], w); E4[3] = lerp(R.S[j + 3], E4[3], w); }   // (the first instants: the edge leaves the blade itself)
          push(R, E4[0], E4[1], E4[2], E4[3]);
          R.emT += dt * 46 * LQ(); while (R.emT >= 1) { R.emT -= 1; const u = rnd(), px = lerp(E4[0], E4[2], u), py = lerp(E4[1], E4[3], u); part(rnd() < 0.7 ? 4 : 5, px, py, 0, cr.ux * (1 + rnd() * 3) + (rnd() - 0.5), cr.uy * (1 + rnd() * 3) + (rnd() - 0.5), 0.2, 0.22 + rnd() * 0.3, 0.5 + rnd() * 0.6); } }   // (ember flecks shed along the travelling edge)
        else { if (R.end < 0) R.end = clock; R.cr = null; if (clock - R.end > RLIFE) { R.on = 0; R.a = null; } } }
      if (TB.on) { TB.lit = max(0, TB.lit - dt * 3.5); let live = 0; for (let k = 0; k < TB.n; k++) { const j = (TB.h - 1 - k + TS * 2) % TS; if (clock - TB.born[j] < TLIFE) live++; } if (!live && TB.lit <= 0) { TB.on = 0; TB.n = 0; TB.a = null; } }
      // the tail tip's path, a sample a frame through the sweep and the flick after it
      for (const W of WKS) wakeStep(W, dt);
      if (TT.a) { if (clock > TT.until + ALIFE) { TT.a = null; TT.n = 0; } else if (clock <= TT.until && H.anW(TT.a, 'tailTip', AW)) { let sub = 1, pa = 0, pr = 0, d = 0, pt = clock; const cx = TB.cx, cy = TB.cy;
          if (TT.n && TB.on && TB.a === TT.a) { const jp = ((TT.h - 1 + NT) % NT) * 3, ax = TT.P[jp] - cx, ay = TT.P[jp + 1] - cy; pa = atan2(ay, ax); pr = hypot(ax, ay); pt = TT.P[jp + 2]; d = atan2(AW.y - cy, AW.x - cx) - pa; while (d > PI) d -= TAU; while (d < -PI) d += TAU; sub = max(1, min(8, Math.ceil(abs(d) / 0.14))); }
          const nr = hypot(AW.x - cx, AW.y - cy); for (let q = 1; q <= sub; q++) { const f = q / sub, j = TT.h * 3; if (sub === 1) { TT.P[j] = AW.x; TT.P[j + 1] = AW.y; } else { const an = pa + d * f, rr = pr + (nr - pr) * f; TT.P[j] = cx + cos(an) * rr; TT.P[j + 1] = cy + sin(an) * rr; } TT.P[j + 2] = pt + (clock - pt) * f; TT.h = (TT.h + 1) % NT; if (TT.n < NT) TT.n++; } } }
      for (let i = EC - 1; i >= 0; i--) { const j = i * EF; ED[j + 3] += dt; if (ED[j + 3] >= ED[j + 4]) { EC--; if (i !== EC) ED.copyWithin(j, EC * EF, EC * EF + EF); } }
      // he sheds: scarlet motes from the wing tips as he arrives and unfolds; embers from every joint as he goes
      aether(ANI, dt);
      const A0 = ANI; let going = false; if (A0 && A0.bh && A0.bhS) { const ab = A0.bh, lv = A0.lv || 0; going = A0.st === 'leave' && lv !== lvPrev; lvPrev = lv;   /* (going: his leaving clock is running; once he is off the list it stands still) */
        if (ab.en >= 0 && ab.en < CFG.enter && A0.st === 'enter') { moteAcc += dt * 26 * LQ() * sstep(0.1, 0.5, ab.en / CFG.enter); while (moteAcc >= 1) { moteAcc -= 1; const i = (rnd() * 6) | 0; if (cl(A0.bhS.unfold) * 3 > (i >> 1) * 0.8 && H.anW(A0, WNM[i], AW)) part(4, AW.x + (rnd() - 0.5) * 0.3, AW.y + (rnd() - 0.5) * 0.3, 0, (rnd() - 0.5) * 1.2, 0.4 + rnd() * 1.2, 0, 0.5 + rnd() * 0.6, 0.5 + rnd() * 0.6); } }
        if (going && lvPrevG !== A0) { lvPrevG = A0; if (H.anW(A0, 'star', AW)) GP.emit(2, AW.x, AW.y + CFG.hover.z * 0.5, CFG.hover.z * 0.5, 0, 0, 520, 2.4, 1.7, 0.06, 2, O_LEAVE); }   /* (his last embers, a plume of them: the room's) */
        if (going) { lingerT = 1.5; emAcc += dt * 190 * LQ(); while (emAcc >= 1) { emAcc -= 1; if (H.anW(A0, EMB[(rnd() * EMB.length) | 0], AW)) { const w = rnd(); part(w < 0.6 ? 5 : w < 0.85 ? 4 : 7, AW.x + (rnd() - 0.5) * 0.5, AW.y + (rnd() - 0.5) * 0.5, 0, (rnd() - 0.5) * 1.4, (rnd() - 0.5) * 0.6, 0.6 + rnd() * 1.6, 0.8 + rnd() * 0.7, 0.9 + rnd() * 1.1); } } } }
      gone = lingerT > 0 && !going && !(A0 && A0.st !== 'leave');   /* (not while a new summon is here) */
      if (lingerT > 0 && !going) { lingerT -= dt; if (lingerT <= 0 || !PC) { lingerT = 0; ANI = null; gone = false; } }
      const dr = exp(-2.4 * dt), dr2 = exp(-5 * dt);
      for (let i = PC - 1; i >= 0; i--) { const j = i * PF, k = PD[j + 9]; PD[j + 6] += dt; if (PD[j + 6] >= PD[j + 7]) { PC--; if (i !== PC) PD.copyWithin(j, PC * PF, PC * PF + PF); continue; }
        if (k === 2 || k === 3 || k === 9) PD[j + 5] -= 9.5 * dt;
        else if (k === 5) { const cu = 1.1 * dt, sdp = PD[j + 10]; PD[j + 3] = PD[j + 3] * dr + cos(PD[j + 1] * 1.3 + clock * 0.7 + sdp) * cu; PD[j + 4] = PD[j + 4] * dr + sin(PD[j] * 1.1 - clock * 0.9 + sdp) * cu * 0.6; PD[j + 5] += 0.6 * dt; }   /* (embers: an updraft, and a slow curl of air) */
        else if (k === 0 && PD[j + 8] > 1.05 && PC < pcap() - 8 && rnd() < dt * 9) { PD[j + 3] *= dr; PD[j + 4] *= dr; part(7, PD[j], PD[j + 1], PD[j + 2], PD[j + 3] * 0.15, PD[j + 4] * 0.15, 0.2, 0.35 + rnd() * 0.3, 0.5 + rnd() * 0.4); }   /* (the larger sparks shed motes as they fly) */
        else if (k === 8) { PD[j + 3] = PD[j + 3] * dr + sin(PD[j + 6] * 2.3 + PD[j + 10]) * 0.6 * dt; PD[j + 4] *= dr; PD[j + 5] += (-0.55 - PD[j + 5]) * (1 - dr); }
        else if (k === 6) { PD[j + 3] *= dr2; PD[j + 4] *= dr2; }
        else if (k === 7 || k === 4) { const cu = 0.8 * dt, sdp = PD[j + 10]; PD[j + 3] = PD[j + 3] * dr + cos(PD[j + 1] * 1.7 + clock * 0.8 + sdp) * cu; PD[j + 4] = PD[j + 4] * dr + sin(PD[j] * 1.5 - clock * 0.7 + sdp) * cu * 0.6; if (k === 7) PD[j + 5] = PD[j + 5] * dr + 0.12 * dt; else PD[j + 5] *= dr; }
        else { PD[j + 3] *= dr; PD[j + 4] *= dr; PD[j + 5] *= dr; }
        PD[j] += PD[j + 3] * dt; PD[j + 1] += PD[j + 4] * dt; PD[j + 2] += PD[j + 5] * dt; if (PD[j + 2] < 0 && (k === 2 || k === 3 || k === 9)) { PD[j + 2] = 0; PD[j + 5] *= -0.32; PD[j + 3] *= 0.5; PD[j + 4] *= 0.5; } else if (PD[j + 2] < 0 && k === 8) { PD[j + 2] = 0; PD[j + 3] = 0; PD[j + 5] = 0; } }
      if (M3) M3.age(dt); }
    function clearAll() { clear(); AF.on = 0; GP.clear(true); }   // (the stage ends, the room is left for good: the aftermath too)
    function clear() { for (const R of RB) { R.on = 0; R.cr = null; R.a = null; R.n = 0; } BT[0].n = BT[1].n = 0; bladeA = null; TB.on = 0; TB.n = 0; TB.a = null; TT.a = null; TT.n = 0; for (const W of WKS) { W.a = null; W.n = 0; } EC = 0; PC = 0; AC = 0; aAcc = 0; flashT = 0; GP.clear(false); CHG = -1; CHA = null; lvPrevG = null; ANI = null; lingerT = 0; emAcc = 0; moteAcc = 0; lvPrev = -1; gone = false; }
    /* what the engine holds of his casts. The embers he leaves as he goes (gone: his leaving clock has stopped, they are still in the air) and the judgement's
       aftermath are not his any more: they belong to the room, are kept drawn through after(), and count for nothing here */
    let gone = false; const off = () => gone || !!(ANI && ANI.st === 'leave' && (ANI.lv || 0) >= 0.8);   /* (0.8: where 20g takes a leaving Anima off its list; from that same frame on) */
    const count = () => { if (off()) return 0; let n = EC + PC + GP.count() + (TB.on ? 1 : 0) + (TT.a ? 1 : 0) + (WK.a ? 1 : 0); for (const R of RB) if (R.on) n++; return n; };
    /* embers still in the air after he has gone: the moves keep the engine a moment for them (never past 1.5 s) */
    const CLOUD_T = 4.7   /* (s after the detonation the cloud's last wisps are gone: 20ge draws them from the aftermath's clock) */, afterT = () => (AF.on ? AF.t : -1), cloudLeft = () => (AF.on ? CLOUD_T - AF.t : 0), afterIn = () => 1 - AF.out;
    const linger = () => (lingerT > 0 && PC > 0) || cloudLeft() > 0, after = () => !!AF.on || GP.any() || (off() && PC > 0);

    /* ===== the strips ===== */
    /* a ribbon: ONE triangle strip through its edge samples, newest (the leading edge) to oldest */
    const RD = new Float32Array(NS);
    function ribbon(Q, R, life, am) { let m = 0; const end = R.end >= 0 ? cl((clock - R.end) / life) : 0; for (let k = 0; k < R.n; k++) { const j = ((R.h - 1 - k + NS * 2) % NS) * 5; if (clock - R.S[j + 4] < life) m++; else break; } if (m < 2) return;
      /* RD[k]: how far sample k lies from the strip's tail (its oldest sample), measured ACROSS the edge (an edge sliding along itself opens no ribbon), in tiles */
      RD[m - 1] = 0; for (let k = m - 2; k >= 0; k--) { const j0 = ((R.h - 1 - k + NS * 2) % NS) * 5, j1 = ((R.h - 2 - k + NS * 2) % NS) * 5; const ex = R.S[j0 + 2] - R.S[j0], ey = R.S[j0 + 3] - R.S[j0 + 1], el = hypot(ex, ey) || 1; RD[k] = RD[k + 1] + abs(((R.S[j0] + R.S[j0 + 2] - R.S[j1] - R.S[j1 + 2]) * ey - (R.S[j0 + 1] + R.S[j0 + 3] - R.S[j1 + 1] - R.S[j1 + 3]) * ex) * 0.5 / el); }
      am *= sstep(0.15, 1.1, RD[0]); if (!(am > 0.004)) return;   // (a strip only just begun, a blade barely moving: faint, never a bright sliver)
      const A = room(Q, false, (m - 1) * 6); let o = Q.nl * 12; const bow = R.idx ? -1 : -0.85;   /* (both crescents bow forward: the tips trail the centre; the second a little deeper) */
      for (let k = 0; k < m - 1; k++) { const j0 = ((R.h - 1 - k + NS * 2) % NS) * 5, j1 = ((R.h - 2 - k + NS * 2) % NS) * 5, u0 = (clock - R.S[j0 + 4]) / life, u1 = (clock - R.S[j1 + 4]) / life;
        const ax0 = sx(R.S[j0]), ay0 = sy(R.S[j0 + 1]), bx0 = sx(R.S[j0 + 2]), by0 = sy(R.S[j0 + 3]), ax1 = sx(R.S[j1]), ay1 = sy(R.S[j1 + 1]), bx1 = sx(R.S[j1 + 2]), by1 = sy(R.S[j1 + 3]);
        const q0 = min(1, RD[k] / 0.9), q1 = min(1, RD[k + 1] / 0.9), a0 = q0 * q0 * am, a1 = q1 * q1 * am;   // (the strip thins to nothing over the last 0.9 tile before its tail, gently (its light is far over white at its lead): no cut end, however young it is)
        o = vtx(Q, A, o, ax0, ay0, u0, -1, K.RIB, 1, 1, 1, a0, end, R.seed, bow); o = vtx(Q, A, o, bx0, by0, u0, 1, K.RIB, 1, 1, 1, a0, end, R.seed, bow); o = vtx(Q, A, o, ax1, ay1, u1, -1, K.RIB, 1, 1, 1, a1, end, R.seed, bow);
        o = vtx(Q, A, o, ax1, ay1, u1, -1, K.RIB, 1, 1, 1, a1, end, R.seed, bow); o = vtx(Q, A, o, bx0, by0, u0, 1, K.RIB, 1, 1, 1, a0, end, R.seed, bow); o = vtx(Q, A, o, bx1, by1, u1, 1, K.RIB, 1, 1, 1, a1, end, R.seed, bow); }
      Q.nl += (m - 1) * 6; }
    /* ===== the painter's pictures (Q an open FGFX batch; screen px) ===== */
    const P = {
      orb(Q, x, y, r, ch, t, seed, a) { if (r > 1 && a > 0.01) Q.quad(K.ORB, x, y, r * 2.4, 0, 0, r * 2.4, COL.scarlet, min(1, a), ch, seed || 0, t); },
      /* a gold ring across the beam at (x, y): its plane faces along (ux, uy) (unit, the beam's screen direction), squashed by sq; half -1 behind the beam, 1 before it */
      ring(Q, x, y, R, ux, uy, sq, flare, dis, half, a, turn) { R /= 0.8; if (R > 2 && a > 0.01) litQuad(Q, K.RING, x, y, -uy * R, ux * R, ux * R * sq, uy * R * sq, min(1, a), flare, dis, half, turn || 0, 0, 0); },
      beam(Q, x0, y0, x1, y1, w, t, k, seed, a) { const dx = (x1 - x0) / 2, dy = (y1 - y0) / 2, L = hypot(dx, dy); if (L < 2 || !(a > 0.01)) return; Q.quad(K.BEAM, x0 + dx, y0 + dy, dx, dy, -dy / L * w, dx / L * w, COL.scarlet, min(1, a), t, seed || 0, k); },
      burst(Q, x, y, r, p, seed, a, k) { if (r > 2 && a > 0.01) Q.shape(K.BURST, x, y, r, 0, 0, r, COL.hot, min(1, a), p, seed || 0, k == null ? 1 : k, 0, 1); },   /* (laid as its disc, and the rings below as their bands: nothing shaded where they paint nothing) */
      shock(Q, x, y, rx, ry, p, th, seed, a) { if (rx > 2 && a > 0.01) Q.shape(K.SHOCK, x, y, rx, 0, 0, ry, COL.scarlet, min(1, a), p, seed || 0, th, max(0, p * 0.95 - 16 * max(0.006, th)), min(1, p * 0.95 + 5 * max(0.006, th))); },
      coll(Q, x, y, r, p, seed, a) { if (r > 1 && a > 0.01) Q.quad(K.COLL, x, y, r, 0, 0, r, COL.scarlet, min(1, a), p, seed || 0, 0); },
      bloom(Q, x, y, rx, ry, heat, seed, t, a) { if (rx > 2 && a > 0.01) Q.shape(K.BLOOM, x, y, rx, 0, 0, ry, COL.scarlet, min(1, a), heat, seed || 0, t || 0, 0, 1); },
      sigil(Q, x, y, rx, ry, turn, open, flare, a, seed, last) { if (rx > 1 && a > 0.01) litQuad(Q, K.SIG, x, y, rx, 0, 0, ry, min(1, a), turn, cl(open), flare, 1 / max(4, sqrt(rx * ry) * (Q.k || 1)), seed || 0, last ? 1 : 0); },
      mark(Q, x, y, R, p, seed, last, a) { R /= 0.86; if (R > 1 && a > 0.01) Q.quad(K.MARK, x, y, R, 0, 0, R, COL.gold, min(1, a), cl(p), seed || 0, last ? 1 : 0); },
      lance(Q, x0, y0, x1, y1, w, ph, last, a, seed) { const dx = (x1 - x0) / 2, dy = (y1 - y0) / 2, L = hypot(dx, dy); if (L < 2 || !(a > 0.01)) return; Q.quad(K.LANCE, x0 + dx, y0 + dy, dx, dy, -dy / L * w, dx / L * w, COL.gold, min(1, a), ph, seed || 0, last ? 1 : 0); },
      cone(Q, x0, y0, x1, y1, w0, w1, k, seed, t) { const dx = (x1 - x0) / 2, dy = (y1 - y0) / 2, L = hypot(dx, dy); if (L < 4 || !(k > 0.01)) return; litQuad(Q, K.CONE, x0 + dx, y0 + dy, dx, dy, -dy / L * w1, dx / L * w1, 1, min(1, k), seed || 0, t || 0, w0 / max(1, w1), 0, 0); },
      bolt(Q, x0, y0, x1, y1, w, tq, seed, k) { const dx = (x1 - x0) / 2, dy = (y1 - y0) / 2, L = hypot(dx, dy); if (L < 4 || !(k > 0.01)) return; Q.quad(K.BOLT, x0 + dx, y0 + dy, dx, dy, -dy / L * w, dx / L * w, COL.scarlet, 1, tq, seed || 0, min(1, k)); },
      /* a fine ring of light, an ellipse rx x ry: half -1 its far side, 1 its near side, 0 whole; th its thickness in px */
      halo(Q, x, y, rx, ry, col, a, th, half) { if (rx > 2 && a > 0.01) { const tk = max(0.008, max(0.6, th || 1) / max(4, ry) * 0.9); Q.shape(K.HALO, x, y, rx / 0.9, 0, 0, ry / 0.9, col, min(1, a), tk, 0, half || 0, max(0, 0.9 - 7 * tk), min(1, 0.9 + 7 * tk)); } },
      flare(Q, x, y, r, col, a, rot) { if (r > 1 && a > 0.01) Q.quad(K.FLARE, x, y, r, 0, 0, r, col, 1, rot || 0, 1 / max(4, r * (Q.k || 1)), min(1.5, a)); },
      rune(Q, x, y, R, turn, open, fl, a) { if (R > 2 && a > 0.01) litQuad(Q, K.RUNE, x, y, R, 0, 0, R, min(1, a), turn, cl(open), fl, 1 / max(4, R * (Q.k || 1)), 0, 0); },
      crack(Q, x, y, R, p, seed, a, sq) { if (R > 2 && a > 0.01) Q.shape(K.CRACK, x, y, R, 0, 0, R * (sq || 1), COL.scarlet, min(1, a), p, seed || 0, 0, 0, 1); },
    };

    /* ===== drawing ===== */
    /* (BH-aether) his aether lights the room: a wide soft scarlet light in the air behind him and under the monsters (so it hides nobody), a breath stronger as each surge leaves the roots, and
       smaller ones where the outer tendrils pass. Five draws of one small baked picture at most (one with Fewer effects), straight on the game's canvas: an empty painter batch costs nothing, a batch opened for this would cost a pass every frame of the hover */
    const LITT = [0, 3, 4, 7], SPR = [null, null];
    /* (the soft light, baked once: 0 the scarlet air, 1 a mote's hot middle) */
    function spr(i) { if (SPR[i]) return SPR[i]; const N = i ? 32 : 128, v = document.createElement('canvas'); v.width = v.height = N; const g = v.getContext('2d'), d = g.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N / 2), rgb = i ? '255,206,150' : '255,30,12'; for (let q = 0; q <= 10; q++) { const r = q / 10; d.addColorStop(r, 'rgba(' + rgb + ',' + (exp(-r * r * 4.2) * (1 - r * r)).toFixed(4) + ')'); } g.fillStyle = d; g.fillRect(0, 0, N, N); return (SPR[i] = v); }
    const lay = (c, i, x, y, r, a) => { if (a > 0.004 && r > 0.4) { c.globalAlpha = a > 1 ? 1 : a; c.drawImage(spr(i), x - r, y - r, r * 2, r * 2); } };
    function airLight(c, a) { const Tz = T(), S2 = a.bhS, ab = a.bh; if (!S2 || !ab || H.noFx() || !H.anW(a, 'chest', AW)) return; const u = cl(num0(S2.unfold)), dk = drive(S2), ph = num0(S2.ph), up = exp(-Math.pow((ph - 0.12) / 0.1, 2)) * (1 - dk), k = u * (a.alpha == null ? 1 : a.alpha) * (a.st === 'leave' ? max(0, 1 - (a.lv || 0) / 0.5) : 1); if (k < 0.02) return;
      c.save(); c.globalCompositeOperation = 'lighter'; lay(c, 0, sx(AW.x), sy(AW.y), Tz * (lowFx() ? 3.2 : 4.8), (0.25 + 0.08 * up + 0.25 * dk) * k);
      if (!lowFx()) for (let i = 0; i < 4; i++) if (H.anW(a, TON[LITT[i]], AW2)) lay(c, 0, sx(AW2.x), sy(AW2.y), Tz * 1.7, (0.165 + 0.055 * up + 0.17 * dk) * k); c.restore(); }
    function drawGround(Q, L, CR) { const Tz = T(); if (AF.on) afterGround(Q, Tz);
      // the Sweep's wake: on the floor, under him and the monsters
      for (const W of WKS) if (W.a) wake(Q, W);
      for (const a of L) { const ab = a.bh, A = ab && ab.act; if (!A) continue;
        if (A.kind === 'star' && A.marked) { const C = CFG.star, P8 = ab.sp8; let first = -1; for (let i = 0; i < 6; i++) { const ti = C.first + i * C.gap; if (A.t > ti + 0.05) continue; if (first >= 0 && abs(P8[i * 2] - P8[first * 2]) + abs(P8[i * 2 + 1] - P8[first * 2 + 1]) < 0.1) continue; if (first < 0) first = i; P.mark(Q, sx(P8[i * 2]), sy(P8[i * 2 + 1]), C.R * Tz, (A.t - C.mark) / (ti - C.mark), i * 3.1, i === 5, 0.62); } }
        // the Bind's rune circle at the gathering centre: opening as the ribbons fan, tightening and brightening as they reel, a flash at the snap
        if (A.kind === 'bind' && A.n) { const C = CFG.bind, k = sstep(C.fan * 0.4, C.wrap, A.t) * (1 - sstep(C.snap + 0.12, C.snap + 0.42, A.t)), reel = sstep(C.wrap, C.snap, A.t), fl = bump(A.t, C.snap - 0.05, C.snap, C.snap + 0.04, C.snap + 0.3);
          if (k > 0.02) { P.rune(Q, sx(A.cx), sy(A.cy), Tz * (2.25 - 0.55 * reel), A.t * 1.3, sstep(C.fan * 0.4, C.wrap + 0.1, A.t), fl + 0.25 * reel, 0.9 * k); Q.glow(sx(A.cx), sy(A.cy), Tz * 1.5, COL.scarlet, (0.14 + 0.2 * reel) * k); } } }
      for (let i = 0; i < EC; i++) { const j = i * EF, kd = ED[j], u = ED[j + 3] / ED[j + 4], x = sx(ED[j + 1]), y = sy(ED[j + 2]), R = ED[j + 5] * Tz, sd = ED[j + 10];
        if (kd === 3) { P.crack(Q, x, y, R, u, sd, 1); Q.glow(x, y, R * 0.5, COL.scarlet, 0.35 * (1 - u)); }
        else if (kd === 9) { Q.ring(x, y, R * eout(u), COL.gold, 0.7 * (1 - u), Tz * 0.08); Q.glow(x, y, R * 0.5, COL.pale, 0.2 * (1 - u)); }
        else if (kd === 11) P.shock(Q, x, y, R, R, eout(u), 0.03, sd, 0.9);
        else if (kd === 12) { Q.glow(x, y, R * 1.6, COL.gold, 0.42 * (1 - u) * (1 - u)); Q.ring(x, y, R * (0.25 + 0.75 * eout(u)), COL.gold, 0.8 * (1 - u), Tz * 0.07); if (ED[j + 7] > 0.5) Q.ring(x, y, R * (0.1 + 0.6 * eout(u)), COL.pale, 0.5 * (1 - u), Tz * 0.05); }
        else if (kd === 10) { const a2 = 0.9 * (1 - sstep(0.6, 1, u)); for (let q = 0; q < 2; q++) { const ex2 = ED[j + 6 + q * 2], ey2 = ED[j + 7 + q * 2]; solidQuad(Q, K.SCOR, x, y, ex2 * R, ey2 * R, -ey2 * R * 0.2, ex2 * R * 0.2, 1, 1, 1, a2, u, sd + q * 3, 0); } } }
      // dust, pebbles and thrown debris lie on the floor layer (laid over, under the bodies)
      for (let i = 0; i < PC; i++) { const j = i * PF, kd = PD[j + 9]; if (kd !== 1 && kd !== 2 && kd !== 9) continue; const u = PD[j + 6] / PD[j + 7], x = sx(PD[j]), y = sy(PD[j + 1]) - PD[j + 2] * Tz, s = PD[j + 8] * Tz;
        if (kd === 1) solidQuad(Q, K.GRIT, x, y, s * (1 + 1.2 * u), 0, 0, s * (0.7 + 0.7 * u), 0.5, 0.42, 0.36, 0.62, u, PD[j + 10], 0.7 * (1 - u));
        else solidQuad(Q, K.PEB, x, y, s, 0, 0, s, 1, 1, 1, 1 - sstep(0.7, 1, u), PD[j + 6] * 9 + PD[j + 10], PD[j + 10], kd === 9 ? 0.9 * (1 - u) : 0); } }
    /* FIRST USE, unseen: in the first frame he is drawn each of the painter's kinds lays one quad of a pixel at 1/170 of its light in a corner (its batch,
       its blend, both programs), and the negative's 'difference' is laid once over two black pixels (no change): nothing compiles or changes state for the
       first time at a cast. The cloud's program and the particles' are warmed by M3.age() and GP.age() (a 16 px pass each). */
    let PWN = 2, PWC = null; const SOLID = { GRIT: 1, PEB: 1, SCOR: 1, UMBRA: 1, ASH: 1 };
    function warmPaint(Q) { if (PWN <= 0) return; PWN--;   /* (two frames at each summon: a context lost since the last one has its programs again) */ for (const k in K) { if (SOLID[k]) solidQuad(Q, K[k], 1, 1, 1, 0, 0, 1, 0.1, 0.1, 0.1, 0.006, 0.5, 0.5, 0); else litQuad(Q, K[k], 1, 1, 1, 0, 0, 1, 0.006, 0.5, 0.5, 0, 0.1, 0.1, 0.1); } Q.glow(1, 1, 1, '#FFFFFF', 0.006); }
    function warmCanvas(c) { if (PWC === c) return; PWC = c; try { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'difference'; c.fillStyle = '#000'; c.fillRect(0, 0, 2, 2); c.restore(); } catch (e) {} }
    function drawAir(Q, L, CR) { const Tz = T(), lo = lowFx(); if (L.length && !ANI) ANI = L[0]; if (L.length) warmPaint(Q); if (AF.on) afterAir(Q, Tz);
      for (let q = 0; q < 2; q++) if (BT[q].n > 3 && clock - BT[q].S[((BT[q].h - 1 + NS) % NS) * 5 + 4] < BLIFE) ribbon(Q, BT[q], BLIFE, 0.5 * min(1, (BT[q].n - 3) / 4));   /* (the blade's own smear: eased in once it has swung a little) */
      for (const R of RB) if (R.on) ribbon(Q, R, RLIFE, 1);
      for (const a of L) { const ab = a.bh, A = ab && ab.act, al = (a.alpha == null ? 1 : a.alpha); if (!ab) continue;
        // Aether Bind: the pulses that race down each tendril as it tightens, the loops cinching round each captive
        if (A && A.kind === 'bind') { const C = CFG.bind, reel = sstep(C.wrap, C.snap, A.t), fl = sstep(C.snap - 0.04, C.snap, A.t) * (1 - sstep(C.snap, C.snap + 0.25, A.t)), racing = A.t > C.wrap && A.t < C.snap ? 1 : 0;
          for (let i = 0; i < 8; i++) { const e = ab.td[i]; if (!e.on || !e.m) continue; const tx = sx(e.x), ty = sy(e.y - e.z);
            if (H.anW(a, TRN[i], AW)) { const rx = sx(AW.x), ry = sy(AW.y), dx = tx - rx, dy = ty - ry;
              if (e.pulse > 0.01 && e.pulse < 0.99) { const p1 = e.pulse, p0 = max(0, p1 - 0.16); Q.rbeam(rx + dx * p0, ry + dy * p0, rx + dx * p1, ry + dy * p1, Tz * 0.11, COL.hot, 0.95 * al, 0, 1); Q.glow(rx + dx * p1, ry + dy * p1, Tz * 0.24, COL.hot, 0.9 * al); Q.glow(rx + dx * p1, ry + dy * p1, Tz * 0.55, COL.scarlet, 0.5 * al); }
              if (racing && !(lo && (i & 1))) for (let k = 0; k < 2; k++) { const p1 = ((A.t - C.wrap) / 0.2 + k * 0.5 + i * 0.37) % 1, p0 = max(0, p1 - 0.1), w = sin(PI * p1) * (0.35 + 0.5 * reel) * e.tension; Q.rbeam(rx + dx * p0, ry + dy * p0, rx + dx * p1, ry + dy * p1, Tz * 0.07, COL.hot, w * al, 0, 1); Q.glow(rx + dx * p1, ry + dy * p1, Tz * 0.3, COL.scarlet, 0.5 * w * al); } }
            if (e.wrap > 0.05 && !(lo && e.spare)) { const r0 = ((e.m.r || 0.4) + 0.62 + 0.1 * (i % 3)) * Tz; Q.quad(K.LOOP, tx, ty, r0, 0, 0, r0 * (0.5 + 0.12 * (i % 2)), COL.scarlet, min(1, e.wrap) * al, reel, i * 1.7, fl); } } }
        // Starfall: a pulse from each wing tip to its sigil, the sigils overhead and the cones of light they throw down, the line that sharpens into the lance
        if (A && A.kind === 'star') { const C = CFG.star, P8 = ab.sp8, cx = A.marked ? A.cx : A.tx, cy = A.marked ? A.cy : A.ty;
          for (let i = 0; i < 6; i++) { const tp = C.open + i * C.openGap, ti = C.first + i * C.gap, op = cl((A.t - tp - 0.16) / 0.22), gone = sstep(ti + 0.12, ti + 0.4, A.t); if (A.t < tp || gone >= 1) continue;
            const fl = sstep(ti - C.fall - 0.05, ti, A.t) * (1 - sstep(ti, ti + 0.25, A.t)), last = i === 5, rr = Tz * (last ? 0.9 : 0.78), ry = rr * 0.46, Wp = H.X.W ? H.X.W() : 0, Hp = H.X.H ? H.X.H() : 0, an = PI * (1 + (SLOT[i] + 0.5) / 6);
            const RXp = Wp > 100 ? min(3.2 * Tz, Wp / 2 - rr * 1.15) : 3.2 * Tz, cxs = Wp > 100 ? max(RXp + rr * 1.15, min(Wp - RXp - rr * 1.15, sx(cx))) : sx(cx), X0 = cxs + cos(an) * RXp, yr = sy(cy) + (sin(an) * 0.36 - 0.62) * C.zSig * Tz, Y0 = Hp > 100 ? max(Hp * 0.16 + ry, yr) : yr;   /* (kept whole on the screen, under the top bar) */
            if (A.t < tp + 0.5 && H.anW(a, WNM[i], AW)) { const wx = sx(AW.x), wy = sy(AW.y), p1 = cl((A.t - tp) / 0.2), p0 = max(0, p1 - 0.5), k = 1 - sstep(tp + 0.25, tp + 0.5, A.t); Q.rbeam(wx + (X0 - wx) * p0, wy + (Y0 - wy) * p0, wx + (X0 - wx) * p1, wy + (Y0 - wy) * p1, Tz * 0.12, COL.pale, 0.7 * k * al, 0.1, 1); Q.rbeam(wx, wy, X0, Y0, max(4, Tz * 0.1), COL.gold, 0.3 * k * al, 1, 0.4); }   /* (soft threads: at twice his size they are twice as long, and a pixel-wide line has a hard edge all along it) */
            if (op <= 0) continue;
            if (H.anW(a, WNM[i], AW)) Q.rbeam(sx(AW.x), sy(AW.y), X0, Y0, Tz * 0.11, COL.gold, 0.13 * op * (1 - gone) * al, 0.9, 0.5);   /* (the thin line of light that ties a sigil to its wing) */
            if (A.marked && !lo) { const gx = sx(P8[i * 2]), gy = sy(P8[i * 2 + 1]); P.cone(Q, X0, Y0, gx, gy, rr * 0.8, C.R * Tz * 0.6, (0.07 + 0.24 * fl) * op * (1 - gone) * sstep(C.mark, C.mark + 0.15, A.t), i * 2.3, A.t); }
            P.sigil(Q, X0, Y0, rr, ry, A.t * (1.5 + 0.2 * i) * (i % 2 ? 1 : -1), op, fl, (1 - gone), i * 1.3, last); Q.glow(X0, Y0, rr * 1.3, COL.gold, 0.14 * op * (1 - gone) + 0.16 * fl, 0.5);
            if (A.marked && A.t < ti + 0.02) { const gx = sx(P8[i * 2]), gy = sy(P8[i * 2 + 1]), ph = A.t < ti - C.fall ? cl((A.t - C.mark) / max(0.05, ti - C.fall - C.mark)) : 1 + cl((A.t - (ti - C.fall)) / C.fall); P.lance(Q, X0, Y0, gx, gy, Tz * 0.5, ph, last, 1, i * 2.1); } } }
        // the blades' light through a cut
        if (A && A.kind === 'cross') for (let q = 0; q < 2; q++) { const ph = q ? a.bhS.slashR : a.bhS.slashL; if (ph > 0.2 && ph < 0.8 && H.anW(a, q ? 'bladeTipR' : 'bladeTipL', AW)) { const w = sin(PI * (ph - 0.2) / 0.6) * al; P.flare(Q, sx(AW.x), sy(AW.y), Tz * 0.75 * SKs(), COL.pale, 0.55 * w, 0.5); if (!lo) Q.glow(sx(AW.x), sy(AW.y), Tz * 0.45, COL.hot, 0.5 * w); } } }
      for (let i = 0; i < EC; i++) { const j = i * EF, kd = ED[j], u = ED[j + 3] / ED[j + 4], x = sx(ED[j + 1]), y = sy(ED[j + 2]), R = ED[j + 5] * Tz, sd = ED[j + 10];
        if (kd === 0) { for (let q = 0; q < 2; q++) { const ex2 = ED[j + 6 + q * 2], ey2 = ED[j + 7 + q * 2]; Q.quad(K.XM, x, y, ex2 * R, ey2 * R, -ey2 * R * 0.3, ex2 * R * 0.3, COL.scarlet, 1, u, sd + q, 0); } }
        else if (kd === 1) { const ux = ED[j + 6], uy = ED[j + 7]; Q.quad(K.FAN, x, y, ux * R, uy * R, -uy * R, ux * R, COL.gold, 1, u, sd, 0); }
        else if (kd === 2) { Q.glow(x, y, R * (0.4 + 0.4 * u), COL.scarlet, 0.5 * (1 - u) * (1 - u)); Q.ring(x, y, R * (0.5 + 0.9 * eout(u)), COL.hot, 0.8 * (1 - u), Tz * 0.045, 0.6); P.flare(Q, x, y, R * 1.2 * (1 - 0.5 * u), COL.scarlet, 0.55 * (1 - u), 0.6); }
        else if (kd === 4) { Q.glow(x, y, R * (0.6 + 0.6 * u), COL.gold, 0.6 * (1 - u)); Q.glow(x, y, R * 0.3, '#FFFFFF', 0.7 * (1 - u)); if (!lo) P.flare(Q, x, y, R * 1.5 * (1 - 0.4 * u), COL.pale, 0.8 * (1 - u), 0.4); }
        else if (kd === 5) { Q.quad(K.IMP, x, y, R, 0, 0, R * 0.85, COL.gold, 1, u, sd, ED[j + 7]); }
        else if (kd === 7) { Q.glow(x, y, R * (0.6 + 0.6 * u), COL.scarlet, 0.6 * (1 - u)); }
        else if (kd === 8) { const w = (1 - u) * (1 - u); Q.glow(x, y, R * (0.5 + u), '#FFFFFF', 0.9 * w); P.flare(Q, x, y, R * 3.2 * (1 - u * 0.4), COL.hot, 1.2 * w, 0.66); } }
      for (let i = 0; i < PC; i++) { const j = i * PF, kd = PD[j + 9]; if (kd === 1 || kd === 2 || kd === 9) continue; const u = PD[j + 6] / PD[j + 7], s = PD[j + 8], x = sx(PD[j]), y = sy(PD[j + 1]) - PD[j + 2] * Tz;
        if (kd === 0 || kd === 6) { const b = kd ? 0.05 : 0.04, x1 = sx(PD[j] - PD[j + 3] * b), y1 = sy(PD[j + 1] - PD[j + 4] * b) - (PD[j + 2] - PD[j + 5] * b) * Tz, w = 1 - u * u; Q.rbeam(x1, y1, x, y, Tz * 0.03 * s + 0.6, kd ? COL.scarlet : u < 0.55 ? COL.gold : COL.ember, 0.9 * w, 0.05, 1); if (u < 0.45) Q.rbeam(x + (x1 - x) * 0.45, y + (y1 - y) * 0.45, x, y, Tz * 0.016 * s + 0.5, COL.hot, 0.9 * (1 - u / 0.45), 0.1, 1); Q.glow(x, y, Tz * 0.06 * s + 1, u < 0.5 ? '#FFFFFF' : COL.pale, 0.8 * (1 - u)); }   /* (a spark: white-hot at its head while young, gold, then an ember) */
        else if (kd === 3) Q.quad(K.FRAG, x, y, Tz * 0.11 * s, 0, 0, Tz * 0.11 * s, COL.gold, 1 - sstep(0.6, 1, u), PD[j + 6] * 11 + PD[j + 10], 0, 0);
        else if (kd === 4) { Q.glow(x, y, Tz * 0.09 * s + 1, COL.scarlet, 0.85 * (1 - u)); if (s > 0.9) Q.glow(x, y, Tz * 0.035 * s + 0.6, COL.hot, 0.7 * (1 - u)); }
        else if (kd === 5) { const w = sstep(0, 0.1, u) * (1 - u) * (0.7 + 0.3 * sin(PD[j + 6] * 17 + PD[j + 10])); Q.glow(x, y, Tz * 0.07 * s + 1, COL.ember, 0.8 * w); Q.glow(x, y, Tz * 0.03 * s + 0.5, COL.pale, 0.6 * w); }
        else if (kd === 7) { const w = sstep(0, 0.15, u) * (1 - u) * (0.55 + 0.45 * sin(PD[j + 6] * 13 + PD[j + 10])); Q.glow(x, y, Tz * 0.06 * s + 1, COL.gold, 0.8 * w); }
        else if (kd === 8) solidQuad(Q, K.ASH, x, y, Tz * 0.05 * s + 0.8, 0, 0, Tz * 0.05 * s + 0.8, 1, 1, 1, 0.85 * sstep(0, 0.1, u) * (1 - sstep(0.7, 1, u)), PD[j + 6] * 3 + PD[j + 10], PD[j + 10], 1 - sstep(0, 0.35, u)); } }
    /* over his body: the wing tips' glints as a pulse arrives; the arrival (the Star Core's ignition, light running out along each wing as it unfolds);
       the Star Core's flare while it stands open; a last light at the star as he goes */
    function drawBody(Q, a) { const S2 = a.bhS, ab = a.bh, Tz = T(), al = a.alpha == null ? 1 : a.alpha; if (!S2 || !ab) return; ANI = a; drawAether(Q, a, Tz, al);
      for (let i = 0; i < 6; i++) { const w = S2.wingPulse[i]; if (w > 0.6 && H.anW(a, WNM[i], AW)) { const k = (w - 0.6) / 0.4; Q.glow(sx(AW.x), sy(AW.y), Tz * 0.3 * SKs(), COL.pale, 0.9 * k * al); P.flare(Q, sx(AW.x), sy(AW.y), Tz * 0.7 * k * SKs(), COL.gold, 0.9 * k * al, 0.3); } }
      const E = CFG.enter, en = ab.en;
      if (en >= 0 && en < E + 0.5 && a.st === 'enter') {
        const ig = bump(en, E * 0.16, E * 0.2, E * 0.34, E * 0.7); if (ig > 0.01 && H.anW(a, 'star', AW)) { const x = sx(AW.x), y = sy(AW.y), g = sstep(E * 0.16, E * 0.5, en); const k2 = SKs(); P.flare(Q, x, y, Tz * (0.8 + 2.4 * ig) * k2, COL.star, 1.3 * ig * al, 0); Q.glow(x, y, Tz * (0.5 + 1.2 * g) * k2, COL.star, 0.7 * ig * al); Q.ring(x, y, Tz * (0.3 + 3.2 * g) * k2, COL.star, 0.6 * (1 - g) * al, Tz * 0.05); }
        for (let p = 0; p < 3; p++) { const t0 = E * (0.34 + 0.16 * p), u = (en - t0) / 0.42; if (u <= 0 || u >= 1.6) continue; const k = (1 - sstep(0.9, 1.6, u)) * al;
          for (let s = 0; s < 2; s++) { if (!H.anW(a, SHN[s], AW) || !H.anW(a, WNM[p * 2 + s], AW2)) continue; const x0 = sx(AW.x), y0 = sy(AW.y), x1 = sx(AW2.x), y1 = sy(AW2.y), p1 = cl(u), p0 = max(0, p1 - 0.75);
            Q.rbeam(x0 + (x1 - x0) * p0, y0 + (y1 - y0) * p0, x0 + (x1 - x0) * p1, y0 + (y1 - y0) * p1, Tz * 0.2 * SKs(), p === 1 ? COL.gold : COL.scarlet, 0.5 * k, 0, 1); Q.glow(x0 + (x1 - x0) * p1, y0 + (y1 - y0) * p1, Tz * 0.4, p === 1 ? COL.pale : COL.scarlet, 0.6 * k * (1 - sstep(0.85, 1.2, u)));
            if (u > 0.9) { const g = (u - 0.9) / 0.7; P.flare(Q, x1, y1, Tz * (1.1 - 0.4 * g), p === 1 ? COL.gold : COL.scarlet, 1.1 * (1 - g) * al, 0.4); } } } }
      if (S2.starOpen > 0.05 && H.anW(a, 'star', AW)) { const k = cl(S2.starOpen) * al, pu = 0.88 + 0.12 * sin(clock * 2.4);   /* (0.38 Hz: the star breathes with him) */ P.flare(Q, sx(AW.x), sy(AW.y), Tz * (0.9 + 1.3 * k) * pu * SKs(), COL.star, 0.9 * k, 0); Q.glow(sx(AW.x), sy(AW.y), Tz * 0.8 * k * SKs(), COL.star, 0.5 * k); }
      if (a.st === 'leave' && H.anW(a, 'star', AW)) { const u = cl((a.lv || 0) / 0.7), w = bump(u, 0, 0.25, 0.5, 1); P.flare(Q, sx(AW.x), sy(AW.y), Tz * (0.6 + 1.6 * u), COL.ember, 0.9 * w, 0.3 * u); Q.glow(sx(AW.x), sy(AW.y), Tz * (1 + 2 * u), COL.scarlet, 0.4 * w); } }

    /* ===== the 2D pictures (no painter): the same pools and states as plain canvas shapes ===== */
    function draw2D(c, layer, L, CR) { const Tz = T(); c.save(); c.lineCap = 'round'; if (L.length && !ANI) ANI = L[0];
      if (AF.on) { const k = afterK(), x = sx(AF.x), y = sy(AF.y); c.globalCompositeOperation = 'lighter'; if (layer === 0) { c.globalAlpha = 0.22 * k; c.fillStyle = COL.ember; c.beginPath(); c.ellipse(x, y, Tz * 5, Tz * 2.5, 0, 0, TAU); c.fill(); }
        else for (let i = 0; i < (lowFx() ? 14 : 30); i++) { const h = (sin(i * 127.1 + AF.seed) * 43758.5453) % 1, h2 = (sin(i * 311.7 + AF.seed) * 43758.5453) % 1, ph = (abs(h2) * 7 + AF.t * (0.08 + 0.05 * abs(h))) % 1, px = x + h * Tz * 7 + sin(AF.t * 0.6 + i) * Tz * 0.3, py = y - abs(h2) * Tz * 5 - ph * Tz * 1.6; c.globalAlpha = 0.8 * k * sin(PI * ph); c.fillStyle = i % 4 ? COL.ember : COL.gold; c.fillRect(px - 1.5, py - 1.5, 3, 3); } }
      if (layer === 0) { c.globalCompositeOperation = 'lighter';
        if (TB.on && TB.lit > 0.01) { const B = TB; c.globalAlpha = 0.5 * B.lit; c.strokeStyle = COL.gold; c.lineWidth = max(1, Tz * 0.1); c.beginPath(); c.moveTo(sx(B.cx), sy(B.cy)); c.lineTo(sx(B.cx + cos(B.th) * B.R), sy(B.cy + sin(B.th) * B.R)); c.stroke(); c.globalAlpha = 0.3 * B.lit; c.beginPath(); c.arc(sx(B.cx), sy(B.cy), B.R * Tz, 0, TAU); c.stroke(); }
        for (const a of L) { const ab = a.bh, A = ab && ab.act; if (!A) continue; if (A.kind === 'star' && A.marked) { const C = CFG.star, P8 = ab.sp8; c.strokeStyle = COL.gold; c.lineWidth = 2; for (let i = 0; i < 6; i++) { if (A.t > C.first + i * C.gap + 0.05) continue; c.globalAlpha = 0.7; c.beginPath(); c.arc(sx(P8[i * 2]), sy(P8[i * 2 + 1]), C.R * Tz, 0, TAU); c.stroke(); } }
          if (A.kind === 'bind' && A.n && A.t < CFG.bind.snap + 0.3) { c.strokeStyle = COL.scarlet; c.lineWidth = 2; for (let q = 0; q < 2; q++) { c.globalAlpha = 0.5 - 0.15 * q; c.beginPath(); c.arc(sx(A.cx), sy(A.cy), Tz * (1.9 - 0.7 * q), 0, TAU); c.stroke(); } } }
        for (let i = 0; i < EC; i++) { const j = i * EF, kd = ED[j], u = ED[j + 3] / ED[j + 4]; if (kd !== 3 && kd !== 9 && kd !== 11 && kd !== 12) continue; c.globalAlpha = 0.7 * (1 - u); c.strokeStyle = kd === 3 || kd === 11 ? COL.scarlet : COL.gold; c.lineWidth = max(1, Tz * 0.07); c.beginPath(); c.arc(sx(ED[j + 1]), sy(ED[j + 2]), max(1, ED[j + 5] * Tz * eout(u)), 0, TAU); c.stroke(); }
        c.globalCompositeOperation = 'source-over'; for (let i = 0; i < PC; i++) { const j = i * PF, kd = PD[j + 9]; if (kd !== 1 && kd !== 2 && kd !== 9) continue; const u = PD[j + 6] / PD[j + 7], s = max(1, PD[j + 8] * Tz * (kd === 1 ? 0.6 : 1)); c.globalAlpha = (kd === 1 ? 0.35 : 0.9) * (1 - u); c.fillStyle = kd === 1 ? '#6A5A50' : '#3A302C'; c.fillRect(sx(PD[j]) - s, sy(PD[j + 1]) - PD[j + 2] * Tz - s, s * 2, s * 2); } }
      else { c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round';
        for (const R of RB) { if (!R.on || R.n < 2) continue; const j0 = ((R.h - 1 + NS) % NS) * 5, k = R.end >= 0 ? 1 - cl((clock - R.end) / RLIFE) : 1; c.globalAlpha = 0.5 * k; c.strokeStyle = COL.scarlet; c.lineWidth = max(2, Tz * 0.3); c.beginPath(); c.moveTo(sx(R.S[j0]), sy(R.S[j0 + 1])); c.lineTo(sx(R.S[j0 + 2]), sy(R.S[j0 + 3])); c.stroke(); c.globalAlpha = 0.95 * k; c.strokeStyle = '#FFFFFF'; c.lineWidth = max(1, Tz * 0.07); c.stroke(); }
        if (TT.a && TT.n > 2) { c.strokeStyle = COL.gold; c.lineWidth = max(1.5, Tz * 0.08); c.globalAlpha = 0.7; c.beginPath(); let m = 0; for (let k = 0; k < TT.n; k++) { const j = ((TT.h - 1 - k + NT * 2) % NT) * 3; if (clock - TT.P[j + 2] > ALIFE) break; if (m++) c.lineTo(sx(TT.P[j]), sy(TT.P[j + 1])); else c.moveTo(sx(TT.P[j]), sy(TT.P[j + 1])); } if (m > 1) c.stroke(); }
        for (const a of L) { const ab = a.bh, A = ab && ab.act; if (!A) continue;
          if (A.kind === 'star') { const C = CFG.star, P8 = ab.sp8, cx = A.marked ? A.cx : A.tx, cy = A.marked ? A.cy : A.ty; for (let i = 0; i < 6; i++) { const tp = C.open + i * C.openGap, ti = C.first + i * C.gap; if (A.t < tp + 0.16 || A.t > ti + 0.3) continue; sigAt(a, i, cx, cy, SG); const X0 = sx(SG.x), Y0 = sy(SG.y);
              c.globalAlpha = 0.8; c.strokeStyle = COL.gold; c.lineWidth = 2; c.beginPath(); c.ellipse(X0, Y0, Tz * 0.98, Tz * 0.45, 0, 0, TAU); c.stroke(); c.globalAlpha = 0.5; c.lineWidth = 1; c.beginPath(); c.ellipse(X0, Y0, Tz * 0.6, Tz * 0.28, 0, 0, TAU); c.stroke(); if (A.marked && A.t < ti) { const f = cl((A.t - (ti - C.fall)) / C.fall); c.globalAlpha = 0.25 + 0.7 * f; c.lineWidth = 1 + 3 * f; c.beginPath(); c.moveTo(X0, Y0); c.lineTo(lerp(X0, sx(P8[i * 2]), max(0.15, f)), lerp(Y0, sy(P8[i * 2 + 1]), max(0.15, f))); c.stroke(); } } }
          if (A.kind === 'bind') for (let i = 0; i < 8; i++) { const e = ab.td[i]; if (!e.on || !e.m || e.wrap < 0.05) continue; c.globalAlpha = 0.7 * e.wrap; c.strokeStyle = COL.scarlet; c.lineWidth = 2; c.beginPath(); c.ellipse(sx(e.x), sy(e.y - e.z), Tz * ((e.m.r || 0.4) + 0.4), Tz * ((e.m.r || 0.4) + 0.4) * 0.5, 0, 0, TAU); c.stroke(); } }
        for (let i = 0; i < EC; i++) { const j = i * EF, kd = ED[j], u = ED[j + 3] / ED[j + 4], x = sx(ED[j + 1]), y = sy(ED[j + 2]), R = ED[j + 5] * Tz; if (kd === 3 || kd === 9 || kd === 10 || kd === 11 || kd === 12) continue;
          if (kd === 0) { c.strokeStyle = '#FFFFFF'; c.lineWidth = max(1.5, Tz * 0.09); c.globalAlpha = 1 - u; for (let q = 0; q < 2; q++) { const ex2 = ED[j + 6 + q * 2] * R * (1 - u), ey2 = ED[j + 7 + q * 2] * R * (1 - u); c.beginPath(); c.moveTo(x - ex2, y - ey2); c.lineTo(x + ex2, y + ey2); c.stroke(); } }
          else { c.globalAlpha = 0.6 * (1 - u); c.fillStyle = kd === 2 || kd === 7 ? COL.scarlet : COL.gold; c.beginPath(); c.arc(x, y, max(1, R * (0.3 + 0.5 * u)), 0, TAU); c.fill(); } }
        for (let i = 0; i < PC; i++) { const j = i * PF, kd = PD[j + 9]; if (kd === 1 || kd === 2 || kd === 9) continue; const u = PD[j + 6] / PD[j + 7], s = max(1, Tz * 0.05 * PD[j + 8]); c.globalAlpha = 0.85 * (1 - u); if (kd === 8) { c.globalCompositeOperation = 'source-over'; c.fillStyle = '#2A2224'; } else { c.globalCompositeOperation = 'lighter'; c.fillStyle = kd === 4 || kd === 6 ? COL.scarlet : kd === 5 ? COL.ember : COL.gold; } c.fillRect(sx(PD[j]) - s, sy(PD[j + 1]) - PD[j + 2] * Tz - s, s * 2, s * 2); } }
      c.restore(); }

    /* ================= M3: Final Judgement's volumes on the mesh system's context (GLM_FXV, 20k5uz) =================
       A small set of meshes built once (two spheres with even vertices, a flared column, two tori), kept resident on the GPU and drawn many times a
       frame, each with its own transform, heat, erosion, seed and billow (the vertex stage pushes the surface out along its normals in round
       domes and sharp creases and rolls that pattern over; the fragment stage is fire or lit smoke). One pass, the mesh system's own depth
       buffer (lobes hide what is behind them), laid on the game canvas where it stands. World here: x right, y toward the viewer, z up, in
       units of `unit` px, round the impact point; the view is an oblique one (heights 0.93, depth 0.36). Items are pooled records; nothing is
       allocated while it plays. */
    const M3 = (() => {
      let MESH = null, failed = false; const ITEMS = [], POOL = []; let N = 0, tt = 0; const ST = { tris: 0, calls: 0, passes: 0, W: 0, H: 0, ms: 0 };
      const CP = 0.93, SPv = 0.36, PX = [1, 0, 0], PY = [0, SPv, -CP], PDv = [0, CP * 0.3, SPv * 0.3] /* (depth kept inside the clip range out to the shock ring) */, UP = [0, 0, 1], LK = [0.3, 0.45, 0.84];
      const Sv = { px: PX, py: PY, pd: PDv, cl: [0, 0, 0, 0], v: [0, CP, SPv], lk: LK, ls: LK, lr: [-0.5, -0.3, 0.6], up: UP, low: false, t: 0, keep: 2, rim: [0, 0, 0], amb: [0, 0, 0] };
      const G = () => (typeof GLM_FXV !== 'undefined' ? GLM_FXV : null), sync = () => typeof window !== 'undefined' && window.__BH_SYNC === 1;
      const ok = () => { try { const g = G(); return !failed && !H.noFx() && !!g && g.ok(sync()); } catch (e) { return false; } };
      /* a sphere made from a cube (even vertices, no poles; n cells an edge); normals = positions; att.y its height 0..1 */
      function sphere(n) { const nv = 6 * (n + 1) * (n + 1), pos = new Float32Array(nv * 3), att = new Float32Array(nv * 3), idx = new Uint16Array(36 * n * n); let v = 0, k = 0;
        for (let f = 0; f < 6; f++) { const b = v;
          for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const p = Math.tan((i / n - 0.5) * PI / 2), q = Math.tan((j / n - 0.5) * PI / 2); let x, y, z; if (f === 0) { x = 1; y = p; z = q; } else if (f === 1) { x = -1; y = -p; z = q; } else if (f === 2) { x = -p; y = 1; z = q; } else if (f === 3) { x = p; y = -1; z = q; } else if (f === 4) { x = p; y = q; z = 1; } else { x = p; y = -q; z = -1; }
            const l = hypot(x, y, z); pos[v * 3] = x / l; pos[v * 3 + 1] = y / l; pos[v * 3 + 2] = z / l; att[v * 3 + 1] = 0.5 + 0.5 * z / l; v++; }
          for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = b + j * (n + 1) + i; idx[k++] = a; idx[k++] = a + 1; idx[k++] = a + n + 2; idx[k++] = a; idx[k++] = a + n + 2; idx[k++] = a + n + 1; } }
        return { pos, nrm: new Float32Array(pos), att, idx, nv, ntri: k / 3, gl: null }; }
      /* a column round z, one unit tall: radius prof(v) at height v; att.y = v */
      function lathe(prof, seg, rings) { const nv = (seg + 1) * (rings + 1), pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3), att = new Float32Array(nv * 3), idx = new Uint16Array(seg * rings * 6); let v = 0, k = 0;
        for (let j = 0; j <= rings; j++) { const h = j / rings, r = prof(h), dr = (prof(min(1, h + 0.01)) - prof(max(0, h - 0.01))) / 0.02; for (let i = 0; i <= seg; i++) { const ph = i / seg * TAU, c = cos(ph), s = sin(ph), l = hypot(1, dr); pos[v * 3] = r * c; pos[v * 3 + 1] = r * s; pos[v * 3 + 2] = h; nrm[v * 3] = c / l; nrm[v * 3 + 1] = s / l; nrm[v * 3 + 2] = -dr / l; att[v * 3 + 1] = h; v++; } }
        for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i; idx[k++] = a; idx[k++] = a + 1; idx[k++] = a + seg + 2; idx[k++] = a; idx[k++] = a + seg + 2; idx[k++] = a + seg + 1; }
        return { pos, nrm, att, idx, nv, ntri: k / 3, gl: null }; }
      /* a torus round z: ring radius 1, tube radius r; att.y its height across the tube 0..1 */
      function torus(r, seg, rs) { const nv = (seg + 1) * (rs + 1), pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3), att = new Float32Array(nv * 3), idx = new Uint16Array(seg * rs * 6); let v = 0, k = 0;
        for (let j = 0; j <= seg; j++) { const th = j / seg * TAU, ct = cos(th), st2 = sin(th); for (let i = 0; i <= rs; i++) { const ph = i / rs * TAU, cp = cos(ph), sp = sin(ph); pos[v * 3] = (1 + r * cp) * ct; pos[v * 3 + 1] = (1 + r * cp) * st2; pos[v * 3 + 2] = r * sp; nrm[v * 3] = cp * ct; nrm[v * 3 + 1] = cp * st2; nrm[v * 3 + 2] = sp; att[v * 3 + 1] = 0.5 + 0.5 * sp; v++; } }
        for (let j = 0; j < seg; j++) for (let i = 0; i < rs; i++) { const a = j * (rs + 1) + i; idx[k++] = a; idx[k++] = a + 1; idx[k++] = a + rs + 2; idx[k++] = a; idx[k++] = a + rs + 2; idx[k++] = a + rs + 1; }
        return { pos, nrm, att, idx, nv, ntri: k / 3, gl: null }; }
      function build() { if (MESH || failed) return MESH; try { const lo = lowFx();
          MESH = { lobe: sphere(lo ? 10 : 15), ball: sphere(lo ? 8 : 12),
            column: lathe(h => 0.74 + 1.25 * exp(-h / 0.075) + 1.5 * pow(h, 5), lo ? 22 : 30, lo ? 14 : 22),   /* (a stem flared at its foot, where the fireball stands, and again where it opens under the cap) */
            ring: torus(0.012, lo ? 48 : 72, 6), dust: torus(0.16, lo ? 40 : 60, lo ? 8 : 12) }; } catch (e) { failed = true; MESH = null; try { console.warn('Bahamut M3: ' + (e && e.message)); } catch (e2) {} }
        return MESH; }
      function begin(t) { N = 0; ITEMS.length = 0; tt = t; }
      /* a mesh of `kind` at (x, y, z), scaled (sx2, sy2, sz2), turned rot about z; a alpha (under 1: no depth written), heat, glow2, seed, spill its erosion,
         wear how far it has cooled; amp its billow (0 none) in the mesh's own units, freq, roll (rad) and morph (rad) */
      function add(mesh, kind, x, y, z, sx2, sy2, sz2, rot, a, heat, glow2, seed, spill, wear, amp, freq, roll, morph) { if (!(a > 0.004) || !MESH || !MESH[mesh]) return; const it = POOL[N] || (POOL[N] = { mesh: null, R0: [0, 0, 0], R1: [0, 0, 0], R2: [0, 0, 0], T: [0, 0, 0], alpha: 1, glow: 0, glow2: 0, fx: 0, spill: 0, kind: 0, wear: 0, dsp: null, D: [0, 0, 0, 0], outline: false }); N++;
        const c = cos(rot || 0), s = sin(rot || 0); it.mesh = MESH[mesh]; it.R0[0] = c * sx2; it.R0[1] = s * sx2; it.R0[2] = 0; it.R1[0] = -s * sy2; it.R1[1] = c * sy2; it.R1[2] = 0; it.R2[0] = 0; it.R2[1] = 0; it.R2[2] = sz2; it.T[0] = x; it.T[1] = y; it.T[2] = z;
        it.alpha = a > 1 ? 1 : a; it.kind = kind; it.glow = heat || 0; it.glow2 = glow2 || 0; it.fx = seed || 0; it.spill = spill || 0; it.wear = wear || 0; if (amp > 0) { it.D[0] = amp; it.D[1] = freq || 3; it.D[2] = roll || 0; it.D[3] = morph || 0; it.dsp = it.D; } else it.dsp = null; ITEMS.push(it); }
      /* draw the pass: (X0, Y0) the impact point on the canvas (the 2D path's coordinates), unit px a world unit, the box it may reach (world units left / right / up / down),
         ga the whole picture's alpha */
      function flush(c, X0, Y0, unit, bl, br, bu, bd, ga) { if (!N || !ok() || !build()) return false; const M = c.getTransform(), cv0 = c.canvas, k = Math.sqrt(abs(M.a * M.d - M.b * M.c)) || 1;
        // the pass's box on the canvas (device px), cut to the canvas, drawn at a reduced scale (a soft volume: it needs no more), never over 1.1 Mpx
        let x0 = M.a * (X0 - bl * unit) + M.e, x1 = M.a * (X0 + br * unit) + M.e, y0 = M.d * (Y0 - bu * unit) + M.f, y1 = M.d * (Y0 + bd * unit) + M.f; x0 = max(0, floor(x0)); y0 = max(0, floor(y0)); x1 = min(cv0.width, Math.ceil(x1)); y1 = min(cv0.height, Math.ceil(y1)); if (x1 - x0 < 8 || y1 - y0 < 8) return false;
        const g = G(); let sc = (lowFx() ? 0.42 : 0.62) * (g.soft ? 0.6 : 1); const area = (x1 - x0) * (y1 - y0) * sc * sc; if (area > 1.1e6) sc *= sqrt(1.1e6 / area); const W = max(8, Math.round((x1 - x0) * sc)), Hh = max(8, Math.round((y1 - y0) * sc));
        const ox = (M.a * X0 + M.e - x0) * sc, oy = (M.d * Y0 + M.f - y0) * sc, ku = unit * k * sc; Sv.cl[0] = 2 * ku / W; Sv.cl[1] = 2 * ox / W - 1; Sv.cl[2] = -2 * ku / Hh; Sv.cl[3] = 1 - 2 * oy / Hh; Sv.t = tt % 1000; Sv.low = lowFx();
        Sv.rim[2] = 0;   /* (no clear spot) */
        const t0 = typeof performance !== 'undefined' ? performance.now() : 0; let cvs = null; try { cvs = g.render(W, Hh, Sv, ITEMS, sync()); } catch (e) { failed = true; return false; } if (!cvs) return false;
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = ga == null ? 1 : cl(ga); c.globalCompositeOperation = 'source-over'; c.imageSmoothingEnabled = true; c.drawImage(cvs, 0, 0, W, Hh, x0, y0, x1 - x0, y1 - y0); c.restore();
        try { const s2 = g.stats; ST.tris = s2.tris; ST.calls = s2.calls; } catch (e) {} ST.passes = 1; ST.W = W; ST.H = Hh; ST.ms = typeof performance !== 'undefined' ? performance.now() - t0 : 0; return true; }
      /* the ray-marched cloud laid on the canvas (FXC above): the same box and scale as a pass of meshes, a little coarser (it is soft); o: { S, G, H (its shape and heat), seed } */
      const BX = [0, 0, 0, 0];
      function volume(c, X0, Y0, unit, bl, br, bu, bd, ga, o) { ST.vpx = 0; if (failed || H.noFx() || !FXC.ok(sync())) return false; const M = c.getTransform(), cv0 = c.canvas, k = Math.sqrt(abs(M.a * M.d - M.b * M.c)) || 1;
        let x0 = max(0, floor(M.a * (X0 - bl * unit) + M.e)), x1 = min(cv0.width, Math.ceil(M.a * (X0 + br * unit) + M.e)), y0 = max(0, floor(M.d * (Y0 - bu * unit) + M.f)), y1 = min(cv0.height, Math.ceil(M.d * (Y0 + bd * unit) + M.f)); if (x1 - x0 < 8 || y1 - y0 < 8) return true;   /* (off the screen: drawn, nothing to see) */
        const lo = lowFx(), cap = lo ? 9e4 : 2.6e5, sc = min(lo ? 0.4 : o.fine ? 0.62 : 0.55, sqrt(cap / ((x1 - x0) * (y1 - y0)))), W = max(8, Math.round((x1 - x0) * sc)), Hh = max(8, Math.round((y1 - y0) * sc)), ux = M.a * unit, uy = M.d * unit, cx = M.a * X0 + M.e, cy = M.d * Y0 + M.f;
        BX[0] = (x0 - cx) / ux; BX[1] = (y0 - cy) / uy; BX[2] = (x1 - cx) / ux; BX[3] = (y1 - cy) / uy;
        let cvs = null; try { cvs = FXC.render(W, Hh, BX, o.S, o.G, o.H, o.him, o.seed % 17, lo ? 34 : (o.fine ? 88 : 70) - (o.look ? 24 * o.H[2] : 0), lo ? 2 : o.look ? 5 : 4, sync()); } catch (e) { return false; } if (!cvs) return false;
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = ga == null ? 1 : cl(ga); c.globalCompositeOperation = 'source-over'; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(cvs, 0, 0, W, Hh, x0, y0, x1 - x0, y1 - y0); c.restore(); ST.passes = 1; ST.vpx = W * Hh; ST.calls++; return true; }
      function release() { const g = G(); if (MESH && g) for (const k2 in MESH) try { g.free(MESH[k2]); } catch (e) {} warmed = false; }   // (the GPU buffers go; the arrays stay and upload again at the next summon)
      /* as he arrives: the meshes are built and the volumes' program starts compiling (in the background where the driver can), so nothing hitches at the judgement */
      let wantWarm = false, warmed = false;
      function warm() { try { const g = G(); if (!g || failed || H.noFx()) return false; build(); wantWarm = true; const r0 = g.ok(false); FXC.ok(false); return r0 && !!MESH; } catch (e) { return false; } }
      /* once the program is there: every mesh uploaded and every kind drawn once into a 16 px pass nobody sees (drivers that finish a program at its first draw do it now, not at the detonation) */
      function age() { if (!wantWarm || warmed || failed || !MESH) return; const g = G(); let rdy = false; try { rdy = !!g && g.ok(false) && (FXC.failed || FXC.ok(false)); } catch (e) {} if (!rdy) return; warmed = true; wantWarm = false; try { FXC.render(16, 16, [-3, -9, 3, 1], [8, 6, 2.4, 1.6], [4, 1, 2, 0.2], [1, 0, 0, 1], [0, 0, 0, 0], 0, 8, 2, false); } catch (e) {}
        try { begin(0); add('lobe', MK.cap, 0, 0, 0, 1, 1, 1, 0, 1, 1, 1, 0, 0, 0, 0.2, 2, 0, 0); add('ball', MK.cap, 0, 0, 0, 1, 1, 1, 0, 1, 1, 1, 0, 0.2, 0, 0.2, 2, 0, 0); add('column', MK.column, 0, 0, 0, 1, 1, 1, 0, 0.99, 1, 0, 0, 0, 0, 0.05, 4, 0, 0); add('lobe', MK.plasma, 0, 0, 0, 1, 1, 1, 0, 0.99, 1, 0, 0, 0, 0, 0.1, 2, 0, 0); add('ring', MK.ring, 0, 0, 0, 1, 1, 1, 0, 0.99, 1, 0, 0, 0, 0, 0); add('dust', MK.dust, 0, 0, 0, 1, 1, 1, 0, 0.9, 1, 0, 0, 0, 0, 0.05, 7, 0, 0);
          Sv.cl[0] = 0.3; Sv.cl[1] = 0; Sv.cl[2] = -0.3; Sv.cl[3] = 0; Sv.rim[2] = 0; Sv.t = 0; g.render(16, 16, Sv, ITEMS, false); } catch (e) {} N = 0; ITEMS.length = 0; }
      return { ok, build, begin, add, flush, volume, release, warm, age, stats: ST, CP, SPv, get count() { return N; }, get meshes() { return MESH; }, get warmed() { return warmed; } };
    })();

    return { cut, loose, xflash, wrapped, snap, bindPulse, front, flick, sweepHit, marks, impact, arrive, blast, GP, afterT, cloudLeft, afterIn, charge, drawGP: (c, under) => { if (!under) warmCanvas(c); return GP.draw(c, AF.on ? afterK() : 1, under); }, aftermath, after, afterK, SK, SKs, ev, part, flash, update, clear, clearAll, count, linger, airLight, motes, drawGround, drawAir, drawBody, draw2D, P, K, MK, M3, volOk: () => { try { return !H.noFx() && FXC.ok(typeof window !== 'undefined' && window.__BH_SYNC === 1); } catch (e) { return false; } }, solidQuad, litQuad, release: () => M3.release(), warm: () => { GP.warm(); return M3.warm(); }, rnd,
      get events() { return EC; }, get parts() { return PC; }, get ribbons() { let n = 0; for (const R of RB) if (R.on) n++; return n; }, get tail() { return TB.on ? TB.n : 0; }, get clock() { return clock; }, NP, NE };
  }
  return { create, FXC, K, MK };
})();
if (typeof self !== 'undefined') self.BAHA_FX = BAHA_FX;
