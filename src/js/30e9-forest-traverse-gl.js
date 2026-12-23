/* ---------- AF_PK: the Ancient Forest's props as models (FA-props; docs/FOREST.md "The graphics round") ----------
   What stands on the forest's floor and is used, struck or avoided: this file holds what the three props files share (materials
   240..289 of the forest's own small program, the modelling helpers, the picture shelf) and the models of the 36 Traverse devices,
   the jump courses' lips and the eight traps. 30i4 has the ore, the patches, the camps and the breakables, 30g9 the effects.
     MODEL    a function (B, k) that builds into a mesh builder in tiles: x east, y toward the viewer, z up, its foot at 0, 0, 0.
     PICTURE  AF_PK.pic(key, make, o) -> { cv, s, x, y } | null: the model rendered once at the zoom's own size through the art kit
              (30a2) and kept; x, y is its foot in the picture. o.top: seen from straight above (what lies on the ground: its measures are
              the world's own circles). One new picture a frame while playing. null (no WebGL, not yet made): the caller's plain drawing.
     MEMORY   AF_PK.stats.bytes, held under AF_PK.CAP by letting the longest unused go; AF_PK.free() at the end of a visit. */
const AF_PK = (() => {
  const PI = Math.PI, TAU = PI * 2, cl = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, u) => a + (b - a) * u;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const dice = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };

  /* ======================= materials (ids 240..289; the fraction .0 .1 .2 .3 .4 picks a kind) ======================= */
  const M = {
    LIME: 240, WETR: 240.1, SLATE: 240.2, PEB: 240.3, BASA: 241, BMOSS: 241.1, OBSI: 241.2, BURL: 242, DECK: 242.1, BARK: 242.2, CORK: 242.3, DRIFT: 242.4,
    MOSS: 243, FLUFF: 243.1, LEAF: 244, LEAFD: 244.1, PALM: 244.2, DRY: 244.3, FERN: 244.4, STEM: 245, VINE: 245.1, BRIAR: 245.2, THORN: 245.3, KELP: 245.4,
    WHITE: 246, PINK: 246.1, SCAR: 246.2, YEL: 246.3, VIO: 246.4, SHELL: 247, CORAL: 247.1, BARN: 247.2, PEARL: 247.3, BONE: 247.4,
    CANVAS: 248, STRIPE: 248.1, BLANK: 248.2, PAPER: 248.3, SILK: 248.4, ROPE: 249, TWIG: 249.1, STRAW: 249.2,
    RUSS: 250, SAC: 250.1, CREAM: 250.2, GILL: 250.3, TEAL: 250.4, BRASS: 251, IRON: 251.1, GOLD: 251.2, LAMP: 252, MINT: 252.1, EMBER: 252.2, AQUA: 252.3, ROSE: 252.4,
    WATER: 253, FOAM: 253.1, POOL: 253.2, DEW: 253.3, SAND: 254, WSAND: 254.1, SOIL: 254.2, SEED: 255, FIG: 255.1, PODG: 255.2, AMBER: 255.3, FEATH: 256, FEATD: 256.1, SAIL: 256.2, ROOT: 257, ROOTT: 257.1, FROG: 258,
    XTAL: 260 /* + an element's number 0..7: ordinary; .1 flawless; .2 its dim bud */, QUARTZ: 268,
  };
  /* the program's part of ours: afProp fills the surface from the id, the point (model space), the builder's attributes (edge, along) */
  const GLSL = `
vec3 pkEl(float e, float k) {   // an element's crystal: its deep, its body, its light
  vec3 d, b, h;
  if (e < 0.5) { d = vec3(0.03, 0.22, 0.46); b = vec3(0.16, 0.58, 0.86); h = vec3(0.72, 0.97, 1.0); }
  else if (e < 1.5) { d = vec3(0.24, 0.48, 0.68); b = vec3(0.60, 0.86, 0.97); h = vec3(1.0); }
  else if (e < 2.5) { d = vec3(0.08, 0.24, 0.11); b = vec3(0.33, 0.60, 0.29); h = vec3(0.82, 1.0, 0.58); }
  else if (e < 3.5) { d = vec3(0.44, 0.09, 0.03); b = vec3(0.93, 0.38, 0.11); h = vec3(1.0, 0.86, 0.42); }
  else if (e < 4.5) { d = vec3(0.17, 0.35, 0.05); b = vec3(0.56, 0.82, 0.24); h = vec3(0.95, 1.0, 0.68); }
  else if (e < 5.5) { d = vec3(0.52, 0.30, 0.02); b = vec3(1.0, 0.76, 0.12); h = vec3(1.0, 0.97, 0.70); }
  else if (e < 6.5) { d = vec3(0.56, 0.14, 0.36); b = vec3(0.98, 0.50, 0.75); h = vec3(1.0, 0.91, 0.97); }
  else { d = vec3(0.12, 0.05, 0.33); b = vec3(0.42, 0.26, 0.80); h = vec3(0.86, 0.74, 1.0); }
  return k < 0.5 ? mix(d, b, k * 2.0) : mix(b, h, k * 2.0 - 1.0); }
void afProp(float id, vec3 p, vec3 a, vec3 v, inout vec3 n, out vec3 c, out float ro, out float mt, out vec3 em, out float tr) {
  float m = floor(id + 0.02), s = floor((id - m) * 10.0 + 0.5), e = a.y, t = a.z; c = vec3(0.5); ro = 0.8; mt = 0.0; em = vec3(0.0); tr = 0.0;
  float f1 = afF(p.xy * 5.0 + p.z * 3.1), f2 = afF(p.yz * 13.0 + p.x * 7.3), f3 = afN(p.xz * 41.0 + p.y * 29.0), up = n.z;
  if (m < 240.5) {   // pale limestone with shell flecks, the same wet, slate, a pebble
    if (s < 0.5) { c = mix(vec3(0.50, 0.45, 0.36), vec3(0.86, 0.81, 0.69), 0.2 + 0.8 * f1); c = mix(c, vec3(0.50, 0.43, 0.33), smoothstep(0.60, 0.78, f2) * 0.55); c = mix(c, vec3(1.0, 0.97, 0.90), step(0.93, f3) * 0.8); c = mix(c, vec3(0.45, 0.47, 0.36), smoothstep(0.16, 0.0, p.z) * 0.55); }
    else if (s < 1.5) { c = mix(vec3(0.25, 0.26, 0.24), vec3(0.50, 0.49, 0.42), f1); c = mix(c, vec3(0.20, 0.34, 0.20), smoothstep(0.55, 0.75, f2) * 0.6); ro = 0.28; }
    else if (s < 2.5) { float l = afN(vec2(p.z * 26.0 + f1 * 3.0, p.x * 2.0)); c = mix(vec3(0.24, 0.25, 0.29), vec3(0.50, 0.50, 0.53), 0.25 * f1 + 0.6 * l); c = mix(c, vec3(0.62, 0.46, 0.32), smoothstep(0.62, 0.8, f2) * 0.45); ro = 0.55; }
    else { float h = afN(floor(p.xy * 6.0) + 3.0); c = mix(vec3(0.58, 0.52, 0.44), vec3(0.90, 0.85, 0.74), h) * (0.86 + 0.24 * f2); ro = 0.6; }
    c = mix(c, c * 1.32 + 0.05, smoothstep(0.72, 1.0, e)); n = normalize(n + (vec3(f2, f3, f1) - 0.5) * 0.28); }
  else if (m < 241.5) {   // basalt; with moss on what looks up; obsidian
    c = mix(vec3(0.17, 0.20, 0.24), vec3(0.38, 0.42, 0.46), 0.65 * f1 + 0.35 * f3); c = mix(c, c * 1.55 + 0.06, smoothstep(0.7, 1.0, e)); ro = 0.6; n = normalize(n + (vec3(f2, f3, f1) - 0.5) * 0.3);
    if (s > 0.5 && s < 1.5) { float k = smoothstep(0.50, 0.70, up * 0.62 + f1 * 0.55); c = mix(c, mix(vec3(0.13, 0.27, 0.08), vec3(0.55, 0.72, 0.22), f2 * 0.8 + f3 * 0.3), k); ro = mix(ro, 0.95, k); tr = 0.25 * k; }
    if (s > 1.5) { c = vec3(0.07, 0.06, 0.10); ro = 0.12; } }
  else if (m < 242.5) {   // burl, sawn deck, bark, cork, driftwood: the grain runs along (t) or down z
    float g = afN(vec2(p.x * 24.0 + p.y * 24.0, p.z * 3.0 + f1 * 2.0)), q = afN(vec2(e * 14.0 + f1 * 2.5, t * 4.0));
    if (s < 0.5) c = mix(vec3(0.27, 0.17, 0.09), vec3(0.66, 0.46, 0.26), g * 0.7 + f1 * 0.3);
    else if (s < 1.5) { c = mix(vec3(0.38, 0.25, 0.14), vec3(0.74, 0.54, 0.32), g * 0.55 + f1 * 0.45); c *= 0.9 + 0.2 * afN(floor(p.xy * 5.0)); c = mix(c, c * 1.35, smoothstep(0.7, 1.0, e)); }
    else if (s < 2.5) { float r = abs(fract(f1 * 3.0 + g) - 0.5) * 2.0; c = mix(vec3(0.17, 0.11, 0.07), vec3(0.52, 0.38, 0.24), r * 0.7 + f3 * 0.3); c = mix(c, vec3(0.36, 0.52, 0.18), smoothstep(0.55, 0.8, up * 0.55 + f2 * 0.6) * 0.8); n = normalize(n + (vec3(g, f3, r) - 0.5) * 0.6); }
    else if (s < 3.5) { c = mix(vec3(0.44, 0.28, 0.15), vec3(0.82, 0.62, 0.38), f1); c = mix(c, vec3(0.30, 0.18, 0.09), smoothstep(0.6, 0.72, f2)); }
    else { c = mix(vec3(0.46, 0.41, 0.35), vec3(0.87, 0.82, 0.72), g * 0.7 + f3 * 0.3); c = mix(c, vec3(0.30, 0.25, 0.2), smoothstep(0.74, 0.86, g) * 0.8); } ro = 0.85; }
  else if (m < 243.5) { float k = f2 * 0.65 + f3 * 0.45; c = s < 0.5 ? mix(vec3(0.11, 0.24, 0.07), vec3(0.62, 0.78, 0.26), k) : mix(vec3(0.56, 0.62, 0.42), vec3(0.97, 0.99, 0.86), k); n = normalize(n + (vec3(f2, f3, f1) - 0.5) * 0.9); ro = 1.0; tr = 0.35; }
  else if (m < 244.5) {   // leaves: |s| across in e, along in t
    float mid = smoothstep(0.10, 0.02, e), vn2 = smoothstep(0.16, 0.0, abs(fract(t * 7.0 - e * 1.6) - 0.5) - 0.02) * (1.0 - e) ;
    vec3 a0, b0; if (s < 0.5) { a0 = vec3(0.10, 0.34, 0.12); b0 = vec3(0.42, 0.72, 0.24); } else if (s < 1.5) { a0 = vec3(0.05, 0.24, 0.16); b0 = vec3(0.18, 0.52, 0.30); } else if (s < 2.5) { a0 = vec3(0.24, 0.40, 0.10); b0 = vec3(0.72, 0.80, 0.30); } else if (s < 3.5) { a0 = vec3(0.42, 0.26, 0.10); b0 = vec3(0.82, 0.62, 0.30); } else { a0 = vec3(0.14, 0.40, 0.14); b0 = vec3(0.58, 0.84, 0.34); }
    c = mix(a0, b0, 0.18 + 0.55 * t + 0.35 * f1); c = mix(c, b0 * 1.28 + 0.06, max(mid, vn2 * 0.45)); ro = 0.42; tr = 0.6; }
  else if (m < 245.5) { float w = afN(vec2(t * 30.0, e * 5.0)); if (s < 0.5) c = mix(vec3(0.18, 0.38, 0.12), vec3(0.48, 0.68, 0.24), f1); else if (s < 1.5) c = mix(vec3(0.20, 0.24, 0.09), vec3(0.46, 0.48, 0.20), f1);
    else if (s < 2.5) { float b = smoothstep(0.42, 0.5, abs(fract(t * 9.0) - 0.5) * 2.0); c = mix(vec3(0.13, 0.36, 0.13), vec3(0.97, 0.91, 0.62), b); } else if (s < 3.5) c = mix(vec3(0.94, 0.88, 0.66), vec3(0.78, 0.26, 0.28), t); else c = mix(vec3(0.20, 0.21, 0.06), vec3(0.58, 0.52, 0.16), f1); ro = s > 3.5 ? 0.25 : 0.6; tr = 0.2; c *= 0.9 + 0.2 * w; }
  else if (m < 246.5) { vec3 a0, b0; if (s < 0.5) { a0 = vec3(0.90, 0.80, 0.74); b0 = vec3(1.0, 0.99, 0.95); } else if (s < 1.5) { a0 = vec3(0.86, 0.32, 0.56); b0 = vec3(1.0, 0.80, 0.90); } else if (s < 2.5) { a0 = vec3(0.60, 0.05, 0.12); b0 = vec3(0.95, 0.26, 0.24); } else if (s < 3.5) { a0 = vec3(0.90, 0.50, 0.08); b0 = vec3(1.0, 0.89, 0.42); } else { a0 = vec3(0.36, 0.22, 0.66); b0 = vec3(0.78, 0.66, 0.98); }
    c = mix(a0, b0, smoothstep(0.0, 0.8, t) * 0.8 + 0.25 * f1); c *= 0.92 + 0.12 * afN(vec2(e * 14.0, t * 2.0)); ro = 0.55; tr = 0.7; }
  else if (m < 247.5) { if (s < 0.5) { float b = sin(t * 34.0 + e * 2.0); c = mix(vec3(0.97, 0.90, 0.80), vec3(0.89, 0.60, 0.46), smoothstep(0.1, 0.9, b) * 0.75); ro = 0.25; } else if (s < 1.5) { c = mix(vec3(0.78, 0.22, 0.18), vec3(1.0, 0.62, 0.48), f1 * 0.7 + f3 * 0.4); ro = 0.7; } else if (s < 2.5) { c = mix(vec3(0.62, 0.58, 0.50), vec3(0.96, 0.94, 0.88), abs(sin(t * 9.0 + atan(p.y, p.x) * 9.0)) * 0.6 + 0.4 * f1); }
    else if (s < 3.5) { float k = dot(n, v); c = mix(vec3(0.84, 0.78, 0.96), vec3(0.98, 0.95, 0.90), k); c = mix(c, vec3(0.72, 0.95, 0.92), smoothstep(0.35, 0.6, k) * smoothstep(0.85, 0.6, k) * 0.6); ro = 0.14; } else { c = mix(vec3(0.70, 0.60, 0.44), vec3(0.97, 0.93, 0.80), f1 * 0.6 + e * 0.4); ro = 0.5; } }
  else if (m < 248.5) { float w = 0.93 + 0.07 * sin(p.x * 150.0) * sin(p.z * 150.0 + p.y * 150.0); if (s < 0.5) c = mix(vec3(0.80, 0.68, 0.46), vec3(0.98, 0.92, 0.76), 0.4 + 0.6 * f1); else if (s < 1.5) c = mix(vec3(0.96, 0.89, 0.72), vec3(0.88, 0.60, 0.18), smoothstep(0.42, 0.5, abs(fract(t * 3.0) - 0.5) * 2.0)); else if (s < 2.5) { float z = abs(fract(t * 6.0 + abs(fract(e * 4.0) - 0.5) * 0.6) - 0.5) * 2.0; c = mix(vec3(0.16, 0.42, 0.48), vec3(0.93, 0.78, 0.44), smoothstep(0.55, 0.65, z)); c = mix(c, vec3(0.74, 0.28, 0.22), smoothstep(0.86, 0.92, z)); }
    else if (s < 3.5) { c = mix(vec3(0.94, 0.86, 0.66), vec3(0.99, 0.95, 0.82), f1); c = mix(c, vec3(0.36, 0.58, 0.50), smoothstep(0.52, 0.6, afF(p.xy * 7.0 + 4.0)) * 0.7); c = mix(c, vec3(0.62, 0.24, 0.16), smoothstep(0.03, 0.01, abs(afN(p.xy * 4.0 + 9.0) - 0.5))); } else { c = mix(vec3(0.78, 0.84, 0.90), vec3(1.0), f3); ro = 0.3; tr = 0.5; } c *= w; tr = max(tr, s < 2.5 ? 0.35 : 0.0); }
  else if (m < 249.5) { float w = sin(t * 90.0 + e * 9.0); c = s < 0.5 ? mix(vec3(0.46, 0.33, 0.18), vec3(0.88, 0.72, 0.46), 0.5 + 0.4 * w) : s < 1.5 ? mix(vec3(0.26, 0.17, 0.10), vec3(0.62, 0.46, 0.28), f1 * 0.6 + f3 * 0.4) : mix(vec3(0.62, 0.45, 0.18), vec3(0.97, 0.84, 0.50), f3); ro = 0.9; }
  else if (m < 250.5) {   // mushrooms: t down the cap
    float sp = smoothstep(0.30, 0.22, length(fract(vec2(atan(p.y, p.x) * 1.91, t * 4.0) + vec2(0.0, 0.0)) - 0.5) + 0.12 * f1); if (s < 0.5) { c = mix(vec3(0.62, 0.20, 0.10), vec3(0.93, 0.47, 0.22), 0.5 * f1 + 0.5 * t); c = mix(c, vec3(1.0, 0.95, 0.84), sp); ro = 0.35; }
    else if (s < 1.5) { c = mix(vec3(0.34, 0.16, 0.52), vec3(0.78, 0.52, 0.93), 0.6 * f1 + 0.4 * (1.0 - t)); c = mix(c, vec3(0.97, 0.86, 1.0), sp); ro = 0.28; tr = 0.6; } else if (s < 2.5) { c = mix(vec3(0.76, 0.66, 0.50), vec3(0.99, 0.95, 0.84), f1 * 0.6 + 0.4 * afN(vec2(e * 20.0, t * 2.0))); tr = 0.4; } else if (s < 3.5) { c = vec3(0.98, 0.86, 0.60); em = vec3(1.0, 0.70, 0.30) * 0.35; tr = 0.6; } else { c = mix(vec3(0.10, 0.46, 0.46), vec3(0.50, 0.95, 0.84), 0.5 * f1 + 0.5 * (1.0 - t)); c = mix(c, vec3(0.86, 1.0, 0.94), sp); em = vec3(0.14, 0.62, 0.52) * (0.25 + 0.5 * sp); ro = 0.3; tr = 0.6; } }
  else if (m < 251.5) { c = s < 0.5 ? mix(vec3(0.62, 0.38, 0.14), vec3(0.96, 0.72, 0.34), f1 * 0.5 + 0.5 * e) : s < 1.5 ? mix(vec3(0.16, 0.16, 0.19), vec3(0.36, 0.36, 0.40), f1) : vec3(1.0, 0.80, 0.34); mt = 1.0; ro = s < 1.5 ? 0.4 : 0.22; }
  else if (m < 252.5) { vec3 g = s < 0.5 ? vec3(1.0, 0.76, 0.30) : s < 1.5 ? vec3(0.50, 1.0, 0.82) : s < 2.5 ? vec3(1.0, 0.42, 0.12) : s < 3.5 ? vec3(0.55, 0.92, 1.0) : vec3(1.0, 0.55, 0.82); float k = clamp(dot(n, v), 0.0, 1.0); c = g * 0.35; em = mix(g * 0.85, vec3(1.0, 0.98, 0.90), k * k * 0.85); }
  else if (m < 253.5) { float w = afF(p.xy * 4.0 + 1.7), ca = smoothstep(0.08, 0.0, abs(w - 0.5)); if (s < 0.5) { c = mix(vec3(0.08, 0.42, 0.52), vec3(0.30, 0.80, 0.82), f1); c += ca * 0.25; ro = 0.08; } else if (s < 1.5) { c = mix(vec3(0.80, 0.93, 0.95), vec3(1.0), f2); tr = 0.5; } else if (s < 2.5) { float r = clamp(1.0 - e, 0.0, 1.0); c = mix(vec3(0.20, 0.42, 0.42), vec3(0.03, 0.20, 0.28), smoothstep(0.0, 0.6, r)); c += ca * vec3(0.10, 0.28, 0.28) * smoothstep(0.0, 0.3, r); ro = 0.06; } else { c = vec3(0.62, 0.88, 0.96); ro = 0.04; em = vec3(0.10, 0.18, 0.2); } }
  else if (m < 254.5) { c = s < 0.5 ? mix(vec3(0.72, 0.60, 0.40), vec3(0.97, 0.90, 0.70), f1 * 0.6 + f3 * 0.4) : s < 1.5 ? mix(vec3(0.40, 0.33, 0.24), vec3(0.66, 0.56, 0.42), f1) : mix(vec3(0.15, 0.10, 0.06), vec3(0.42, 0.30, 0.18), f1 * 0.6 + f3 * 0.4); ro = s > 0.5 && s < 1.5 ? 0.35 : 0.95; n = normalize(n + (vec3(f2, f3, f1) - 0.5) * 0.4); }
  else if (m < 255.5) { float rb = afN(vec2(atan(p.y, p.x) * 6.0, 1.0)); if (s < 0.5) { c = mix(vec3(0.34, 0.16, 0.06), vec3(0.80, 0.48, 0.20), f1 * 0.4 + rb * 0.6); ro = 0.2; } else if (s < 1.5) { c = mix(vec3(0.24, 0.07, 0.24), vec3(0.62, 0.22, 0.42), rb * 0.6 + t * 0.4); c = mix(c, vec3(0.80, 0.66, 0.34), smoothstep(0.80, 0.90, f2)); ro = 0.35; } else if (s < 2.5) { c = mix(vec3(0.22, 0.42, 0.10), vec3(0.72, 0.80, 0.28), rb * 0.5 + 0.5 * f1); ro = 0.4; tr = 0.3; } else { float k = clamp(dot(n, v), 0.0, 1.0); c = mix(vec3(0.62, 0.24, 0.03), vec3(1.0, 0.68, 0.20), k); em = vec3(1.0, 0.55, 0.12) * (0.18 + 0.35 * (1.0 - k)); ro = 0.08; } }
  else if (m < 256.5) { float b = afN(vec2(t * 46.0 - e * 9.0, 2.0)), sh = smoothstep(0.08, 0.03, e); if (s < 0.5) c = mix(vec3(0.80, 0.78, 0.74), vec3(1.0, 0.99, 0.95), b); else if (s < 1.5) c = mix(vec3(0.14, 0.20, 0.38), vec3(0.36, 0.50, 0.74), b); else { c = mix(vec3(0.97, 0.92, 0.78), vec3(0.90, 0.56, 0.20), smoothstep(0.62, 0.72, t)); c = mix(c, vec3(0.24, 0.52, 0.50), smoothstep(0.10, 0.04, abs(t - 0.45))); c *= 0.92 + 0.1 * b; } c = mix(c, vec3(0.74, 0.60, 0.38), sh); tr = 0.5; ro = 0.6; }
  else if (m < 257.5) { float g = afN(vec2(e * 9.0 + f1 * 2.0, t * 20.0)); c = mix(vec3(0.20, 0.12, 0.07), vec3(0.58, 0.40, 0.23), g); c = mix(c, vec3(0.42, 0.56, 0.20), smoothstep(0.6, 0.8, up * 0.5 + f2 * 0.6) * 0.6); if (s > 0.5) { c = mix(c, vec3(0.72, 0.92, 0.42), 0.8); em = vec3(0.45, 0.80, 0.22) * 0.55; } }
  else if (m < 258.5) { c = mix(vec3(0.20, 0.50, 0.22), vec3(0.72, 0.88, 0.32), up * 0.5 + 0.4 * f1); c = mix(c, vec3(0.16, 0.34, 0.14), smoothstep(0.62, 0.7, f2) * 0.7); ro = 0.2; tr = 0.4; }
  else {   // a crystal: its own light from the root, the facet's face, veils and a fissure within, frosted bright edges
    float el = floor(id - 260.0 + 0.02), hi = step(0.5, s) * step(s, 1.5), dim = step(1.5, s); vec3 r = refract(-v, n, 0.70);
    float in1 = afF(p.xz * 5.0 + r.xz * 2.2 + el), in2 = afN(vec2((p.x + r.x * 0.5) * 16.0 + p.z * 5.0, (p.z + r.z * 0.4) * 5.0) + el * 3.0), fs = smoothstep(0.035, 0.0, abs(afN(p.xz * 6.0 + r.xy * 3.0 + 7.0) - 0.5));
    float k = -0.10 + 0.52 * in1 + 0.30 * in2 + 0.26 * clamp(n.z * 0.7 + n.y * 0.3 - n.x * 0.35, -0.6, 1.0) + 0.08 * hi;
    if (el > 7.5) { c = mix(vec3(0.40, 0.52, 0.64), vec3(0.96), k + 0.2); em = vec3(0.06, 0.09, 0.12); } else { c = pkEl(el, clamp(k, 0.0, 1.0)) * 0.86; em = pkEl(el, 0.55) * (0.05 + 0.42 * pow(clamp(t, 0.0, 1.0), 1.8)) * (1.0 + 0.4 * hi); }
    vec3 lt = el > 7.5 ? vec3(1.0) : pkEl(el, 0.95); c = mix(c, lt, smoothstep(0.86, 1.0, e) * 0.6 + fs * 0.4); em += lt * smoothstep(0.90, 1.0, e) * 0.12; ro = 0.05; tr = 0.25; if (dim > 0.5) { c *= 0.62; em *= 0.4; } }
}`;

  /* ======================= modelling helpers ======================= */
  const n = (B, k, lo) => Math.max(lo || 3, Math.round(k * (B.q || 1)));
  const up = (B, prof, m, o) => { B.push([0, 0, 1], [1, 0, 0], [0, 1, 0], [0, 0, 0]); B.lathe(prof, m, o); B.pop(); };
  /* a frame at o whose z looks along f (x stays as level as it can) */
  const face = (B, o, f, s) => { f = nrm(f); let x = sub([1, 0, 0], mul(f, f[0])); if (Math.hypot(...x) < 0.1) x = [0, 1, 0]; x = nrm(x); const y = cross(f, x); s = s || 1; return B.push(mul(x, s), mul(y, s), mul(f, s), o); };
  const roundW = k => u => Math.pow(Math.max(0, Math.sin(PI * (0.04 + 0.92 * u))), k), leafW = u => Math.pow(Math.max(0, Math.sin(PI * Math.pow(u, 0.82))), 0.78);
  /* a thin sheet from p along the ground angle a, tilted up by ti: length L, half width w * hw(u), lifted by zf(u, s) */
  function sheet(B, p, a, ti, L, w, hw, zf, m, nu, nv) { const ca = Math.cos(a), sa = Math.sin(a), ct = Math.cos(ti), st = Math.sin(ti), ux = [ca * ct, sa * ct, st], uy = [-sa, ca, 0];
    B.push(ux, uy, cross(ux, uy), p); B.surf((u, v) => { const s = v * 2 - 1; return [L * u, s * w * hw(u), zf ? zf(u, s) : 0]; }, nu || 8, nv || 2, () => m, { e: (u, v) => Math.abs(v * 2 - 1), a: u => u }); B.pop(); }
  /* a leaf that arches: out along a, rising H, bending down past its middle */
  function arch(B, p, a, L, H, w, m, hw, k) { const ca = Math.cos(a), sa = Math.sin(a); hw = hw || leafW; B.surf((u, v) => { const s = v * 2 - 1, r = L * u * (1 - 0.12 * u), z = H * (2.6 * u - 3.1 * u * u), q = w * hw(u); return [p[0] + ca * r - sa * s * q, p[1] + sa * r + ca * s * q, p[2] + z + 0.3 * q * s * s]; }, k || 10, 4, () => m, { e: (u, v) => Math.abs(v * 2 - 1), a: u => u }); }
  const bez = (a, b, c, d, k) => { const P = []; for (let i = 0; i <= k; i++) { const u = i / k, v = 1 - u; P.push([0, 1, 2].map(j => v * v * v * a[j] + 3 * v * v * u * b[j] + 3 * v * u * u * c[j] + u * u * u * d[j])); } return P; };
  /* a smooth tube along a polyline: radius r(u), the along in the third attribute */
  function rod(B, P, r, m, seg, e) { const k = P.length - 1, rr = typeof r === 'function' ? r : u => lerp(r, r * 0.6, u); let ref = null; const F = P.map((p, i) => { const d = nrm(sub(P[Math.min(k, i + 1)], P[Math.max(0, i - 1)])); let x = ref ? sub(ref, mul(d, dot(ref, d))) : cross(d, Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]); x = nrm(x); ref = x; return [x, cross(d, x)]; });
    B.surf((u, v) => { const f = u * k, i = Math.min(k - 1, Math.floor(f)), t = f - i, a = P[i], b = P[i + 1], g = F[Math.round(f)], q = v * TAU, R = Math.max(0.002, rr(u)); return [0, 1, 2].map(j => a[j] + (b[j] - a[j]) * t + (g[0][j] * Math.cos(q) + g[1][j] * Math.sin(q)) * R); }, k, seg || 7, () => m, { flip: true, e: e || ((u, v) => Math.abs(Math.cos(v * PI))), a: u => u });
    for (const i of [0, k]) if (rr(i / k) > 0.012) B.sph(P[i], rr(i / k) * 0.98, m, Math.max(5, seg || 7)); }
  /* a solid of flat facets cut by planes [normal, distance]: stones, chiselled blocks. Edge wear on every rim */
  function cut(B, planes, m, o) { o = o || [0, 0, 0]; const BIG = 6; planes.forEach(([nn, d], i) => { const a = nrm(cross(nn, Math.abs(nn[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), b = cross(nn, a), c0 = mul(nn, d); let P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(q => add(c0, add(mul(a, q[0] * BIG), mul(b, q[1] * BIG))));
      for (let j = 0; j < planes.length && P.length; j++) { if (j === i) continue; const [q, e] = planes[j], out = []; for (let k = 0; k < P.length; k++) { const A = P[k], Z = P[(k + 1) % P.length], da = dot(A, q) - e, dz = dot(Z, q) - e; if (da <= 0) out.push(A); if ((da < 0 && dz > 0) || (da > 0 && dz < 0)) out.push(add(A, mul(sub(Z, A), da / (da - dz)))); } P = out; }
      if (P.length > 2) B.facet(P.map(p => add(p, o)), m); }); }
  function stone(B, p, r, m, seed, k) { const R = dice(seed * 7919 + 13), P = []; k = k || 13; for (let i = 0; i < k; i++) { const z = 1 - 2 * (i + 0.5) / k, a = i * 2.39996 + R() * 0.7, q = Math.sqrt(1 - z * z), d = nrm([q * Math.cos(a) + (R() - 0.5) * 0.4, q * Math.sin(a) + (R() - 0.5) * 0.4, z + (R() - 0.5) * 0.3]); P.push([d, 0.80 + R() * 0.2]); }
    const v = typeof r === 'number' ? [r, r, r] : r; B.push([v[0], 0, 0], [0, v[1], 0], [0, 0, v[2]], p); cut(B, P, m); B.pop(); }
  /* a prism of basalt or a hexagonal crystal column: from p up h, radius r, its top sloped */
  function column(B, p, r, h, m, sides, slope, turn, lean) { const P = [], L = lean || [0, 0]; for (let i = 0; i < sides; i++) { const a = (turn || 0) + i * TAU / sides; P.push([nrm([Math.cos(a), Math.sin(a), -(Math.cos(a) * L[0] + Math.sin(a) * L[1])]), r]); } const s = slope || [0, 0]; P.push([nrm([s[0], s[1], 1]), h * nrm([s[0], s[1], 1])[2]], [[0, 0, -1], 0.05]); cut(B, P, m, p); }
  /* tufts, pebbles and moss round a foot: what ties a thing to its ground */
  function litter(B, r0, r1, k, mats, seed, sz) { const R = dice(seed + 77); for (let i = 0; i < k; i++) { const a = R() * TAU, r = lerp(r0, r1, R()), s = (sz || 0.06) * (0.6 + R()); stone(B, [Math.cos(a) * r, Math.sin(a) * r * 0.85, s * 0.35], [s, s * 0.9, s * 0.65], mats[i % mats.length], i + seed, 9); } }
  function tuft(B, p, k, L, m, seed) { const R = dice(seed + 5); for (let i = 0; i < k; i++) { const a = R() * TAU; arch(B, p, a, L * (0.5 + R() * 0.5), L * (0.5 + R() * 0.5), L * 0.07, m, roundW(0.6), 6); } }
  const mound = (B, p, r, m, k) => B.ell(p, r, m, { seg: n(B, k || 16, 8), rings: n(B, 5, 3), th1: PI / 2 });
  function bloom(B, p, r, m, f, k, ctr) { face(B, p, f || [0, 0.5, 0.86]); for (let i = 0; i < k; i++) sheet(B, [0, 0, 0], i * TAU / k + 0.3, 0.45, r, r * 1.5 / k, roundW(0.6), (u, s) => 0.1 * r * s * s - 0.25 * r * u * u, m, 6, 2); B.sph([0, 0, r * 0.16], r * 0.2, ctr || M.LAMP, 7); B.pop(); }

  /* a gem's own outline as a cut stone standing in the frame's x-y plane (z its thickness): crown facets, a table each side */
  function inset(P, d) { const k = P.length; let ar = 0; for (let i = 0; i < k; i++) { const a = P[i], b = P[(i + 1) % k]; ar += a[0] * b[1] - b[0] * a[1]; } const sg = ar > 0 ? 1 : -1, nn = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [-y / l * sg, x / l * sg]; };
    return P.map((p, i) => { const a = nn(P[(i + k - 1) % k], p), b = nn(p, P[(i + 1) % k]), x = a[0] + b[0], y = a[1] + b[1], q = Math.min(1.9, 2 / Math.max(0.3, x * x + y * y)); return [p[0] + x * d * q, p[1] + y * d * q]; }); }
/* (ch: the outline is no star about its middle, a bolt or a crescent: its corners from the top down its one side, and down its other) */
  function gemCut(B, out, s, th, bev, m, ch) { const F = p => [p[0] * s, -p[1] * s], P0 = out.map(F); let ar = 0; for (let i = 0; i < P0.length; i++) { const a = P0[i], b = P0[(i + 1) % P0.length]; ar += a[0] * b[1] - b[0] * a[1]; } const flip = ar < 0, P = flip ? P0.slice().reverse() : P0, Q = inset(P, bev * s), k = P.length, y0 = Math.min(...P.map(p => p[1])), H = Math.max(...P.map(p => p[1])) - y0 || 1, tt = y => 1 - (y - y0) / H;
    const V = (p, z) => [p[0], p[1], z]; for (let i = 0; i < k; i++) { const j = (i + 1) % k; B.aux(tt((P[i][1] + P[j][1]) / 2)); B.facet([V(P[i], 0), V(P[j], 0), V(Q[j], th), V(Q[i], th)], m); B.facet([V(P[j], 0), V(P[i], 0), V(Q[i], -th), V(Q[j], -th)], m); }
    if (!ch) { B.aux(0.45); B.facet(Q.map(p => V(p, th)), m); B.facet(Q.map(p => V(p, -th)).reverse(), m); }
    else { const q = i => Q[flip ? k - 1 - i : i], on = (c, u) => { const f = u * (c.length - 1), i = Math.min(c.length - 2, Math.floor(f)), a = q(c[i]), b = q(c[i + 1]); return [lerp(a[0], b[0], f - i), lerp(a[1], b[1], f - i)]; }; for (const z of [th, -th]) B.surf((u, v) => { const a = on(ch[0], u), b = on(ch[1], u); return [lerp(a[0], b[0], v), lerp(a[1], b[1], v), z]; }, 12, 1, () => m, { flip: z < 0, e: () => 0.75, a: u => u }); }
    B.aux(); }

  return { PI, TAU, cl, lerp, add, sub, mul, dot, cross, nrm, dice, M, GLSL, n, up, face, roundW, leafW, sheet, arch, bez, rod, cut, stone, column, litter, tuft, mound, bloom, gemCut, inset };
})();
