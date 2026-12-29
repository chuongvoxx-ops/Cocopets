/* ---------- pets drawn on the GPU in 2.5D ----------
   A pet is cut once into layers from its own drawing (petSVG's rig: what lies behind the body split where the tail
   lies, the wings, the tail, the arms and shoulder plates, the feet, the body that keeps its outline and light, and
   what faces front: the coat's pattern, belly, marks and face, one picture for each expression), each layer drawn into
   a texture only as big as what it holds. Every frame the layers are laid down far to near on a grid each, in a WebGL
   canvas of its own (one for the whole game), bent and turned in its vertex shader: the pet turns a little about its
   upright axis (yaw), the face sliding round the body, the arms and plates growing out from behind its outline, the
   back parts keeping the drawing's own order, the wings beating and the tail swinging from their roots. The frame is
   then copied into the caller's 2D canvas (PetGL.draw), so a room, the Tower or anywhere else lays it down as it laid
   down the pet's picture before. Without WebGL (or until a pet's layers are ready, or for a Legendary, whose wings and
   lights have their own beat) callers draw the pet as they always did. */
const PetGL = (() => {
  let cv = null, gl = null, U = {}, aP = -1, failed = false, G1 = null, G2 = null, gen = 0;
  const VS = `attribute vec2 aP;
uniform vec4 uBox, uBase, uView, uBend, uP, uP2; uniform vec3 uA0, uA1; uniform float uWrap, uYaw, uWhole;
uniform vec4 uStr; uniform vec3 uStr2;
varying vec2 vUV, vBase; varying float vFace;
varying vec2 vLoc;
void main() {
  vec2 p = uBox.xy + aP * uBox.zw; vUV = aP; vFace = 1.0; vLoc = p;
  if (uStr2.z > 0.0) { float sa = dot(p - uStr.xy, uStr.zw); p += uStr.zw * uStr2.z * clamp((sa - uStr2.x) / max(uStr2.y - uStr2.x, 0.001), 0.0, 1.0); }   // v492 PH: an arm lengthened past its cut (PET_HANG, 02h2: hanging from a zip line's grip)
  if (uBend.w > 0.0) { vec2 d = p - uBend.xy; float k = clamp(length(d) / uBend.w, 0.0, 1.0); float a = uBend.z * (0.3 + 0.7 * k * k); float c = cos(a), s = sin(a); p = uBend.xy + vec2(c * d.x - s * d.y, s * d.x + c * d.y); }
  if (uWrap > 0.0) { float x = clamp(p.x / uWrap, -0.999, 0.999), a = asin(x) + uYaw; vFace = cos(a); p.x = uWrap * sin(a); }
  p = vec2(uA0.x * p.x + uA0.y * p.y + uA0.z, uA1.x * p.x + uA1.y * p.y + uA1.z);
  vBase = (p - uBase.xy) / uBase.zw;
  if (uWhole > 0.5) { float h = clamp(-p.y / 100.0, 0.0, 1.4); p.x += uP2.x * sin(p.y * 0.055 + uP2.y) * h * h; p = vec2(p.x * uP.x, p.y * uP.y); float cr = cos(uP.z), sr = sin(uP.z); p = vec2(cr * p.x - sr * p.y, sr * p.x + cr * p.y); p.y -= uP.w; }
  gl_Position = vec4((p.x - uView.x) * uView.z, -(p.y - uView.y) * uView.w, 0.0, 1.0); }`;
  /* v477e PP: where an arm grows out of the body (the joint pass, after the body is laid): the body's outline over the arm,
     near its shoulder, painted over with the body's own colour from just inside it, so the body's outline runs on into
     the arm's and the two are one shape. jArm: the arm here (a little in from its edge, so the outlines still meet);
     jNear: how near its shoulder (layer-local, uJp, out to uJr); jInk: the body's outline here; jBody: the body's own
     colour round here (not its outline, not outside it) */
  const JGL = `uniform float uJoint, uJr; uniform vec2 uJp, uTe; uniform vec3 uJc;
varying vec2 vLoc;
float jArm() { return smoothstep(0.75, 0.98, min(min(texture2D(uT, vUV + vec2(uTe.x, 0.0)).a, texture2D(uT, vUV - vec2(uTe.x, 0.0)).a), min(texture2D(uT, vUV + vec2(0.0, uTe.y)).a, texture2D(uT, vUV - vec2(0.0, uTe.y)).a))); }
float jNear() { return uJr > 0.0 ? 1.0 - smoothstep(uJr * 0.82, uJr, distance(vLoc, uJp)) : 0.0; }
// (how much of the body's outline is in this pixel (the part of the way from the body's colour to the ink), and the colour
// under it: the pixel with its ink taken out, or where it is all ink, the body's colour from round about)
vec4 jInk(vec4 b, vec3 body) { vec3 ink = vec3(0.169, 0.141, 0.2), bc = b.rgb / max(b.a, 1e-3), v = ink - body; float t = clamp(dot(bc - body, v) / max(dot(v, v), 1e-4), 0.0, 1.0);
  vec3 un = clamp((bc - t * ink) / max(1.0 - t, 0.05), 0.0, 1.0); return vec4(mix(un, body, smoothstep(0.3, 0.6, t)), smoothstep(0.0, 0.03, b.a) * smoothstep(0.1, 0.18, t) * (1.0 - smoothstep(0.8, 0.92, distance(bc, ink) / max(distance(uJc, ink), 0.05)))); }   /* v477g PP: (even the faintest edge of the outline: no ghost of it left) */
// (the outline, looked for a texel round about too: what a pixel takes from its neighbours between texels)
vec4 jInk2(vec3 body) { vec4 c0 = jInk(texture2D(uB, vBase), body); vec2 e = uErode * 0.3; float w = c0.a;
  w = max(w, jInk(texture2D(uB, vBase + vec2(e.x, 0.0)), body).a); w = max(w, jInk(texture2D(uB, vBase - vec2(e.x, 0.0)), body).a);
  w = max(w, jInk(texture2D(uB, vBase + vec2(0.0, e.y)), body).a); w = max(w, jInk(texture2D(uB, vBase - vec2(0.0, e.y)), body).a);
  // (only along the body's edge: its outline's band, not the coat's own markings further in)
  vec2 q = uErode * 2.6; /* v477g PP: (far enough in for a fur outline that curls inward: no ghost of it left) */ float mn = 1.0;
  for (int i = 0; i < 8; i++) { float a = float(i) * 0.7854; mn = min(mn, texture2D(uB, vBase + vec2(cos(a), sin(a)) * q).a); }
  float band = 1.0 - smoothstep(0.5, 1.0, mn);
  return vec4(mix(body, c0.rgb, c0.a), w * band); }
vec4 jBody() { vec2 e = uErode; float gx = texture2D(uB, vBase + vec2(e.x * 5.0, 0.0)).a - texture2D(uB, vBase - vec2(e.x * 5.0, 0.0)).a + 0.5 * (texture2D(uB, vBase + vec2(e.x * 2.5, 0.0)).a - texture2D(uB, vBase - vec2(e.x * 2.5, 0.0)).a),
  gy = texture2D(uB, vBase + vec2(0.0, e.y * 5.0)).a - texture2D(uB, vBase - vec2(0.0, e.y * 5.0)).a + 0.5 * (texture2D(uB, vBase + vec2(0.0, e.y * 2.5)).a - texture2D(uB, vBase - vec2(0.0, e.y * 2.5)).a);
  // (looked for straight in from the body's edge, a few steps: smooth as the point moves along it)
  vec2 d = vec2(gx, gy); if (dot(d, d) < 1e-4) d = vec2(1.0, 0.0); d = normalize(d); vec3 acc = vec3(0.0); float w = 0.0;
  for (int i = 0; i < 6; i++) { vec4 s = texture2D(uB, vBase + d * e * (1.1 + float(i) * 0.5)); vec3 sc = s.rgb / max(s.a, 1e-3);
    // v477g PP: (only the coat's own colour, not the soft inner edge of the outline: a sample there darkened the paint in
    // fine lines; as far from the ink as the coat's colour is, near enough)
    float k = smoothstep(0.98, 1.0, s.a) * smoothstep(0.8, 0.95, distance(sc, vec3(0.169, 0.141, 0.2)) / max(distance(uJc, vec3(0.169, 0.141, 0.2)), 0.05)) * (1.0 - w * 0.6); acc += sc * k; w += k; }
  // (none found: further in, or the coat's own colour; v477g PP: not the arm's pixel here, whose seams showed as faint lines)
  vec4 f = texture2D(uB, vBase + d * e * 6.0); vec3 fc = f.rgb / max(f.a, 1e-3);
  float fo = smoothstep(0.98, 1.0, f.a) * smoothstep(0.8, 0.95, distance(fc, vec3(0.169, 0.141, 0.2)) / max(distance(uJc, vec3(0.169, 0.141, 0.2)), 0.05)); vec3 fb = mix(uJc, fc, fo);
  return vec4(mix(fb, acc / max(w, 1e-3), smoothstep(0.1, 0.4, w)), w); }`;
  const FS = `precision mediump float;
uniform sampler2D uT, uB; uniform float uWrapF, uAlpha, uDark, uMask, uGlow; uniform vec2 uErode;
varying vec2 vUV, vBase; varying float vFace;
${JGL}
void main() {
  if (uJoint > 0.5) { vec4 bd = jBody(); vec4 ji = jInk2(bd.rgb); float k = jNear() * jArm() * ji.a; gl_FragColor = vec4(ji.rgb, 1.0) * k * uAlpha; return; }
  vec4 c = texture2D(uT, vUV);
  if (uWrapF > 0.5) c *= smoothstep(0.0, 0.3, vFace);
  if (uMask > 0.5) { vec2 e = uErode; c *= min(min(texture2D(uB, vBase + vec2(e.x, 0.0)).a, texture2D(uB, vBase - vec2(e.x, 0.0)).a), min(texture2D(uB, vBase + vec2(0.0, e.y)).a, texture2D(uB, vBase - vec2(0.0, e.y)).a)); }
  c.rgb = mix(c.rgb, vec3(0.17, 0.14, 0.2) * c.a, uDark); c.rgb += c.rgb * uGlow;
  gl_FragColor = c * uAlpha; }`;
  /* a Legendary's aurora: ribbons of its element's light rising and drifting round it, each a strip along a wavy path
     (built in the vertex shader from a few numbers), soft across, fading at its ends, shimmering with fine streaks
     that run along it and a glow that climbs it; three shades of the colour mixed along it; each ribbon fades in,
     drifts and fades out, then comes back somewhere else. Laid on with light added */
  const VSA = `attribute vec2 aP;
uniform vec4 uView, uR0, uR1, uR2; varying vec2 vUV;
void main() { float u = aP.x, v = aP.y * 2.0 - 1.0;
  float y = uR0.y - u * uR0.z, x = uR0.x + uR1.x * sin(u * uR1.y + uR1.z) + uR1.w * sin(u * uR2.x + uR2.y) + uR2.z * u * u;
  float dx = uR1.x * uR1.y * cos(u * uR1.y + uR1.z) + uR1.w * uR2.x * cos(u * uR2.x + uR2.y) + 2.0 * uR2.z * u;
  vec2 tg = normalize(vec2(dx, -uR0.z)), nr = vec2(-tg.y, tg.x); float w = uR0.w * (0.45 + 0.55 * sin(u * 3.14159));
  vec2 p = vec2(x, y) + nr * v * w; vUV = vec2(u, v);
  gl_Position = vec4((p.x - uView.x) * uView.z, -(p.y - uView.y) * uView.w, 0.0, 1.0); }`;
  const FSA = `precision mediump float;
uniform vec3 uC0, uC1, uC2; uniform vec3 uAT; uniform float uThr; varying vec2 vUV;
float hh1(float n) { return fract(sin(mod(n, 97.0) * 12.989) * 437.585); } float vn1(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(hh1(i), hh1(i + 1.0), f); }
void main() { float u = vUV.x, v = vUV.y, T = uAT.x, S = uAT.y;
  // (a curtain: broad, with a brighter line down it; a thread: narrow, its light blurred soft across with no sharp edge)
  float across = exp(-v * v * mix(1.8, 1.3, uThr)), thread = exp(-v * v * mix(14.0, 4.5, uThr)) * mix(0.45, 0.35, uThr);
  float ends = smoothstep(0.0, 0.14, u) * (1.0 - smoothstep(0.5, 0.97, u));
  // v658: (a curtain hangs in folds: fine shafts of light standing side by side along it, wandering slowly, each its own length)
  float fx = v * 5.0 + sin(u * 5.0 + T * 1.1 + S) * 1.3, r1 = vn1(fx * 1.9 + S * 7.0 + T * 0.35), r2 = vn1(fx * 5.3 - S * 3.0 - T * 0.5), r3 = vn1(fx * 13.0 + S);
  float rays = (0.10 + 0.95 * r1 * r1 + 0.75 * r2 * r2 * r2 + 0.45 * r3 * r3 * r3) * smoothstep(1.02, 0.55, u + 0.45 * (1.0 - r2)); rays = mix(rays, 0.75, uThr);
  float climb = 0.65 + 0.35 * sin(u * 10.0 - T * 2.2 + S * 3.0);
  float hem = exp(-pow((u - 0.10 - 0.05 * r1) * 13.0, 2.0)) * (1.0 - uThr) * (0.35 + 0.9 * r2);
  float a = (across * (rays * climb * 1.35 + hem * 0.7) + thread) * ends * uAT.z;
  float m = 0.5 + 0.5 * sin(u * 3.6 + T * 0.6 + S), n = clamp(thread * 1.4 + 0.3 * sin(u * 5.0 - T * 0.9 + S * 2.0), 0.0, 1.0);
  vec3 col = mix(mix(uC0, uC1, clamp(m * 0.6 + 0.4 * (1.0 - u), 0.0, 1.0)), uC2, clamp(n * 0.7 + hem * 0.5, 0.0, 1.0));
  gl_FragColor = vec4(col * a, a * 0.8); }`;
  let PA = null, UA = {}, aPA = -1, PR = null;
  function init() {
    if (gl) return true; if (failed) return false;
    try {
      cv = document.createElement('canvas'); cv.width = cv.height = 256;
      gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false });
      if (!gl) throw new Error('no webgl');
      const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
      const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
      gl.useProgram(pr); aP = gl.getAttribLocation(pr, 'aP');
      for (const k of ['uBox', 'uBase', 'uView', 'uBend', 'uP', 'uP2', 'uA0', 'uA1', 'uWrap', 'uYaw', 'uWhole', 'uT', 'uB', 'uWrapF', 'uAlpha', 'uDark', 'uMask', 'uGlow', 'uErode', 'uJoint', 'uJr', 'uJp', 'uTe', 'uJc', 'uStr', 'uStr2' /* v492 PH */]) U[k] = gl.getUniformLocation(pr, k);
      gl.uniform1i(U.uT, 0); gl.uniform1i(U.uB, 1); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);
      G1 = grid(40); G2 = grid(3);
      try { const pa = gl.createProgram(); gl.attachShader(pa, sh(gl.VERTEX_SHADER, VSA)); gl.attachShader(pa, sh(gl.FRAGMENT_SHADER, FSA)); gl.linkProgram(pa);
        if (gl.getProgramParameter(pa, gl.LINK_STATUS)) { PA = pa; aPA = gl.getAttribLocation(pa, 'aP'); for (const k of ['uView', 'uR0', 'uR1', 'uR2', 'uC0', 'uC1', 'uC2', 'uAT', 'uThr']) UA[k] = gl.getUniformLocation(pa, k); } } catch (e) { PA = null; }
      PR = pr;
      // (a lost context: every pet falls back to its picture, and its layers are made again when the context returns)
      cv.addEventListener('webglcontextlost', e => { e.preventDefault(); CACHE.clear(); gen++; }, false);
      cv.addEventListener('webglcontextrestored', () => { gl = null; failed = false; CACHE.clear(); gen++; init(); }, false);
      return true;
    } catch (e) { failed = true; gl = null; return false; }
  }
  /* v477 PP: the better-drawn prototype's program (petHQ, 02b2): the same vertex shader (and where each layer's point lies
     in the pet's own units), and a fragment shader that paints the light and the fur over each layer's picture.
     Modes: 0 the picture as the plain program lays it; 1 lit by its own height with fur (body, arms, feet, tail, ears);
     2 what faces front, lit by the body's height under it, fur on its coat; 3 lit by its own height, no fur (wings,
     plates); 4 a soft contact shadow (no picture). Made only when such a pet is first drawn */
  let PH = null, UH = null, aPH = -1, U0 = null, aP0 = -1, curP = null, hqFailed = false;
  const FSH = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uT, uB, uHB, uH; uniform float uWrapF, uAlpha, uDark, uMask, uGlow, uMode, uPx, uMir, uS, uTime; uniform vec2 uErode, uHS, uTS, uHSB, uTSB;
uniform vec4 uNR, uFur, uBz, uFace, uUVx, uJ2; uniform vec2 uFlowB; uniform vec3 uCoat[5]; uniform float uJr2, uMat, uLimb;
varying vec2 vUV, vBase, vPU; varying float vFace;
${JGL}
vec2 h22(vec2 p) { p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
float h12(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h12(i), h12(i + vec2(1.0, 0.0)), f.x), mix(h12(i + vec2(0.0, 1.0)), h12(i + vec2(1.0, 1.0)), f.x), f.y); }
// plush fur at p (pet units) lying along dir: big soft rounded tufts (cells drawn out a little along the flow, their
// borders blended smooth): x how far into a tuft (1 its middle, 0 in the soft gap), y along it (0 root, 1 tip), zw its
// own round form, a bump for the light
vec4 clumps(vec2 p, vec2 dir, float S) {
  vec2 per = vec2(-dir.y, dir.x), q = vec2(dot(p, per), dot(p, dir) * 0.7) / S, iq = floor(q), fq = fract(q);
  float d1 = 8.0, d2 = 8.0; vec2 rv = vec2(0.0), rs = vec2(0.0); float ws = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)), r = g + h22(iq + g) * 0.55 + 0.225 - fq; float d = dot(r, r);
    float w = exp(-d * 7.0); rs += r * w; ws += w; if (d < d1) { d2 = d1; d1 = d; rv = r; } else if (d < d2) d2 = d; }
  rs /= max(ws, 1e-4);
  float mid = smoothstep(0.0, 0.9, sqrt(d2) - sqrt(d1)), along = clamp(0.5 - rv.y * 0.75, 0.0, 1.0);
  return vec4(mid, along, -(rs.x * per + rs.y * 0.7 * dir) * 1.3);
}
// v477f PP: overlapping scales (or, drawn out, feathers) at p: xy where in its scale (-1..1, its centre 0), z how far from
// its middle, w whether any (the lower rows lie over the upper, as a fish's or a bird's)
vec4 scales(vec2 p, float R, float el) { vec2 cs = vec2(R * 1.5, R * 1.05 * el), q = p / cs; float best = -1e9; vec2 bv = vec2(0.0);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { float row = floor(q.y) + float(j), of = 0.5 * mod(row, 2.0); vec2 c = vec2(floor(q.x - of) + float(i) + 0.5 + of, row + 0.5);
    vec2 v = (q - c) * cs / vec2(R, R * el); if (dot(v, v) < 1.0 && c.y > best) { best = c.y; bv = v; } }
  return vec4(bv, length(bv), best > -1e8 ? 1.0 : 0.0); }
// a soft four-pointed twinkle at q (-1..1)
float star(vec2 q) { vec2 a = abs(q); return exp(-a.x * 9.0) * exp(-a.y * 1.6) + exp(-a.y * 9.0) * exp(-a.x * 1.6) + exp(-dot(q, q) * 6.0) * 0.8; }
void main() { vec4 c = texture2D(uT, vUV); float md = uMode;
  if (md > 3.5 && md < 4.5) { vec2 e = (vUV - 0.5) * 2.0; float a = 1.0 - smoothstep(0.0, 1.0, length(e)); gl_FragColor = vec4(0.1, 0.06, 0.14, 1.0) * a * a * uAlpha; return; }
  if (md > 6.5 && md < 7.5) { vec2 uv = vUV * uUVx.xy + uUVx.zw; vec4 g = vec4(0.0); for (int i = 0; i < 12; i++) { float a = float(i) * 0.5236, r = i < 6 ? 1.0 : 2.0; g += texture2D(uT, uv + vec2(cos(a + r), sin(a + r)) * uErode * r); }
    g /= 12.0; gl_FragColor = vec4(mix(g.rgb, vec3(g.a), 0.3) * uAlpha, 0.0); return; }
  if (md > 5.5 && md < 6.5) { float a = star((vUV - 0.5) * 2.0) * uAlpha; gl_FragColor = vec4(vec3(1.0, 0.97, 0.9) * a, 0.0); return; }
  // v477e PP: the joint pass (mode 8): the body's own colour over its outline where the arm grows out, then lit as the body
  if (md > 7.5) { vec4 bd = jBody(); vec4 ji = jInk2(bd.rgb); float jk = jNear() * jArm() * ji.a; if (jk < 0.004) { gl_FragColor = vec4(0.0); return; } c = vec4(ji.rgb, 1.0) * jk; }
  if (uWrapF > 0.5) c *= smoothstep(0.0, 0.3, vFace);
  if (uMask > 0.5) { vec2 e = uErode; c *= min(min(texture2D(uB, vBase + vec2(e.x, 0.0)).a, texture2D(uB, vBase - vec2(e.x, 0.0)).a), min(texture2D(uB, vBase + vec2(0.0, e.y)).a, texture2D(uB, vBase - vec2(0.0, e.y)).a)); }
  if (md > 0.5 && c.a > 0.004) {
    vec3 alb = c.rgb / c.a;
    // (the ink stays ink: no light on the outlines)
    float ink = 1.0 - smoothstep(0.07, 0.16, distance(alb, vec3(0.169, 0.141, 0.2)));
    float coat = 0.0; for (int i = 0; i < 5; i++) coat = max(coat, 1.0 - smoothstep(0.1, 0.2, distance(alb, uCoat[i])));
    // its form: the slope of its height (its own, or the body's under it for what faces front)
    vec2 gr; float hgt;
    if ((md > 1.5 && md < 2.5) || md > 7.5) { float l = texture2D(uHB, vBase - vec2(uTSB.x, 0.0)).r, r = texture2D(uHB, vBase + vec2(uTSB.x, 0.0)).r, u = texture2D(uHB, vBase - vec2(0.0, uTSB.y)).r, d = texture2D(uHB, vBase + vec2(0.0, uTSB.y)).r;
      gr = vec2(r - l, d - u) * 0.5 / uTSB * uHSB; hgt = texture2D(uHB, vBase).r; }
    else { float l = texture2D(uH, vUV - vec2(uTS.x, 0.0)).r, r = texture2D(uH, vUV + vec2(uTS.x, 0.0)).r, u = texture2D(uH, vUV - vec2(0.0, uTS.y)).r, d = texture2D(uH, vUV + vec2(0.0, uTS.y)).r;
      gr = vec2(r - l, d - u) * 0.5 / uTS * uHS; hgt = texture2D(uH, vUV).r; }
    vec2 n0 = -gr, nxy = n0, vLoc2 = md > 7.5 ? uBz.xy + vBase * uBz.zw : vLoc;
    // v477e PP: (near where an arm grows out of the body, no rim light along the body's edge: it would draw a bright line
    // where the outline was; jn: how near a shoulder this point is)
    float jb = uJr2 > 0.0 ? 1.0 - smoothstep(uJr2 * 0.5, uJr2, min(distance(vLoc2, uJ2.xy), distance(vLoc2, uJ2.zw))) : 0.0, jn = md > 7.5 ? jb : max(jNear(), jb);

    // the fur: big soft tufts along the coat's flow (from the crown down and out, along each limb); a faint hint of
    // strands only when drawn large
    float fk = uFur.x * coat * (1.0 - ink), shade = 1.0, tipL = 0.0;
    if (fk > 0.01) { vec2 pp = md > 1.5 ? uBz.xy + vBase * uBz.zw : vPU, o = md > 1.5 ? uFlowB : uFur.zw, dir = normalize(normalize(pp - o + vec2(0.0, 0.001)) + vec2(0.0, 0.45));
      float S = uS, vis = smoothstep(3.0, 10.0, S * uPx), sv = smoothstep(4.0, 7.0, uPx);
      vec2 per = vec2(-dir.y, dir.x); float st = vn(vec2(dot(pp, per) * 1.1, dot(pp, dir) * 0.22));
      // v477f PP: the coat's own stuff (uMat): 0 fur in soft tufts, 1 woolly curls (small, round, deep), 2 a satin coat
      // (smooth: only a faint grain), 3 slime (smooth: its gloss comes below), 4 scales, 5 feathers, 6 hard (none)
      if (uMat < 1.5) { vec4 cl = clumps(pp, dir, uMat > 0.5 ? S * 0.5 : S); float dp = uMat > 0.5 ? 1.7 : 1.0;
        shade = 1.0 + fk * vis * dp * (0.04 - 0.07 * (1.0 - cl.x) - 0.05 * (1.0 - cl.y)) + fk * sv * 0.03 * (st - 0.5);
        nxy += fk * vis * cl.zw * 0.85 * dp; tipL = fk * vis * cl.y * cl.x; }
      else if (uMat < 2.5) shade = 1.0 + fk * sv * 0.025 * (st - 0.5);
      else if (uMat > 3.5 && uMat < 5.5) { float fe = uMat > 4.5 ? 1.0 : 0.0; vec4 sc = scales(pp, fe > 0.5 ? 4.6 : 4.2, fe > 0.5 ? 1.7 : 1.0); float v2 = smoothstep(2.5, 6.0, 4.4 * uPx);
        // each scale domed, lighter at its top, a dark rim along its lower edge where it lies over the next; a feather
        // with a shaft down its middle and fine barbs
        float rim2 = smoothstep(0.62, 1.0, sc.z) * smoothstep(-0.2, 0.5, sc.y), shaft = fe * (1.0 - smoothstep(0.04, 0.12, abs(sc.x))) * step(sc.y, 0.7);
        shade = 1.0 + fk * v2 * sc.w * (0.08 * (-sc.y) - 0.26 * rim2 - 0.12 * shaft + fe * 0.04 * sin(sc.y * 18.0 + sign(sc.x) * 4.0)); nxy += fk * v2 * sc.w * sc.xy * vec2(0.55, 0.45); tipL = fk * v2 * sc.w * (1.0 - sc.z) * 0.6; } }
    mat2 R2 = mat2(uNR.x, uNR.z, uNR.y, uNR.w);
    nxy = R2 * nxy; n0 = R2 * n0; nxy.x *= uMir; n0.x *= uMir;
    vec3 N = normalize(vec3(nxy, 1.0)), N0 = normalize(vec3(n0, 1.0)), L = normalize(vec3(-0.52, -0.72, 0.62)), H = normalize(L + vec3(0.0, 0.0, 1.0));
    float ndl = dot(N, L), dif = smoothstep(0.0, 1.0, clamp((ndl + 0.45) / 1.45, 0.0, 1.0));
    // a warm key and a rich shadow side in the coat's own colour; warmth where the light turns; a warm bounce from below
    // (v477f PP: a little more volume: the shadow side deeper and cooler, the key warmer, a warmer bounce from below)
    vec3 col = mix(alb * mix(vec3(1.0), alb, 0.42) * vec3(0.76, 0.7, 0.9), alb * vec3(1.14, 1.08, 0.98), dif);
    col += alb * vec3(0.24, 0.08, 0.0) * dif * (1.0 - dif) * 2.0;
    col += alb * vec3(0.28, 0.17, 0.09) * clamp(N0.y, 0.0, 1.0) * (1.0 - dif);
    col *= 0.97 + 0.05 * clamp(-N0.y, -1.0, 1.0);
    col *= shade; col += alb * vec3(0.1, 0.08, 0.05) * tipL * dif;
    // the rim: a thin clean band along the outline (where its height falls away), on the side away from the key
    float side = clamp(0.55 - dot(normalize(n0 + vec2(1e-4)), normalize(L.xy)) * 0.75, 0.0, 1.0), band = 1.0 - smoothstep(0.02, 0.12, hgt);
    col += mix(alb * 1.1, vec3(1.0, 0.98, 1.0), 0.5) * band * side * (md > 1.5 && md < 2.5 ? 0.3 : md > 7.5 ? 0.0 : 0.7) * (1.0 - jn);
    // the gloss (on the smooth form, not the tufts): a broad soft sheen and a small bright spec up on the light's side
    float hl = max(dot(N0, H), 0.0), sh = md > 4.5 && md < 5.5 ? 2.0 : 1.0;
    sh *= (1.0 - step(7.5, md)) * (1.0 - 0.85 * jn) * (uLimb > 0.5 ? 0.6 : 1.0);   // v477g PP (the joint pass: no spec of its own, the arm and body carry it)
    col += vec3(1.0, 0.98, 0.94) * (pow(hl, 5.0) * 0.16 * sh + pow(hl, 70.0) * 0.55 * sh) * (1.0 - ink);
    // v477f PP: the coat's own sheen: satin a broad soft one; slime wet and see-through (lighter through its thin edges,
    // a sharp wet spec and a second one low on the other side); scales and feathers catching the light on each
    float cm = coat * (1.0 - ink);
    if (uMat > 1.5 && uMat < 2.5) col += alb * vec3(0.16, 0.15, 0.14) * pow(hl, 2.5) * cm;
    else if (uMat > 2.5 && uMat < 3.5) { col = mix(col, alb * 1.18 + vec3(0.06), 0.3 * (1.0 - smoothstep(0.05, 0.5, hgt)) * cm);
      col += vec3(1.0) * (pow(hl, 90.0) * 0.9 + pow(max(dot(N0, normalize(vec3(0.5, 0.6, 0.62))), 0.0), 40.0) * 0.35) * cm; }
    else if (uMat > 3.5 && uMat < 5.5) col += vec3(1.0, 0.98, 0.94) * pow(max(dot(N, H), 0.0), 22.0) * 0.28 * cm;
    // (an arm or a foot: a soft light all round its edge, stronger on a dark coat, so it reads against the body)
    if (uLimb > 0.5) { float dkc = 1.0 - smoothstep(0.12, 0.5, dot(alb, vec3(0.3, 0.59, 0.11))); col += mix(alb, vec3(0.95, 0.93, 1.0), 0.55) * band * (0.14 + 0.45 * dkc) * (1.0 - ink) * (1.0 - jn); }
    // shiny things (crystal wings, a halo, a crown, plates): a stronger light and a glint sweeping over now and then
    if (md > 4.5 && md < 5.5) { float ny = clamp(-N.y, -1.0, 1.0), env = mix(0.78, 1.28, smoothstep(-0.5, 0.75, ny)) - 0.16 * exp(-pow((ny + 0.12) * 4.5, 2.0));
      env += 0.25 * clamp(N0.y, 0.0, 1.0); col = alb * env * (0.72 + 0.4 * dif) + vec3(1.0, 0.98, 0.94) * (pow(hl, 5.0) * 0.2 + pow(hl, 70.0) * 0.9) * (1.0 - ink);
      col *= 1.0 - 0.15 * smoothstep(0.35, 0.0, hgt) * (1.0 - band);
      float sw = fract((vPU.x * 0.6 - vPU.y * 0.4) * 0.012 - uTime * 0.18); col += vec3(1.0, 0.97, 0.9) * smoothstep(0.08, 0.0, abs(sw - 0.5)) * 0.5 * (1.0 - ink); }
    // soft shade where parts meet: under the body (the feet), round the body's edge (arms, ears, tail, wings behind it)
    float ao = 0.0; vec2 bz = 1.0 / uBz.zw;
    if (uFur.y > 0.5 && uFur.y < 1.5) ao = (texture2D(uB, vBase - vec2(0.0, 1.5) * bz).a * 0.5 + texture2D(uB, vBase - vec2(0.0, 3.5) * bz).a * 0.3 + texture2D(uB, vBase - vec2(0.0, 6.0) * bz).a * 0.2) * 0.22;
    else if (uFur.y > 1.5) { float s = 0.0; for (int i = 0; i < 6; i++) { float a = float(i) * 1.047; s += texture2D(uB, vBase + vec2(cos(a), sin(a)) * 3.0 * bz).a + texture2D(uB, vBase + vec2(cos(a + 0.5), sin(a + 0.5)) * 7.0 * bz).a * 0.6; } ao = s / 9.6 * 0.24; }
    col *= 1.0 - ao * (1.0 - ink);
    float k = md > 2.5 && md < 3.5 ? 0.7 : md > 1.5 && md < 2.5 ? 0.65 : 1.0;
    // (and what is white or near it in the face, the eyes' lights, kept as it is)
    if (md > 1.5 && md < 2.5) k *= 1.0 - smoothstep(0.95, 0.99, min(min(alb.r, alb.g), alb.b));
    c.rgb = mix(alb, clamp(col, 0.0, 1.0), k * (1.0 - ink)) * c.a; }
  c.rgb = mix(c.rgb, vec3(0.17, 0.14, 0.2) * c.a, uDark); c.rgb += c.rgb * uGlow;
  gl_FragColor = c * uAlpha; }`;
  function initHQ() {
    if (PH) return true; if (hqFailed || !gl) return false;
    try {
      const vs = VS.replace('varying vec2 vUV, vBase;', 'varying vec2 vUV, vBase, vPU;').replace('vUV = aP;', 'vUV = aP; vPU = p;');
      if (vs === VS) throw new Error('vs');
      const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
      const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FSH)); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
      const u = {}; for (const k of ['uBox', 'uBase', 'uView', 'uBend', 'uP', 'uP2', 'uA0', 'uA1', 'uWrap', 'uYaw', 'uWhole', 'uT', 'uB', 'uWrapF', 'uAlpha', 'uDark', 'uMask', 'uGlow', 'uErode',
        'uHB', 'uH', 'uMode', 'uPx', 'uMir', 'uS', 'uTime', 'uHS', 'uTS', 'uHSB', 'uTSB', 'uNR', 'uFur', 'uBz', 'uFace', 'uFlowB', 'uCoat', 'uUVx', 'uJoint', 'uJr', 'uJp', 'uTe', 'uJ2', 'uJr2', 'uMat', 'uLimb', 'uJc', 'uStr', 'uStr2' /* v492 PH */]) u[k] = gl.getUniformLocation(pr, k);
      gl.useProgram(pr); gl.uniform1i(u.uT, 0); gl.uniform1i(u.uB, 1); gl.uniform1i(u.uHB, 2); gl.uniform1i(u.uH, 3); gl.useProgram(PR);
      PH = pr; UH = u; aPH = gl.getAttribLocation(pr, 'aP'); return true;
    } catch (e) { hqFailed = true; PH = null; try { gl.useProgram(PR); } catch (e2) {} return false; }
  }
  /* a layer's height (its form, rounded): its outline inflated like a balloon (the height h whose square u solves
     Laplace's u'' = -4 inside, 0 outside: a disc becomes a half ball), on a small grid; its inked lines inside hold it
     down part way, so each toe, each feather keeps a rounded form of its own; a texture of one byte a pixel, with the
     slope's scale (hs) and one texel's step (ts) for the shader */
  function hqHeight(R, max) {
    if (!R || !R.cv || !R.cv.width) return null;
    const W = R.cv.width, H = R.cv.height, q = Math.min(1, max / Math.max(W, H)), w = Math.max(6, Math.round(W * q)), h = Math.max(6, Math.round(H * q));
    const c2 = document.createElement('canvas'); c2.width = w; c2.height = h; const g2 = c2.getContext('2d'); g2.drawImage(R.cv, 0, 0, w, h);
    const px = g2.getImageData(0, 0, w, h).data; c2.width = c2.height = 0;
    const n = w * h, In = new Uint8Array(n), Kp = new Float32Array(n), u = new Float32Array(n);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, a = px[i * 4 + 3]; In[i] = a > 110 ? 1 : 0;
      // (how much of a line of ink there is here: its dark, opaque pixels)
      const lum = a ? (px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11) / a : 1; Kp[i] = 1 - 0.55 * clamp((0.32 - lum) / 0.16, 0, 1); }
    const it = Math.round(Math.max(w, h) * 1.6) + 20;
    for (let k = 0; k < it; k++) for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (!In[i]) continue; const v = (u[i - 1] + u[i + 1] + u[i - w] + u[i + w] + 4) * 0.25 * Kp[i]; u[i] += 1.85 * (v - u[i]); }
    let m = 0; for (let i = 0; i < n; i++) { const v = u[i] > 0 ? Math.sqrt(u[i]) : 0; u[i] = v; if (v > m) m = v; }
    if (!(m > 0)) return null;
    const data = new Uint8Array(n); for (let i = 0; i < n; i++) data[i] = Math.round(u[i] / m * 255);
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, w, h, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, data); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return { t, hs: [m / w * 0.95, m / h * 0.95], ts: [1 / w, 1 / h], px: n };
  }
  // (how each of the hq one's layers is painted: its mode, the shade where it meets the body (1 under it, 2 round its
  // edge), how much fur and how big its tufts, where its fur flows from; mirrored layers' flow mirrored. 3 soft light
  // without fur, 5 shiny (a stronger light, a glint))
  function hqLayers(f, C, keys) {
    const X = f.x || {}, wt = X.wings && X.wings.t, top = C.top || -80, ap = C.armPv || [0, 0], fp = C.footPv || [0, -6], tp = C.tp || [0, 0], fy = (C.yb || -10) - 8;
    // (a limb's fur lies along it, from far up its length: not fanned out from one point; v477e PP: arms that are not furry
    // (stone, crystal, flame, a flipper, a tentacle, a pincer, a leaf) get no fur, and no shade round the body's edge: they
    // grow out of it)
    const af = ['stone', 'crystal', 'flame', 'flipper', 'tentacle', 'pincer', 'leaf', 'wingarm'].includes(f.arms && f.arms.t) ? 0.15 : 0.55, lt0 = f.legs && (LEG_ALIAS[f.legs.t] || f.legs.t), ff = ['tentacle', 'talon', 'webbed', 'hoof', 'stone', 'crystal', 'cloud', 'boots'].includes(lt0) ? 0.15 : 0.5;
    const o = { base: { mode: 1, ao: 0, fur: 1, S: 12, flow: [0, top - 12] }, arm: { mode: 1, ao: 0, fur: af, limb: 1, S: 6, flow: [ap[0] + 330, ap[1] - 1000] }, armR: { mode: 1, ao: 0, fur: af, limb: 1, S: 6, flow: [-ap[0] - 330, ap[1] - 1000] },
      foot: { mode: 1, ao: 1, fur: ff, limb: 1, S: 6, flow: [fp[0], fy - 1000] }, footR: { mode: 1, ao: 1, fur: ff, limb: 1, S: 6, flow: [-fp[0], fy - 1000] },
      footSole: { mode: 1, ao: 1, fur: 0.5, S: 6, flow: [fp[0], fy - 1000] }, footSoleR: { mode: 1, ao: 1, fur: 0.5, S: 6, flow: [-fp[0], fy - 1000] }, tail: { mode: 1, ao: 2, fur: 0.9, S: 9, flow: tp },
      back: { mode: 1, ao: 2, fur: 0.8, S: 9, flow: [0, top * 0.55] }, backPost: { mode: 1, ao: 2, fur: 0.8, S: 9, flow: [0, top * 0.55] }, paul: { mode: 5, ao: 2 }, paulR: { mode: 5, ao: 2 }, halo: { mode: 5 } };
    // (glassy wings shine; the rest are softly lit; a Legendary's wings each feather softly lit)
    if (['crystal', 'bubble', 'fairy'].includes(wt)) { o.wing = { mode: 5, ao: 2 }; o.wingR = { mode: 5, ao: 2 }; } else { o.wing = { mode: 3, ao: 2 }; o.wingR = { mode: 3, ao: 2 }; }
    (keys || []).forEach(k => { if (/^lwR?\d$/.test(k)) o[k] = { mode: (X.leg && X.leg.w === 'crystal') ? 5 : 3 }; });
    return o;
  }
  // a grid over the unit square (each layer's box): fine for what bends or wraps, coarse for the rest
  function grid(N) {
    const v = [], ix = []; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) v.push(i / N, j / N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; ix.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1); }
    const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
    return { vb, ib, n: ix.length };
  }

  /* ---------- a pet's layers ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  // pull the elements of the given classes out of an SVG fragment: [what is left, what was pulled, the pulled elements]
  function pull(frag, re) {
    if (!frag) return ['', '', []];
    const doc = new DOMParser().parseFromString(`<svg xmlns="${NS}"><g id="r">${frag}</g></svg>`, 'image/svg+xml'), r = doc.getElementById('r'), got = [];
    if (!r) return [frag, '', []];
    r.querySelectorAll('[class]').forEach(e => { if (re.test(e.getAttribute('class'))) got.push(e); });
    const ser = new XMLSerializer(), outs = got.filter(e => !got.some(o2 => o2 !== e && o2.contains(e)));
    const pulled = outs.map(e => { const path = []; let a = e.parentNode; while (a && a !== r) { path.unshift(a); a = a.parentNode; } let s = ser.serializeToString(e);
      for (let i = path.length - 1; i >= 0; i--) { const t = path[i].cloneNode(false); t.removeAttribute('id'); s = ser.serializeToString(t).replace(/\/>$/, '>').replace(/<\/[a-z]+>$/, '') + s + `</${t.tagName}>`; } return s; }).join('');
    const els = outs.map(e => e.cloneNode(true)); outs.forEach(e => e.remove());
    const clean = s => s.replace(/ xmlns="[^"]*"/g, '');
    return [clean(Array.from(r.childNodes).map(n => ser.serializeToString(n)).join('')), clean(pulled), els];
  }
  const FACES = { normal: { eyes: 'normal', mouth: 'smile' }, happy: { eyes: 'happy', mouth: 'open' }, hurt: { eyes: 'dizzy', mouth: 'o' }, blink: { eyes: 'closed', mouth: 'smile' }, attack: { eyes: 'angry', mouth: 'shout' } /* v608 AA: the normal attack's face */ };
  const faceOf = fc => typeof fc === 'string' ? (FACES[fc] || FACES.normal) : (fc || FACES.normal);
  const faceKey = fc => { const F = faceOf(fc); return (F.eyes || 'normal') + '|' + (F.mouth || 'smile') + '|' + (F.brows || '') + '|' + (F.cheeks || ''); };
  // (frame: 'fit', the picture framed to the pet as the Tower draws it; 'room', in the room's own frame as the room's picture is)
  const opts = (E, F) => Object.assign({ static: true, frame: E.frame === 'room' ? undefined : 'fit', lite: E.lite, rig: true, rig3: true, dirt: 1 }, E.hq ? { hq: true } : null, F);   // v477 PP (E.hq: drawn the better way)
  /* v658: (painted: PETPAINT, 02b4c. A jelly pet is drawn with a coat of fur then) */ const painted = E => !E.hq && !E.noPaint && typeof PETPAINT !== 'undefined' && PETPAINT.on(), formOfE = E => painted(E) ? E.pf || (E.pf = PETPAINT.formFor(E.form)) : E.form;
  // the layers as SVG, from the pet's normal face
  function cut(E) {
    const f = formOfE(E); petSVG(f, opts(E, FACES.normal)); const r = petSVG.rig, y3 = r && r.y3, SPL = petSVG.split;
    if (!y3) return null;
    // what lies behind the body, split where the tail lies: behind the tail (a mane, the aura), in front of it (ears, horns)
    let bPre = y3.back || '', bPost = '';
    if (y3.tail) { const m = y3.tail.match(/^<g transform="scale\([^)]*\)">/), pf = m ? m[0] : '', inner = m ? y3.tail.slice(pf.length, -4) : y3.tail, i = r.back.indexOf(inner);
      if (i >= 0) { bPre = r.back.slice(0, i) + (pf ? '</g>' : ''); bPost = pf + r.back.slice(i + inner.length); } }
    const [backPost] = pull(bPost, /^p-aura/), [back, aura] = pull(bPre, /^p-aura/), [auraGlow, auraRing] = pull(aura, /^p-aura-ring/);
    const [b1, halo] = pull(y3.base, /^p-halo/), [b2, dirt] = pull(b1, /^p-dirt/), [base, , orbEls] = pull(b2, /^p-orbs/);
    // (each orb alike: one is kept, at the middle, and drawn round the orbit each frame)
    let orb = null, orbit = null; const oe = orbEls[0];
    if (oe) { const ring = (oe.getAttribute('data-orbit') || '').split(' ').map(Number), ones = Array.from(oe.children).filter(n => n.tagName === 'g');
      if (ones.length && ring.length === 3) { const one = ones[0].cloneNode(true); one.removeAttribute('transform'); orb = new XMLSerializer().serializeToString(one).replace(/ xmlns="[^"]*"/g, ''); orbit = { cy: ring[1], r: ring[2], n: ones.length }; } }
    const acy = +((auraGlow.match(/cy="([-\d.]+)"/) || [])[1] || (y3.top * 0.55));
    return { P: r.P, twk: painted(E) && f.body && f.body.fur === 'crystal' && r.P && typeof PETART !== 'undefined' ? PETART.places(f, r.P.g, 9).map(q => q.map((v, i) => i < 3 ? v * (r.sc || 1) : v)) : null, /* v661 (where it twinkles) */ footUnder: !!(painted(E) && f.legs && f.legs.t === 'tentacle'), vb: r.vb, sc: r.sc || 1 /* v591 AR (the armour's anchor, 03b2) */, defs: r.defs, base, dirt: dirt.replace(/opacity="[\d.]+"/, 'opacity="1"'), back, backPost, auraGlow, auraRing, acy, halo, orb, orbit, tail: y3.tail, tp: y3.tp, yb: y3.yb, bw: y3.bw, top: y3.top,
      arm: r.arm, armPv: r.armPv, paul: r.paul, paulPv: r.paulPv, foot: r.foot, footPv: r.footPv, wing: r.wing || null, wingPv: r.wingPv || null, feat: y3.feat, leg: legParts(SPL, f.x && f.x.leg && f.x.leg.c, elColour(f), f), hqFace: E.hq ? hqFace(f, r.sc || 1) : null, footSole: E.hq ? r.footSole : null, tentFeet: !!((E.hq || (typeof petArt === 'function' && petArt())) && f.legs && f.legs.t === 'tentacle') /* v478d PP: painted too */, armJr: r.armPv && !painted(E) /* v658 (painted: no hard line there to hide) */ ? ARM_JOINT_R * petGeom(f).k * (r.sc || 1) : 0 /* v477e PP */, hqCrown: !!(E.hq && f.x && f.x.halo === 'crown'), hqGems: E.hq && typeof hqGems === 'function' ? hqGems(f, r.sc || 1) : null };   // v477b PP (footSole, hqGems)
  }
  // v477 PP: (the face's oval, in the picture's units: the hq one's fur keeps off it)
  function hqFace(f, sc) { const g = petGeom(f), x = g.gap + g.er * 1.7, y0 = g.ey - g.er * 1.8, y1 = g.my + 8 * g.k; return [0, (y0 + y1) / 2 * sc, x * sc, (y1 - y0) / 2 * sc]; }
  /* a Legendary's own parts, handed back apart from its picture (petSVG.split): its pairs of wings, each beating a moment
     after the one before and closing and opening as it beats; its golden aura (turning rays, a still glow, a pulse, a
     ring); its lights circling it on tilted rings, behind it on the far side and in front on the near side. (They are
     in the picture's own units; the rig's picture is scaled by sc) */
  // the colour of the pet's element (its aurora's light), or its Legendary colour
  function elColour(f) { try { return E8[e8Of(abilityElement(f.pal))].color; } catch (e) { return f.x && f.x.leg && f.x.leg.c || '#FFD447'; } }
  // three shades of a colour, a little apart in hue: deep, itself, bright (0..1 rgb)
  function elShades(c) { const rgb = h => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
    try { const [h, s, l] = hex2hsl(c); return [rgb(hsl2hex(h - 16, Math.min(100, s + 10), l * 0.62)), rgb(c), rgb(hsl2hex(h + 14, s * 0.85, Math.min(94, l + 22)))]; } catch (e) { const q = rgb(c); return [q.map(v => v * 0.6), q, q.map(v => v * 0.5 + 0.5)]; } }
  function legParts(SPL, col, elc, f) {
    if (!SPL || !SPL.SP) return null;
    // (they keep the page's line colour as a CSS variable, which a picture drawn on its own does not have: set it here)
    const SP = SPL.SP, sc = SPL.sc || 1, sh3 = elShades(elc || col || '#FFD447'), ink = r => (r || '').replace(/var\(--pet-line\)/g, '#2B2433'), S = r => `<g transform="scale(${+sc.toFixed(4)})">${ink(r)}</g>`, out = { sc, aurora: sh3 };
    if (SP.wings && SP.wings.length) { out.wings = SP.wings.map(w => ({ svg: S(`<g transform="translate(${w.x0} ${w.y0}) rotate(${w.rot})">${w.g}</g>`), pv: [w.x0 * sc, w.y0 * sc], lag: w.lag || 0, k: w.k == null ? 1 : w.k, th: 180 + (w.mid || 0) }));
      out.flap = SP.flap || [8, 8]; out.beat = SP.beat || [1, 1, 1]; }
    const A = SP.aura; if (A) out.aura = { cy: A.cy * sc, col: col || '#FFD447', Rr: A.Rr * sc, R1: A.R1 * sc, sg: (f && f.stage) || 1, rot: S(A.rot), still: S(A.still), glow: S(A.glow), glowDef: ink(A.glowDef), ring: S(A.ring) };
    // (a plain drawing, the Tower's, leaves its lights out: they are drawn here all the same when the caller asks)
    const Lt = SP.lights || (f && f.x && f.x.lights && typeof legLightGeo === 'function' ? Object.assign({ n: f.x.lights >= 4 ? 4 : 2 }, legLightGeo(f)) : null); if (Lt) { const c = col || '#FFE7A0', wc = typeof mixHex === 'function' ? mixHex(c, '#FFFFFF', 0.55) : '#FFFFFF';
      // (each light a soft glow with no edge: a white-hot heart melting through its colour into nothing)
      out.lights = { col: c, cy: Lt.cy, Rr: Lt.Rr, n: Lt.n, soft: { def: `<radialGradient id="pglL"><stop offset="0" stop-color="#FFFFFF" stop-opacity="1"/><stop offset=".1" stop-color="#FFFFFF" stop-opacity=".95"/><stop offset=".22" stop-color="${wc}" stop-opacity=".75"/><stop offset=".42" stop-color="${c}" stop-opacity=".34"/><stop offset=".68" stop-color="${c}" stop-opacity=".1"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`, one: '<circle r="16" fill="url(#pglL)"/>' },
        // (and a solid heart: a bright bead with a rim of its colour, its edge only just softened)
        core: { def: `<radialGradient id="pglC"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".55" stop-color="#FFFFFF"/><stop offset=".78" stop-color="${wc}"/><stop offset=".92" stop-color="${c}" stop-opacity=".9"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`, one: '<circle r="5.2" fill="url(#pglC)"/>' } }; }
    return out;
  }
  // an SVG fragment drawn at d pixels per unit and cut to the pixels it paints: [canvas, its box in pet units]
  function raster(vb0, defs, content, d, wide) {
    // (over the picture's frame and well round it: wings, a mane or a halo reach past the frame, and the picture lets them)
    const vb = wide ? [vb0[0] - vb0[2] * 1.4, vb0[1] - vb0[3] * 0.9, vb0[2] * 3.8, vb0[3] * 2.5] : [vb0[0] - vb0[2] * 0.5, vb0[1] - vb0[3] * 0.45, vb0[2] * 2, vb0[3] * 1.6];   // (wide: a Legendary's wings and aura reach far out and down)
    if (!content) return Promise.resolve(null);
    return inTurn(async () => {
      const d2 = Math.min(d, 2048 / Math.max(1e-6, vb[2]), 2048 / Math.max(1e-6, vb[3])), W = Math.max(1, Math.min(2048, Math.round(vb[2] * d2))), H = Math.max(1, Math.min(2048, Math.round(vb[3] * d2))), ux = vb[2] / W, uy = vb[3] / H;
      /* v657: a part fills a tenth of its frame: where it is, is looked up in a small copy, and only that piece is drawn large */
      let cx = 0, cy = 0, cw = W, ch = H; const k = 256 / Math.max(W, H);
      if (W * H > 2.4e5 && k < 0.7) { const w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k)), q = await look(vb, w, h, defs, content, 0); if (q === false) return null; if (q) { const b = q.b; q.c.width = q.c.height = 0; if (!b) return null; const kx = W / w, ky = H / h; cx = Math.max(0, Math.floor((b[0] - 3) * kx)); cy = Math.max(0, Math.floor((b[1] - 3) * ky)); cw = Math.min(W, Math.ceil((b[2] + 4) * kx)) - cx; ch = Math.min(H, Math.ceil((b[3] + 4) * ky)) - cy; } }
      const q = await look([vb[0] + cx * ux, vb[1] + cy * uy, cw * ux, ch * uy], cw, ch, defs, content, 1); if (!q) return null; const c = q.c; if (!q.b) { c.width = c.height = 0; return null; }
      const x0 = Math.max(0, q.b[0] - 2), y0 = Math.max(0, q.b[1] - 2), x1 = Math.min(cw - 1, q.b[2] + 2), y1 = Math.min(ch - 1, q.b[3] + 2), w = x1 - x0 + 1, h = y1 - y0 + 1, o = document.createElement('canvas'); o.width = w; o.height = h; o.getContext('2d', { willReadFrequently: true }).drawImage(c, x0, y0, w, h, 0, 0, w, h); c.width = c.height = 0;
      return { cv: o, box: [vb[0] + (cx + x0) * ux, vb[1] + (cy + y0) * uy, w * ux, h * uy] }; });
  }
  /* v657: two pictures at a time, whatever asks (a pet's forty parts were drawn all at once: 200 to 440 MB for a moment; the user's iPhone closed the page as the Team page opened after a stage) */
  let turns = 0; const waits = [];
  async function inTurn(f) { if (turns >= 2) await new Promise(r => waits.push(r)); else turns++; try { return await f(); } catch (e) { return null; } finally { const n = waits.shift(); if (n) n(); else turns--; } }
  /* an svg drawn on a canvas of W x H, and the box of what is seen (alpha over th). false: it could not be read */
  function look(vb, W, H, defs, content, th) { return new Promise(res => { const im = new Image(), bye = () => { im.onload = im.onerror = null; im.removeAttribute('src'); };   /* (its decoded picture goes at once, not when the browser feels like it) */
    im.onload = () => { try { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, W, H); bye(); const px = g.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = -1, y1 = -1;
      for (let y = 0; y < H; y++) { const row = y * W * 4; for (let x = 0; x < W; x++) if (px[row + x * 4 + 3] > th) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } } res({ c, b: x1 < 0 ? null : [x0, y0, x1, y1] }); } catch (e) { bye(); res(false); } };
    im.onerror = () => { bye(); res(false); };
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="${NS}" viewBox="${vb.join(' ')}" width="${W}" height="${H}" preserveAspectRatio="none"><defs>${defs}</defs>${content}</svg>`); }); }
  function tex(R) {
    if (!R || !gl) return null;
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, R.cv);
    const pow2 = v => (v & (v - 1)) === 0, mip = pow2(R.cv.width) && pow2(R.cv.height);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const L = { t, box: R.box, px: R.cv.width * R.cv.height }; R.cv.width = R.cv.height = 0; return L;
  }
  const mirror = s => s ? `<g transform="scale(-1 1)">${s}</g>` : '';
  const halfClip = sd => `<clipPath id="pglh${sd < 0 ? 'L' : 'R'}"><rect x="${sd < 0 ? -999 : 0}" y="-999" width="999" height="1998"/></clipPath>`;
  async function build(E) {
    const C = cut(E); if (!C) throw new Error('no rig');
    const d = E.d, defs = C.defs + halfClip(-1) + halfClip(1) + '<filter id="pglB" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5"/></filter>', R = s => raster(C.vb, defs, s, d);
    const parts = { base: C.base, dirt: C.dirt, back: C.back, backPost: C.backPost, auraGlow: C.auraGlow, auraRing: C.auraRing, halo: C.halo, orb: C.orb, tail: C.tail, arm: C.arm, armR: mirror(C.arm),
      paul: C.paul, paulR: mirror(C.paul), foot: C.foot, footR: mirror(C.foot), wing: C.wing, wingR: mirror(C.wing) };
    const LG = C.leg, mag = LG && typeof PETMAGIC !== 'undefined' && painted(E) && PETMAGIC.on() ? { col: LG.aura ? LG.aura.col : LG.lights && LG.lights.col } : null;   /* v658 (02b4d: its aura and lights painted) */
    if (E.hq && C.footSole) { parts.footSole = C.footSole; parts.footSoleR = mirror(C.footSole); }   // v477b PP (the foot from below, as it steps)
    if (LG) {
      if (LG.wings) LG.wings.forEach((w, i) => { parts['lw' + i] = w.svg; parts['lwR' + i] = mirror(w.svg);
 });
      if (LG.aura && !mag) { parts.laRot = LG.aura.rot; parts.laStill = LG.aura.still; parts.laRing = LG.aura.ring;
        // (and a soft glow of each, the same picture blurred, laid under it so the crown of rays seems to shine)
        parts.laRotG = `<g filter="url(#pglB)">${LG.aura.rot}</g>`; parts.laRingG = `<g filter="url(#pglB)">${LG.aura.ring}${LG.aura.still}</g>`; }
    }
    /* v658: the painted layers first, each on the GPU as soon as it is done (a mirrored one is the same picture turned over); what is not painted (auras, lights, dirt, its own gold plates) is drawn as before */
    const PL = {}; let featP = null; if (painted(E) && C.P) { const done = q => { for (const k in PL) if (PL[k] && PL[k].t) gl && gl.deleteTexture(PL[k].t); if (featP && gl) gl.deleteTexture(featP.t); }; try { await PETPAINT.make(formOfE(E), C.P, d, C.sc, async (k, q) => { if (!q) { PL[k] = 0; return; } const two = { arm: 'armR', foot: 'footR', wing: 'wingR' }[k] || (/^lw\d/.test(k) ? 'lwR' + k.slice(2) : ''); let m = null; if (two) { m = document.createElement('canvas'); m.width = q.cv.width; m.height = q.cv.height; const x = m.getContext('2d'); x.setTransform(-1, 0, 0, 1, m.width, 0); x.drawImage(q.cv, 0, 0); } const t = tex(q); if (k === 'feat') featP = t; else PL[k] = t; if (two) PL[two] = tex({ cv: m, box: [-q.box[0] - q.box[2], q.box[1], q.box[2], q.box[3]] }); }, () => E.gen === gen && gl && !E.dead, undefined, undefined, (E.lite ? 'l' : 'p') + E.frame); } catch (e) { if (E.gen !== gen || !gl || E.dead) { done(); throw e; } } }
    if (PL.backPost !== undefined && !('back' in PL)) PL.back = 0; if (PL.base) { for (const k in PL) if (k in parts) delete parts[k]; }
    const keys = Object.keys(parts), got = await Promise.all(keys.map(k => /^l[wa]/.test(k) ? raster(C.vb, defs, parts[k], d, true) : R(parts[k])));
    let MG = null; if (mag) try { MG = LG.aura ? await PETMAGIC.aura(Object.assign({ d }, LG.aura)) : {}; if (LG.lights) { MG.light = await PETMAGIC.paint(25, 96, LG.lights.col, null, null, []); MG.core = await PETMAGIC.orb(LG.lights.col, Math.min(256, Math.round(34 * d * 2.4))); } } catch (e) { MG = null; }
    const lgx = MG ? [null, null, null] : LG ? await Promise.all([LG.aura ? raster(C.vb, C.defs + LG.aura.glowDef, LG.aura.glow, d, true) : null, LG.lights ? raster([-16, -16, 32, 32], LG.lights.soft.def, LG.lights.soft.one, d * 2) : null, LG.lights ? raster([-8, -8, 16, 16], LG.lights.core.def, LG.lights.core.one, d * 4) : null]) : [null, null, null];
    if (E.gen !== gen || !gl) throw new Error('stale');
    // v477 PP: (the hq one: a height for each layer that is lit, before its picture goes to the GPU; how each is painted)
    // v477i PP: (one height a turn, a task apart: the heights of a whole pet at once held a phone's frame for 100 ms and more)
    const HQL = E.hq ? hqLayers(E.form, C, keys) : null, hts = HQL ? [] : null;
    if (HQL) for (let i = 0; i < keys.length; i++) { const k = keys[i]; if (!HQL[k]) { hts.push(null); continue; }
      if (hts.some(Boolean)) { await new Promise(r => setTimeout(r, 0)); if (E.gen !== gen || !gl || E.dead) { hts.forEach(h => { if (h && gl) gl.deleteTexture(h.t); }); throw new Error('stale'); } }
      hts.push(hqHeight(got[i], k === 'base' ? 96 : /^lw/.test(k) ? 80 : 64)); }
    const L = {}; keys.forEach((k, i) => { L[k] = tex(got[i]); if (HQL && L[k] && HQL[k]) { L[k].hq = HQL[k]; if (hts[i]) { L[k].h = hts[i].t; L[k].hs = hts[i].hs; L[k].ts = hts[i].ts; L[k].hpx = hts[i].px; } else L[k].hq = null; } }); for (const k in PL) if (PL[k]) L[k] = PL[k]; L.laGlow = tex(lgx[0]); L.light = tex(lgx[1]); L.lightCore = tex(lgx[2]); if (MG) { for (const k of ['laRot', 'laRing', 'laStill', 'laGlow']) if (MG[k]) L[k] = tex(MG[k]); if (MG.light) { L.light = tex({ cv: MG.light, box: [-16, -16, 32, 32] }); L.lightCore = tex({ cv: MG.core, box: [-17, -17, 34, 34] }); } }
    if (C.twk) { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'); x.translate(32, 32); const G = x.createRadialGradient(0, 0, 0, 0, 0, 30); G.addColorStop(0, 'rgba(255,255,255,1)'); G.addColorStop(0.10, 'rgba(255,255,255,.85)'); G.addColorStop(0.24, 'rgba(200,222,255,.30)'); G.addColorStop(1, 'rgba(180,205,255,0)'); x.fillStyle = G; x.fillRect(-32, -32, 64, 64); x.fillStyle = 'rgba(255,255,255,.95)'; for (let i = 0; i < 4; i++) { x.save(); x.rotate(i * Math.PI / 4); const l = i % 2 ? 13 : 31, w = i % 2 ? 1.2 : 1.9; x.beginPath(); x.moveTo(-l, 0); x.quadraticCurveTo(0, -w * 0.2, 0, -w); x.quadraticCurveTo(0, -w * 0.2, l, 0); x.quadraticCurveTo(0, w * 0.2, 0, w); x.quadraticCurveTo(0, w * 0.2, -l, 0); x.fill(); x.restore(); } L.twk = tex({ cv, box: [-1, -1, 2, 2] }); }
    if (!L.base) throw new Error('no body');
    // the frame each picture of it is made in: round everything it has, with room for a raised arm, a wing's beat, a turn
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; Object.values(L).forEach(l => { if (!l) return; const b = l.box; x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[0] + b[2]); y1 = Math.max(y1, b[1] + b[3]); });
    const pf = C.leg ? 1.3 : 1.12, mx = Math.max(Math.abs(x0), Math.abs(x1)) * pf + 10, h0 = y1 - y0; E.fb = [-mx, y0 - h0 * (pf - 1) - 10, mx * 2, h0 * (pf + 0.12) + 16];   // (a Legendary's wings swing further)
    E.C = C; E.L = L; E.feats = new Map(); E.featWant = new Set();
    // v477 PP: (the hq one's coat colours: where its fur grows)
    if (E.hq) { E.mat = { woolly: 1, smooth: 2, sleek: 2, slime: 3, scaly: 4, feather: 5, crystal: 6, stone: 6, magma: 6, moss: 6, curly: 1 }[E.form.body && E.form.body.fur] || 0;   // v477f PP
      const p = E.form.pal || {}, rgb = h => /^#[0-9a-fA-F]{6}$/.test(h || '') ? [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255] : [9, 9, 9]; E.coat = new Float32Array([p.base, p.dk, p.lt, p.belly, p.sec].flatMap(rgb)); }
    E.feats.set(faceKey('normal'), featP || tex(await raster(C.vb, C.defs, C.feat, d))); C.P = null;
    E.ready = true;
  }
  // a face not drawn yet is made in the background; until then the normal one stands in
  function featFor(E, fc) {
    const key = faceKey(fc), hit = E.feats.get(key); if (hit !== undefined) return hit;
    if (!E.featWant.has(key)) { E.featWant.add(key);
      Promise.resolve().then(async () => { const F = faceOf(fc); petSVG(formOfE(E), opts(E, F)); const r = petSVG.rig; if (r && r.P && painted(E) && !E.C.feat0) { let got = null; try { await PETPAINT.make(formOfE(E), r.P, E.d, r.sc || 1, async (k, q) => { got = q; }, () => !E.dead && !!gl, 'face', F.eyes || 'normal', (E.lite ? 'l' : 'p') + E.frame + JSON.stringify(F)); } catch (e) { got = null; } if (got) return got; } return r && r.y3 ? raster(r.vb, r.defs, r.y3.feat, E.d) : null; })
        .then(R => { if (E.dead) { if (R) R.cv.width = R.cv.height = 0; return; } E.feats.set(key, tex(R)); }).catch(() => E.feats.set(key, null)); }
    return null;
  }

  /* ---------- v591 AR: the armour a pet wears (03b2) ----------
     Its own small program: three quads a pet, each a rectangle of one shared texture (the atlas made half its size
     once, 1024 x 512, a power of two, so it mip-maps and the pieces stay clean at battle size; the atlas has wide gaps
     between pieces so they never bleed), placed in the pet's units and carried by the same whole-pet transform as
     every layer (squash, lean, hop, wobble: uP, uP2), so it bobs, squashes, leans and jumps with the pet. Material
     cues only: Aegis's silver catches the light while the pet shows its hurt face (a registered hit); Astraea's crystal
     guards a highlight that moves across them as the pet turns (not with Fewer effects) */
  const VSR = `attribute vec2 aP;
uniform vec4 uQ, uView, uP, uP2, uB, uB2; uniform vec2 uR; varying vec2 vUV;
void main() { vUV = aP; vec2 d = (aP - 0.5) * uQ.zw;
  float wy = smoothstep(0.3, 1.0, aP.y), sd = aP.x * 2.0 - 1.0, tp = 1.0 - aP.y, gL = (aP.x - uB.z) / uB2.w, gR = (aP.x - uB.w) / uB2.w;
  d.x += uB2.x * sin(3.14159265 * aP.x) + uB2.y * wy + uB2.z * sd * abs(sd) * tp * tp; d.y -= (uB.x * exp(-gL * gL) + uB.y * exp(-gR * gR)) * wy;
  vec2 p = uQ.xy + vec2(uR.x * d.x - uR.y * d.y, uR.y * d.x + uR.x * d.y);
  float h = clamp(-p.y / 100.0, 0.0, 1.4); p.x += uP2.x * sin(p.y * 0.055 + uP2.y) * h * h; p = vec2(p.x * uP.x, p.y * uP.y); float cr = cos(uP.z), sr = sin(uP.z); p = vec2(cr * p.x - sr * p.y, sr * p.x + cr * p.y); p.y -= uP.w;
  gl_Position = vec4((p.x - uView.x) * uView.z, -(p.y - uView.y) * uView.w, 0.0, 1.0); }`;
  const FSR = `precision mediump float;
uniform sampler2D uT; uniform vec4 uUV; uniform vec3 uHi; uniform float uGlow; varying vec2 vUV;
void main() { vec4 c = texture2D(uT, uUV.xy + vUV * uUV.zw); float l = dot(c.rgb, vec3(0.3, 0.59, 0.11)) / max(c.a, 0.004);
  float band = uHi.y * (1.0 - smoothstep(0.0, uHi.z, abs(vUV.x + vUV.y * 0.35 - uHi.x)));
  c.rgb += c.rgb * (uGlow * smoothstep(0.45, 0.9, l) + band * smoothstep(0.3, 0.8, l));
  gl_FragColor = c; }`;
  let PRA = null, UR = null, aPR = -1, armPg = -1, armFail = false, armT = null, armTg = -1, armTa = -1, ARQ = null;
  const ARP = { x: 0, y: 0, w: 0, h: 0, turn: 0, lift: 0 }, ARMS = { draws: 0, tex: 0 };
  function armTex() {
    if (armT && armTg === gen && armTa === ARM_ATLAS.gen) return armT;
    const sm = ARM_ATLAS.small; if (!sm) return null;
    if (armT && armTg === gen) gl.deleteTexture(armT);
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sm); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    armT = t; armTg = gen; armTa = ARM_ATLAS.gen; ARMS.tex++; return t;
  }
  function armProg() {
    if (PRA && armPg === gen) return true; if (armFail) return false;
    try { const sh = (ty, src) => { const o2 = gl.createShader(ty); gl.shaderSource(o2, src); gl.compileShader(o2); if (!gl.getShaderParameter(o2, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o2)); return o2; };
      const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VSR)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FSR)); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
      const u = {}; for (const k of ['uQ', 'uView', 'uP', 'uP2', 'uR', 'uT', 'uUV', 'uHi', 'uGlow', 'uB', 'uB2']) u[k] = gl.getUniformLocation(pr, k);
      gl.useProgram(pr); gl.uniform1i(u.uT, 0); PRA = pr; UR = u; aPR = gl.getAttribLocation(pr, 'aP'); armPg = gen; return true;
    } catch (e) { armFail = true; PRA = null; return false; }
  }
  // v602: (the armour program's warp (a wrap's chest only, arm30Lay) off)
  function armFlat() { gl.uniform4f(UR.uB, 0, 0, 0.3, 0.7); gl.uniform4f(UR.uB2, 0, 0, 0, 0.2); }
  // (laid after the body and face, before the feet; the caller's program is put back after)
  function armLay(D, A, P, yaw, t, fx, fy, fw, fh, nar) {
    const T = armTex(); if (!T || !armProg()) return false;
    if (!ARQ) ARQ = armBuffer();
    const Q = armLayout(D, armPose(D, A, yaw, t, ARP), ARQ); if (!Q) return false;
    gl.useProgram(PRA);
    gl.uniform4f(UR.uView, fx + fw / 2, fy + fh / 2, 2 / fw, 2 / fh); gl.uniform4f(UR.uP, (P.sx || 1) * nar, P.sy || 1, P.lean || 0, P.hop || 0); gl.uniform4f(UR.uP2, P.wob || 0, P.wobPh || 0, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, G2.vb); gl.enableVertexAttribArray(aPR); gl.vertexAttribPointer(aPR, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, G2.ib);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T);
    armFlat();   // v602 (no warp: a test piece)
    const hurt = D.id === 'armour_aegis' && P.face === 'hurt', facet = D.id === 'armour_astraea' && !(typeof st !== 'undefined' && st && st.lowFx), tu = ARP.turn;
    for (let i = 0; i < 3; i++) { const L = Q[i], f = L.src;
      gl.uniform4f(UR.uUV, f[0] / ARM_ATLAS_W, f[1] / ARM_ATLAS_H, f[2] / ARM_ATLAS_W, f[3] / ARM_ATLAS_H);
      gl.uniform4f(UR.uQ, L.x, L.y, L.w, L.h); gl.uniform2f(UR.uR, Math.cos(L.r), Math.sin(L.r));
      gl.uniform1f(UR.uGlow, hurt ? 0.5 : 0);
      if (facet && L.part !== 'chest') gl.uniform3f(UR.uHi, 0.65 + tu * 0.75, Math.min(0.55, Math.abs(tu) * 0.7), 0.16); else gl.uniform3f(UR.uHi, 0, 0, 0.1);
      gl.drawElements(gl.TRIANGLES, G2.n, gl.UNSIGNED_SHORT, 0); ARMS.draws++; }
    if (aPR !== aP) gl.disableVertexAttribArray(aPR);
    gl.useProgram(curP || PR); return true;
  }

  /* ---------- v596 AW: a wraparound outfit (03b2b) ----------
     Three quads from its family's one texture (1024 x 1024, a power of two, mip-mapped; made once a GL context and family,
     kept while the context lasts; v601: at most ARMW_GPU of the thirteen families at once), drawn with the armour's program after the face and inside
     the same whole-pet transform: the chest wrap on the torso (the kit's fit: hem held, the sides rising), then the far cap
     and the near one, each at its own arm's pose this frame (A30Q: the arms' angles, narrowing and offsets as they were
     laid). Plate and crystal catch a band of light on a turn (not with Fewer effects). No texture, picture or object made
     per frame: the pose records and quads are reused.
     v601 (13 families): at most ARMW_GPU textures are kept at once (the least recently drawn let go first, never one drawn
     this frame or the last few: a team shows three families at most); the active team's are put on the GPU ahead
     (warmArm, from 03b2b arm30Preload) so a swap in a fight uploads nothing; each family's own texture size (armTexOf) */
  const ARMW_GPU = 6;
  const A30T = {}, A30S = { draws: 0, tex: 0, live: 0, freed: 0, warm: 0, warp: 0 }, A30Q = { yaw: 0, aL: 0, aR: 0, nwL: 1, nwR: 1, oxL: 0, oyL: 0, oxR: 0, oyR: 0, hideL: false, hideR: false, hideC: false,
    /* v602: the body's motion this frame (arm30Motion) */ t: 0, fL: 0, fR: 0, fxL: null, fxR: null, air: 0, sq: 0 };
  let A30P = null, A30B = null, A30W = null;
  let A30U = 0;
  function arm30Tex(fam) {
    const im = ARM30_ATLAS.img(fam); if (!im) return null; const T0 = A30T[fam];
    if (T0 && T0.g === gen && T0.a === ARM30_ATLAS.of(fam).gen && T0.t) { T0.u = ++A30U; return T0.t; }
    if (T0 && T0.g === gen && T0.t) { gl.deleteTexture(T0.t); T0.t = null; }
    if (T0 && T0.fail === gen) return null;
    // (v601: room for one more: the least recently drawn family's texture goes, if the cap is reached)
    let live = 0, old = null; for (const k in A30T) { const E = A30T[k]; if (E.t && E.g === gen) { live++; if (!old || E.u < old.u) old = E; } }
    if (live >= ARMW_GPU && old && A30U - old.u > 8) { gl.deleteTexture(old.t); old.t = null; old.a = -1; live--; A30S.freed++; }
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); } catch (e) { gl.deleteTexture(t); A30T[fam] = { t: null, g: gen, a: -1, fail: gen }; return null; }
    const TS = armTexOf(fam), pot = im.naturalWidth === TS && im.naturalHeight === TS; if (pot) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, pot ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    A30T[fam] = { t, g: gen, a: ARM30_ATLAS.of(fam).gen, u: ++A30U }; A30S.tex++; A30S.live = live + 1; return t;
  }
  // (v601: a family's texture made ahead of its first drawing, if the GPU is up and its picture loaded; true if one was made now)
  function warmArm(fam) { if (!gl || failed || !ARM30_ATLAS.img(fam)) return false; const T0 = A30T[fam]; if (T0 && T0.t && T0.g === gen && T0.a === ARM30_ATLAS.of(fam).gen) return false;
    const t = arm30Tex(fam); if (t) A30S.warm++; return !!t; }
  function arm30Lay(D, A, P, sw, fx, fy, fw, fh, nar, key) {
    const T = arm30Tex(D.fam); if (!T || !armProg()) return false;
    if (!A30P) { A30P = arm30PoseRec(); A30B = arm30Buffer(); A30W = arm30WrapRec(); }
    // v602: the wrap's motion from the body's this frame (its springs kept by the pet's form), into the pose; the chest warped on the fine grid
    const wr = arm30Motion(key, D, A30Q, A, A30W);
    const Q = arm30Layout(D, arm30PoseMove(arm30Pose(A, A30Q, A30P), wr), A30B); if (!Q) return false;
    gl.useProgram(PRA);
    gl.uniform4f(UR.uView, fx + fw / 2, fy + fh / 2, 2 / fw, 2 / fh); gl.uniform4f(UR.uP, (P.sx || 1) * nar, P.sy || 1, P.lean || 0, P.hop || 0); gl.uniform4f(UR.uP2, P.wob || 0, P.wobPh || 0, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, G2.vb); gl.enableVertexAttribArray(aPR); gl.vertexAttribPointer(aPR, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, G2.ib);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T);
    const S = armTexOf(D.fam);
    // (the chest, then the far cap, then the near one: on a turn the cap on the side turned away is the far one)
    const order = sw > 0 ? [0, 2, 1] : [0, 1, 2];
    for (let j = 0; j < 3; j++) { const L = Q[order[j]]; if (!L.visible) continue; const f = L.uv, ch = L.part === 'chest';
      // v602: (the chest on the fine grid, warped: the hem over each leg, the slide round on a turn, the trail and the flex; the caps flat)
      const G = ch ? G1 : G2; gl.bindBuffer(gl.ARRAY_BUFFER, G.vb); gl.vertexAttribPointer(aPR, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, G.ib);
      if (ch) { gl.uniform4f(UR.uB, wr.hl, wr.hr, wr.ul, wr.ur); gl.uniform4f(UR.uB2, wr.slide, wr.trail, wr.flex, wr.sp); A30S.warp++; } else armFlat();
      gl.uniform4f(UR.uUV, f[0] / S, f[1] / S, f[2] / S, f[3] / S);
      gl.uniform4f(UR.uQ, L.x, L.y, L.w, L.h); gl.uniform2f(UR.uR, Math.cos(L.r), Math.sin(L.r));
      gl.uniform1f(UR.uGlow, 0);
      // v602: (the light by its material: metal's band on a turn, crystal's edge glint; arm30Motion: none with Fewer effects or reduced motion)
      if (wr.hiA > 0.01) gl.uniform3f(UR.uHi, wr.hiX, wr.hiA, wr.hiW); else gl.uniform3f(UR.uHi, 0, 0, 0.1);
      gl.drawElements(gl.TRIANGLES, G.n, gl.UNSIGNED_SHORT, 0); A30S.draws++; }
    if (aPR !== aP) gl.disableVertexAttribArray(aPR);
    gl.useProgram(curP || PR); return true;
  }

  /* ---------- v593 HG: the headgear a pet wears (03b3) ----------
     One quad a pet from one shared texture (the atlas as it is: 2048 x 1024, a power of two, mip-mapped, made once and
     kept; its 24 px gaps keep neighbours from bleeding), drawn with the armour's program after the face (and the armour),
     carried by the same whole-pet transform (squash, lean, hop, wobble: it bobs, jumps, dodges and recoils with the head).
     A Legendary or Mythic piece catches a slow glint now and then (not with Fewer effects or reduced motion). Never a
     texture made per frame: hgTex() makes it once per GL context and atlas */
  let hgT = null, hgTg = -1, hgTa = -1, hgFail = -1; const HGP = { x: 0, y: 0, w: 0, h: 0, ax: 0, ay: 0, top: 0, r: 0 }, HGS = { draws: 0, tex: 0, /* v603 */ tex40: 0, live40: 0, freed: 0, warm: 0 };
  function hgTex() {
    if (hgT && hgTg === gen && hgTa === HG_ATLAS.gen) return hgT;
    const im = HG_ATLAS.img; if (!im || hgFail === gen) return null;
    if (hgT && hgTg === gen) gl.deleteTexture(hgT);
    // (a picture the GPU may not take (a page opened from a file, not a website) is tried once a context, then left: no headgear on the GPU there)
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); } catch (e) { gl.deleteTexture(t); hgT = null; hgFail = gen; return null; }
    const pot = im.naturalWidth === HG_ATLAS_W && im.naturalHeight === HG_ATLAS_H; if (pot) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, pot ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    hgT = t; hgTg = gen; hgTa = HG_ATLAS.gen; HGS.tex++; return t;
  }
  /* v603 HG2: the forty of Headgears II, one texture a family (03b3b HG40_ATLAS: 1024 x 512, a power of two, mip-mapped; its
     half-size PNG fallback too), made once a GL context and family and shared by every pet; at most HG40_GPU at once (the least
     recently drawn let go first, never one drawn in the last few frames: a team shows three at most); the active team's put on
     the GPU ahead (warmHg, from 03b3b hg40Preload) so a swap in a fight uploads nothing */
  const HG40_GPU = 6, HG40T = {}; let HG40U = 0;
  function hg40Tex(fam) {
    const im = HG40_ATLAS.img(fam); if (!im) return null; const T0 = HG40T[fam];
    if (T0 && T0.g === gen && T0.a === HG40_ATLAS.of(fam).gen && T0.t) { T0.u = ++HG40U; return T0.t; }
    if (T0 && T0.g === gen && T0.t) { gl.deleteTexture(T0.t); T0.t = null; }
    if (T0 && T0.fail === gen) return null;
    let live = 0, old = null; for (const k in HG40T) { const E = HG40T[k]; if (E.t && E.g === gen) { live++; if (!old || E.u < old.u) old = E; } }
    if (live >= HG40_GPU && old && HG40U - old.u > 8) { gl.deleteTexture(old.t); old.t = null; old.a = -1; live--; HGS.freed++; }
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); } catch (e) { gl.deleteTexture(t); HG40T[fam] = { t: null, g: gen, a: -1, fail: gen }; return null; }
    const w = im.naturalWidth, h = im.naturalHeight, pot = w > 0 && h > 0 && (w & (w - 1)) === 0 && (h & (h - 1)) === 0; if (pot) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, pot ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    HG40T[fam] = { t, g: gen, a: HG40_ATLAS.of(fam).gen, u: ++HG40U }; HGS.tex++; HGS.tex40++; HGS.live40 = live + 1; return t;
  }
  // (a family's texture made ahead of its first drawing, if the GPU is up and its picture loaded; true if one was made now)
  function warmHg(fam) { if (!gl || failed || typeof HG40_ATLAS === 'undefined' || !HG40_ATLAS.img(fam)) return false; const T0 = HG40T[fam]; if (T0 && T0.t && T0.g === gen && T0.a === HG40_ATLAS.of(fam).gen) return false;
    const t = hg40Tex(fam); if (t) HGS.warm++; return !!t; }
  function hgLay(D, A, P, yaw, t, fx, fy, fw, fh, nar) {
    const T = D.tex ? hg40Tex(D.tex) : hgTex(); if (!T || !armProg()) return false;   // (v603: the forty from their family's texture)
    const Q = hgPose(D, A, yaw, t, P.look ? P.look[1] : 0, HGP); if (!Q) return false;
    gl.useProgram(PRA);
    gl.uniform4f(UR.uView, fx + fw / 2, fy + fh / 2, 2 / fw, 2 / fh); gl.uniform4f(UR.uP, (P.sx || 1) * nar, P.sy || 1, P.lean || 0, P.hop || 0); gl.uniform4f(UR.uP2, P.wob || 0, P.wobPh || 0, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, G2.vb); gl.enableVertexAttribArray(aPR); gl.vertexAttribPointer(aPR, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, G2.ib);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T);
    armFlat();   // v602 (no warp: the headgear)
    const f = D.frame, TW = D.tex ? HG40_TW : HG_ATLAS_W, TH = D.tex ? HG40_TH : HG_ATLAS_H; gl.uniform4f(UR.uUV, f[0] / TW, f[1] / TH, f[2] / TW, f[3] / TH);
    gl.uniform4f(UR.uQ, Q.x, Q.y, Q.w, Q.h); gl.uniform2f(UR.uR, Math.cos(Q.r), Math.sin(Q.r));
    gl.uniform1f(UR.uGlow, P.face === 'hurt' ? 0.25 : 0);
    // (the glint: a soft band crossing a Legendary or Mythic piece every few seconds)
    const sh = D.r >= 4 && !(typeof st !== 'undefined' && st && st.lowFx) && !(HG_RM && HG_RM.matches), ph = sh ? ((t * 0.22 + (D.r === 5 ? 0.5 : 0)) % 1) * 4 - 1.2 : 0;
    if (sh && ph > -0.4 && ph < 1.8) gl.uniform3f(UR.uHi, ph, 0.45, 0.14); else gl.uniform3f(UR.uHi, 0, 0, 0.1);
    gl.drawElements(gl.TRIANGLES, G2.n, gl.UNSIGNED_SHORT, 0); HGS.draws++;
    if (aPR !== aP) gl.disableVertexAttribArray(aPR);
    gl.useProgram(curP || PR); return true;
  }

  /* ---------- the cache: a pet's layers, kept while it is drawn ---------- */
  const CACHE = new Map(), DENS = [2, 3, 4.5, 7], COST = { ema: 0, n: 0, slow: false, by: new Map() };
  // v478b: the real frame rate, from the browser's own frames: a pet's hand-over time alone (the GPU's flush, long on an iPhone
  // even at a steady 60 fps) dropped the new look within seconds (the user's iPhone); the look or the sharpness now steps down
  // only when the game's frames are really slow (under ~42 fps, held for a few seconds)
  // v478c: and not when the frames are merely capped (iOS Low Power Mode holds Safari at a steady 30 fps): a steady beat at ~33 ms
  // (little jitter) is the browser's cap, not the game struggling, and softening the pets there only blurred them (the user's iPhone)
  const FRAME = { ema: 16.7, dev: 0, last: 0, on: false };
  /* v478e: the pets' share of a frame shed when the frames run short (under ~56 fps, not a steady cap), without softening them:
     a pet drawn every frame (o.live: the Tower, the rifts, the room, the town) is painted on the GPU and handed over every
     RATE.r-th frame only, its picture kept (a slot: a plain 2D canvas) and laid down in between, where the frame wants it (its
     place, size, squash and turn are the caller's, this frame's). The GPU's hand-over (the copy out of the GL canvas: on an
     iPhone it waits on the GPU each time) was what cost the frames since v478b, when the old step-down (softer, then the
     2D picture) stopped acting while the frames were above ~42 fps. RATE.r 1 (every frame, as before), 2, 3; the sharpness
     step-down only after that. Back to every frame when the frames have room again (tried less often each time it fails) */
  const RATE = { r: 1, bad: 0, good: 0, back: 4000, used: 0, okFor: 0 };
  function rateTick() {
    if (window.__petRate) { RATE.r = window.__petRate; return; }
    const cap = Math.abs(FRAME.ema - 33.33) < 2 && FRAME.dev < 2.5, live = performance.now() - RATE.used < 600;
    if (!live) { RATE.bad = 0; return; }
    if (FRAME.ema > 17.8 && !cap) { RATE.good = 0; RATE.okFor = 0; if (++RATE.bad > 45 && RATE.r < 3) { RATE.r++; RATE.bad = 0; } }
    else if (FRAME.ema < 16.4) { RATE.bad = Math.max(0, RATE.bad - 2); if (RATE.r > 1 && (RATE.good += FRAME.ema) > RATE.back) { RATE.r--; RATE.good = 0; RATE.back = Math.min(60000, RATE.back * 2); }
      if (RATE.r === 1 && (RATE.okFor += FRAME.ema) > 30000) { RATE.back = 4000; RATE.okFor = 0; } }
    else RATE.bad = Math.max(0, RATE.bad - 1);
  }
  const frameTick = t => { FRAME.n = (FRAME.n || 0) + 1; if (FRAME.last && t - FRAME.last < 250) { const d = t - FRAME.last; FRAME.dev = FRAME.dev * 0.97 + Math.abs(d - FRAME.ema) * 0.03; FRAME.ema = FRAME.ema * 0.97 + d * 0.03; } FRAME.last = t; rateTick(); if (t !== undefined && !frameTick.manual) requestAnimationFrame(frameTick); };
  // (a pet's slot: by the canvas it is drawn into and its layers, the n-th time this frame)
  const SLOTS = new WeakMap(), ALLS = new Set();
  function slotFor(c, E) {
    let M = SLOTS.get(c); if (!M) { M = new Map(); SLOTS.set(c, M); }
    let A = M.get(E); if (!A) { A = { f: -1, n: 0, list: [] }; M.set(E, A); }
    if (A.f !== FRAME.n) { A.f = FRAME.n; A.n = 0; }
    let S = A.list[A.n]; if (!S) { S = { c2: null, g2: null, W: 0, H: 0, box: null, face: '', gen: -1, calls: 0, ph: ALLS.size, used: 0, A, E }; A.list[A.n] = S; ALLS.add(S); }
    A.n++; S.used = performance.now(); return S;
  }
  function pruneSlots() { const now = performance.now(); for (const S of [...ALLS]) if (now - S.used > 3000 || S.E.dead) { if (S.c2) S.c2.width = S.c2.height = 0; ALLS.delete(S); const i = S.A.list.indexOf(S); if (i >= 0) S.A.list[i] = null; } }
  const framesSlow = () => !FRAME.on || (FRAME.ema > 24 && !(Math.abs(FRAME.ema - 33.33) < 2 && FRAME.dev < 2.5) && (RATE.r >= 3 || !(performance.now() - RATE.used < 600)));   // v478e (the slots' shedding first)
  if (typeof requestAnimationFrame === 'function') { FRAME.on = true; requestAnimationFrame(frameTick); }
  let legendOK = true;
  function dispose(E) { E.dead = true; if (!gl) return; const del = L => { if (L && L.t) gl.deleteTexture(L.t); if (L && L.h) gl.deleteTexture(L.h); };   // v477 PP (L.h: a height)
    if (E.L) Object.values(E.L).forEach(del); if (E.feats) E.feats.forEach(del); E.L = null; E.feats = null; }
  // (a pet: its form's layers at about the sharpness it is drawn at; the least used are let go past a few)
  /* v662 (the party's, drawn within the last minute or so, go last) */ const mine = E => typeof PetReady !== 'undefined' && PetReady.own(E.fk) && performance.now() - E.used < 90000 ? 1 : 0;
  function entry(f, ppu, lite, frame, peek) {   // (v602 peek: only a copy already made, none asked for)
    if (!f || !init()) return null;
    if (f.x && f.x.gold && !legendOK) return null;   // (PetGL.legends(false): a Legendary keeps its own drawing)
    // v477 PP: (hq: the better-drawn prototype, its own layers: on only once its program is made)
    const hq = typeof petHQ === 'function' && petHQ(f) && initHQ();
    let fr; const d = DENS.find(v => v >= ppu * 1.05) || DENS[DENS.length - 1], fk = f.__glk || JSON.stringify(f), key = fk + '|' + d + '|' + (lite ? 1 : 0) + '|' + (frame || '') + (hq ? '|hq' : ''), t = performance.now(); fr = frame || '';
    let E = CACHE.get(key);
    if (!E && peek) { for (const E2 of CACHE.values()) if (E2.ready && E2.fk === fk && E2.lite === !!lite && E2.frame === fr && !E2.hq === !hq) { E2.used = t; return E2; } return null; }
    if (!E) {
      // (a sharper copy of the same pet, ready already, is used rather than waiting for this one)
      for (const [, E2] of CACHE) if (E2.ready && E2.fk === fk && E2.lite === !!lite && E2.frame === fr && E2.d >= d && !E2.hq === !hq) { E2.used = t; return E2; }
      E = { form: f, fk, d, lite: !!lite, frame: fr, gen, ready: false, used: t, born: t, hq }; CACHE.set(key, E);
      build(E).catch(() => { E.failed = true; });
      // v602: (past 8, the made ones least recently drawn go first; one still being made is let go only once it has not been asked
      // for in a second: many pets on screen at once (a town, a team of wrapped pets) cut every build short before, and none was ever made)
      if (CACHE.size > 8) { const old = [...CACHE.entries()].filter(([, e]) => e !== E && (e.ready || e.failed || t - e.used > 1000)).sort((a, b) => (mine(a[1]) - mine(b[1])) || (a[1].ready ? 0 : 1) - (b[1].ready ? 0 : 1) || a[1].used - b[1].used); while (CACHE.size > 8 && old.length) { const [k3, e3] = old.shift(); dispose(e3); CACHE.delete(k3); } }
    }
    E.used = t;
    if (!E.ready) {
      // (until it is ready, a blurrier copy already made will do)
      for (const E2 of CACHE.values()) if (E2.ready && E2.fk === fk && E2.lite === !!lite && E2.frame === fr && !E2.hq === !hq) { E2.used = t; return E2; }
      return null;
    }
    return E;
  }

  /* ---------- one frame ---------- */
  const ID = [[1, 0, 0], [0, 1, 0]], ss = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  const place = (px, py, sx, ang, dx, dy, sy) => { const c = Math.cos(ang), s = Math.sin(ang); sy = sy || 1; return [[c * sx, -s * sy, px + dx - (c * sx * px - s * sy * py)], [s * sx, c * sy, py + dy - (s * sx * px + c * sy * py)]]; };
  let curBase = null;
  let layArm = false;   // v477e PP (window.__pglOnly 'arms' | 'base': only the arms, or only the body, for checking how they join)
  function lay(L, o) {
    if (!L) return; const OK = window.__pglOnly; if (OK && (OK === 'arms' ? !layArm : L !== curBase)) return; o = o || {}; const A = o.A || ID, B = o.bend, G = o.fine ? G1 : G2, b0 = L.box, gm = o.grow || 0, b = gm ? [b0[0] - gm, b0[1] - gm, b0[2] + gm * 2, b0[3] + gm * 2] : b0;   // v477b PP (o.grow)
    gl.bindBuffer(gl.ARRAY_BUFFER, G.vb); gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, G.ib);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, L.t);
    gl.uniform4f(U.uBox, b[0], b[1], b[2], b[3]);
    gl.uniform3fv(U.uA0, A[0]); gl.uniform3fv(U.uA1, A[1]); gl.uniform4f(U.uBend, B ? B[0] : 0, B ? B[1] : 0, B ? B[2] : 0, B ? B[3] : 0);
    if (U.uStr2) { const st = o.str; if (st) { gl.uniform4f(U.uStr, st[0], st[1], st[2], st[3]); gl.uniform3f(U.uStr2, st[4], st[4] + 0.6, st[5]); } else gl.uniform3f(U.uStr2, 0, 0, 0); }   // v492 PH (o.str: [shoulder x, y, the arm's way x, y, its cut, the length added])
    gl.uniform1f(U.uWrap, o.wrap || 0); gl.uniform1f(U.uWrapF, o.wrap ? 1 : 0); gl.uniform1f(U.uWhole, o.free ? 0 : 1); gl.uniform1f(U.uAlpha, o.alpha == null ? 1 : o.alpha);
    gl.uniform1f(U.uDark, o.dark || 0); gl.uniform1f(U.uMask, o.mask && curBase ? 1 : 0); gl.uniform1f(U.uGlow, o.glow || 0);
    // v477e PP: (an arm: its shoulder; the joint pass)
    gl.uniform1f(U.uJoint, o.joint ? 1 : 0); gl.uniform1f(U.uJr, o.jr || 0); if (o.jr) { gl.uniform2f(U.uJp, o.jp[0], o.jp[1]); gl.uniform2f(U.uTe, 1.6 / b[2], 1.6 / b[3]); }
    if (U.uJr2) { gl.uniform1f(U.uJr2, o.jr2 || 0); if (o.jr2) gl.uniform4f(U.uJ2, o.j2[0], o.j2[1], o.j2[2], o.j2[3]); }
    // v477 PP: (the hq program: how this layer is painted, its height, its turn (to turn its light with it), its fur)
    if (curP && curP === PH) { const q = o.hq || L.hq || HQ0, a = A[0][0], b2 = A[0][1], c2 = A[1][0], d2 = A[1][1], sc = Math.hypot(a, c2) || 1, fl = q.flow || [0, 0];
      gl.uniform1f(U.uMode, q.mode || 0); gl.uniform1f(U.uS, q.S || 12); gl.uniform1f(U.uLimb, q.limb ? 1 : 0); gl.uniform4f(U.uUVx, b[2] / b0[2], b[3] / b0[3], -gm / b0[2], -gm / b0[3]);
      if (gm) gl.uniform2f(U.uErode, gm * 0.42 / b0[2], gm * 0.42 / b0[3]); (q.mode === 8 ? gl.uniform4f(U.uNR, 1, 0, 0, 1) : gl.uniform4f(U.uNR, a / sc, b2 / sc, c2 / sc, d2 / sc))   /* v477g PP (the joint pass is lit as the body, not turned with the arm) */; gl.uniform4f(U.uFur, q.fur || 0, q.ao || 0, fl[0], fl[1]);
      if (L.h) { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, L.h); gl.uniform2f(U.uHS, L.hs[0], L.hs[1]); gl.uniform2f(U.uTS, L.ts[0], L.ts[1]); } }
    gl.drawElements(gl.TRIANGLES, G.n, gl.UNSIGNED_SHORT, 0);
  }
  const HQ0 = { mode: 0 }, HQF = { mode: 2, fur: 0 }, HQS = { mode: 4 }, HQT = { mode: 6 }, HQG = { mode: 7 }, HQJ = { mode: 8, fur: 1, S: 12 };
  /* the pet drawn into the 2D context c with its feet at c's origin, one unit of its picture k of c's units; c's own
     transform turns, scales and flips it as before. P, its pose (all optional):
       yaw (rad, a little either way), face ('normal' | 'happy' | 'hurt' | 'blink' | { eyes, mouth, brows, cheeks }),
       armL, armR (deg: each arm turned about its shoulder, the right mirrored), footL, footR ([dx, dy] on screen),
       tail (deg), earR (deg), wing (deg), look ([x, y], -1..1), dirt (0..1), t (s), sx, sy, lean (rad), hop (units)
     Returns false when the pet cannot be drawn this way (yet): the caller then draws it as before */
  function draw(c, f, k, P, o) {
    o = o || {};
    if (!c || !f || !(k > 0) || window.__noPetGL || COST.slow) return false;   // (__noPetGL: the old drawing, to compare)
    const m = c.getTransform ? c.getTransform() : null, ppu = k * (m ? Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d), 0.25) : 1);
    // v596 AW: the armour it wears (03b2: o.arm, a definition or null/false for none; otherwise its pet's); a wraparound outfit
    // whose texture has loaded (WR) replaces the pet's own gold breastplate (its layers then from arm30Strip's copy of its form,
    // the plain one until those are made) and, side by side, its gold guards
    const AD = window.__pglOnly ? null : o.arm !== undefined ? o.arm : typeof armOfForm === 'function' ? armOfForm(f) : null;
    // v602 (the user: a strip of the pet's own gold plate showed above the wrap in motion): the plain form's layers (with its plate)
    // are never drawn under a wrap. The stripped copy's layers are asked for as soon as a wrap is worn (while its picture
    // loads too), and the wrap is drawn only once they are made; until then the pet is drawn as it is, its own plate and no
    // wrap (a picture made once for a menu waits instead, o.bake)
    const AW = AD && AD.wrap ? AD : null, fS = AW ? arm30Strip(f) : f, ES = fS !== f ? entry(fS, ppu, o.lite, o.frame) : null;
    const WR = AW && typeof armReady === 'function' && armReady(AW) && (fS === f || ES) ? AW : null;
    if (AW && !WR && o.bake) return false;
    // (the plain layers meanwhile only if they are made already: a pet seen before it put the wrap on; none are made for it now)
    const E = WR && ES ? ES : entry(f, ppu, o.lite, o.frame, !!(AW && fS !== f)) || ES /* v663 (its outfit's picture still loading: the pet without it) */; if (!E) return false;
    // (once the wrap is on, the pet's own layers are made too while the cache has room: taking it off shows the pet at once)
    if (WR && ES && CACHE.size < 8 && !(typeof PETPAINT !== 'undefined' && PETPAINT.on()) /* v662 (painted ones wait until it is taken off: 02b4g keeps them) */) entry(f, ppu, o.lite, o.frame);
    P = P || {}; const C = E.C, L = E.L, t = P.t || 0;
    if (o.probe) { if (P.face && P.face !== 'normal') featFor(E, P.face); return true; }   /* v662 (prep: only whether it could be drawn) */
    if (WR) { A30Q.yaw = clamp(P.yaw || 0, -0.62, 0.62); A30Q.aL = A30Q.aR = A30Q.oxL = A30Q.oyL = A30Q.oxR = A30Q.oyR = 0; A30Q.nwL = A30Q.nwR = 1; A30Q.hideL = ARM30_HIDE.left; A30Q.hideR = ARM30_HIDE.right; A30Q.hideC = ARM30_HIDE.chest;
      // v602: (the body's own motion the wrap follows: the clock, each foot's lift and place, a jump's height, the walk's squash)
      A30Q.t = t; A30Q.air = Math.max(0, P.air || 0); A30Q.sq = P.sq || 0; A30Q.fL = Math.max(0, -((P.footL || [0, 0])[1] || 0)); A30Q.fR = Math.max(0, -((P.footR || [0, 0])[1] || 0)); A30Q.fxL = A30Q.fxR = null; }
    const yaw = clamp(P.yaw || 0, -0.62, 0.62), cw = Math.cos(yaw), sw = Math.sin(yaw), bw = C.bw || 30, nar = 0.88 + 0.12 * Math.abs(cw);
    // the frame: the picture's box with room round it for a raised arm, a beating wing, a hop
    const fb = E.fb, hop = Math.max(0, P.hop || 0), fx = fb[0], fw = fb[2]; let fy = fb[1] - hop, fh = fb[3] + hop;
    if (P.hangTop != null && P.hangTop < fy) { fh += fy - P.hangTop; fy = P.hangTop; }   // v492 PH (room over the head for paws raised to a zip line's grip)
    // v593 HG: the headgear it wears (03b3: o.hg, a design or null/false for none; otherwise its pet's), and room over the head for its tips
    const HD = window.__pglOnly ? null : o.hg !== undefined ? o.hg : typeof hgOfForm === 'function' ? hgOfForm(f) : null, HA = HD ? hgAnchor(E.form, C.sc) : null;
    if (HD) { const tp = hgPlace(HD, HA, HGP).top - 4 - hop; if (tp < fy) { fh += fy - tp; fy = tp; } }
    let W = Math.ceil(fw * ppu), H = Math.ceil(fh * ppu); const big = Math.max(W, H); if (big > 1400) { W = Math.ceil(W * 1400 / big); H = Math.ceil(H * 1400 / big); }
    if (W < 2 || H < 2) return false;
    // (what a frame costs is kept for each size of frame: a big one (a menu's, at a phone's full sharpness) that is slow to
    // hand over is drawn a little softer, step by step, and only if it is still slow at half its sharpness does that size
    // go back to the picture; the small ones, the Tower's and the town's, are left as they are)
    // v510 WG: the size class a frame's cost is kept under, from the pet's own frame (not the room a hop adds over its head) and
    // held steady: a big Legendary (a dragon's three or four pairs) sat on the line between two classes, so as it hopped and
    // its wings beat it crossed back and forth, one class slow and the other not, and its wings swapped every few frames
    // between the GPU's beat and the flat picture's (the user's iPhone: "glitching and flickering")
    const bkf = Math.log2(Math.max(1, Math.ceil(fw * ppu) * Math.ceil(fb[3] * ppu)) / 2e4); if (E.bk == null || Math.abs(bkf - E.bk) > 0.8) E.bk = Math.max(0, Math.round(bkf));
    const bk = E.bk; let CB = COST.by.get(bk); if (!CB) { CB = { ema: 0, n: 0, q: 1, slow: false }; COST.by.set(bk, CB); }
    // v510 WG: (a size class marked slow while an ultimate held the frames down is tried again once they have been smooth a while)
    if (CB.slow && performance.now() - (CB.slowAt || 0) > 12000 && FRAME.ema < 17.5) { CB.slow = false; CB.q = Math.max(CB.q, 0.64); CB.n = 0; }
    E.slowLast = CB.slow && !window.__forcePetGL; if (E.slowLast) return false;
    if (CB.q < 1) { W = Math.max(2, Math.ceil(W * CB.q)); H = Math.max(2, Math.ceil(H * CB.q)); }
    // v478e: a live pet while the frames run short: its last picture again, unless this is its frame to be painted (or its
    // size or face changed); the slots let go a few seconds after their last use
    let SL = null;
    if (o.live && !o.bake) { RATE.used = performance.now(); const rr = Math.max(RATE.r, typeof GQ !== 'undefined' && GQ.ease && GQ.ease() < 0.65 ? 2 : 1); /* v651: every other frame at once while the phone is far behind (each drawing of it is a copy to wait for) */ if (rr > 1) { SL = slotFor(c, E); const fk = faceKey(P.face || 'normal');
        const near = SL.c2 && SL.gen === gen && SL.face === fk && Math.abs(SL.W - W) <= Math.max(2, W * 0.08) && Math.abs(SL.H - H) <= Math.max(2, H * 0.08);
        if (near && (SL.calls++ + SL.ph) % rr !== 0) { const b = SL.box; c.drawImage(SL.c2, 0, 0, SL.W, SL.H, b[0] * k, b[1] * k, b[2] * k, b[3] * k); return true; }
        SL.calls = near ? SL.calls : 1; } else if (ALLS.size) pruneSlots(); }
    if (ALLS.size && (FRAME.n & 63) === 0) pruneSlots();
    if (cv.width < W || cv.height < H) { cv.width = Math.max(cv.width, W); cv.height = Math.max(cv.height, H); }
    // v477 PP: the hq one on its own program, switched back once it is laid down
    if (curP) { U = U0; aP = aP0; curP = null; gl.useProgram(PR); }
    const HQ = !!(E.hq && PH); if (HQ) { U0 = U; aP0 = aP; U = UH; aP = aPH; curP = PH; gl.useProgram(PH); }
    // v477g PP: (the coat's colour, for the arm joint pass where it finds none of the body's own near the outline)
    if (!E.jc) { const h = ((E.form.pal || {}).base || '#C8B8D8'); E.jc = /^#[0-9a-fA-F]{6}$/.test(h) ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255) : [0.8, 0.72, 0.85]; }
    gl.uniform3fv(U.uJc, E.jc);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.viewport(0, cv.height - H, W, H);   // (all of it cleared: a copy of part of it may take in a pixel round its edge)
    gl.uniform4f(U.uView, fx + fw / 2, fy + fh / 2, 2 / fw, 2 / fh);
    const base = L.base; curBase = base;
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, base.t); gl.uniform4f(U.uBase, base.box[0], base.box[1], base.box[2], base.box[3]); gl.uniform2f(U.uErode, 3.5 / base.box[2], 3.5 / base.box[3]);
    gl.uniform4f(U.uP, (P.sx || 1) * nar, P.sy || 1, P.lean || 0, P.hop || 0); gl.uniform4f(U.uP2, P.wob || 0, P.wobPh || 0, 0, 0); gl.uniform1f(U.uYaw, yaw);
    const D = Math.PI / 180;
    // v477 PP: the hq one: the body's height (what faces front is lit by it), its face (no fur on it), its coat's colours,
    // how sharp it is drawn (fine fur fades out when small); a soft contact shadow under each foot and under its middle
    if (HQ) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, base.h || base.t); const hs = base.hs || [0, 0], ts = base.ts || [0.01, 0.01], F2 = C.hqFace || [0, 0, 1, 1];
      gl.uniform2f(U.uHSB, hs[0], hs[1]); gl.uniform2f(U.uTSB, ts[0], ts[1]); gl.uniform4f(U.uBz, base.box[0], base.box[1], base.box[2], base.box[3]); gl.uniform2f(U.uFlowB, 0, (C.top || -80) - 12);
      gl.uniform4f(U.uFace, F2[0], F2[1], F2[2], F2[3]); gl.uniform1f(U.uPx, W / fw); gl.uniform1f(U.uMir, o.mirror ? -1 : 1); gl.uniform3fv(U.uCoat, E.coat); gl.uniform1f(U.uTime, t); gl.uniform1f(U.uMat, E.mat || 0);
      const sxx = (P.sx || 1) * nar, up0 = Math.max(0, P.hop || 0), gnd = 1 - Math.min(1, Math.max(0, P.lift || 0) / 9) /* v662 (in the air its feet darken nothing) */, shd = (cx, rx, ry, a) => lay({ t: base.t, box: [cx - rx, 0.6 - ry, rx * 2, ry * 2] }, { free: true, hq: HQS, alpha: a * gnd });
      shd(0, bw * 0.78 * sxx, 5.5, 0.3 * Math.max(0.3, 1 - up0 / 24));
      if (L.foot && C.footPv) { const lx = -C.footPv[0], zF = 0.32 * bw; [[1, P.footL || [0, 0]], [-1, P.footR || [0, 0]]].forEach(([sd, ft]) => { const x = -sd * lx, xs = (x * cw + zF * sw + ft[0]) * sxx, u = Math.min(0.65, (up0 + Math.max(0, -ft[1])) / 16);
        shd(xs, 15 * (1 - u * 0.5) * sxx, 4.2 * (1 - u * 0.4), 0.55 * (1 - u));
        // v477b PP: (and a small soft one under each toe)
        if (C.footSole) [-7.4, 0, 7.4].forEach(dx2 => shd(xs + (dx2 - 1) * sxx, 3.6 * sxx, 1.6, 0.45 * (1 - u) * (1 - u))); }); } }
    // the aura: a soft glow that breathes and a ring of rays turning slowly round the pet's middle
    if (L.auraGlow || L.auraRing) { const q = 1 + 0.05 * Math.sin(t * 2.1); lay(L.auraGlow, { free: true, A: place(0, C.acy, q, 0, 0, -(P.hop || 0) * 0.6, q), alpha: 0.9 + 0.1 * Math.sin(t * 2.1) });
      lay(L.auraRing, { free: true, A: place(0, C.acy, 1, t * 0.35, 0, -(P.hop || 0) * 0.6), alpha: 0.85 }); }
    // behind the body, in the drawing's own order at every angle: behind the tail (a mane), the wings, the tail, in front of it (ears, horns)
    const zB = -0.38 * bw, card = 0.55 + 0.45 * Math.abs(cw), backA = place(0, 0, card, 0, zB * sw, 0), earBend = [0, C.top + 40, -(P.earR || 0) * D * 0.15, 90];
    // a Legendary: its golden aura, its lights on the far side of their rings, its pairs of wings (behind all of it)
    const LG = C.leg, LS = LG ? LG.sc : 1;
    // the aurora's ribbons: the far ones now, the near ones (only out at its sides) over everything at the end
    // (o.aurora: only where the caller asks for it, in the dungeons and the Rift: 1, or less as it fades; o.mirror: the
    // caller draws the pet flipped, so the aurora is drawn flipped too, and stays as it was whichever way the pet faces)
    const aK = (o.aurora === true ? 1 : +o.aurora || 0) * (0.22 + 0.78 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.3 + 0.9 * Math.sin(t * 0.41) + 2), 1.4));   // v478f: the aurora flickers strongly as a whole (about a fifth to full), never constant (the user)
    const aurora = near => { if (!LG || !LG.aurora || !PA || aK < 0.01) return;
      const sh3 = LG.aurora, hgt = Math.max(60, -fb[1]), mx = fb[2] / 2;
      gl.useProgram(PA); gl.uniform4f(UA.uView, fx + fw / 2, fy + fh / 2, (o.mirror ? -2 : 2) / fw, 2 / fh);   // (the frame is centred on the pet: flipping it about the middle mirrors about the pet) gl.blendFunc(gl.ONE, gl.ONE);
      gl.bindBuffer(gl.ARRAY_BUFFER, G1.vb); gl.enableVertexAttribArray(aPA); gl.vertexAttribPointer(aPA, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, G1.ib);
      const hsh = x => { const v = Math.sin(x * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
      for (let i = 0; i < 10; i++) { if ((i % 3 === 2) !== near) continue;
        const per = 5.5 + hsh(i) * 3.5, q = (t + hsh(i + 9) * per) / per, cyc = Math.floor(q), ph = q - cyc, life = Math.pow(Math.sin(Math.PI * ph), 2), s0 = hsh(i * 13 + cyc * 7.3);
        if (life < 0.01) continue;
        const side = s0 < 0.5 ? -1 : 1, x0 = side * mx * (near ? 0.55 + 0.3 * hsh(s0 + 2) : 0.15 + 0.7 * hsh(s0 + 2)) + Math.sin(t * 0.3 + i) * 6;
        const y0 = 14 - hgt * 0.12 * hsh(s0 + 3) - ph * hgt * 0.14, L = hgt * (0.7 + 0.35 * hsh(s0 + 4)), thr = hsh(s0 + 20) < 0.55, w = thr ? 4.5 + 4.5 * hsh(s0 + 5) : 16 + 16 * hsh(s0 + 5);   // (some fine threads of light, some broad curtains)
        gl.uniform4f(UA.uR0, x0, y0, L, w); gl.uniform4f(UA.uR1, 5 + 10 * hsh(s0 + 6), 3.5 + 4.5 * hsh(s0 + 7), s0 * 9 - t * (0.9 + 0.6 * hsh(s0 + 8)), 2 + 4 * hsh(s0 + 10));
        gl.uniform4f(UA.uR2, 5 + 4 * hsh(s0 + 11), s0 * 5 + t * 1.3, -side * (8 + 22 * hsh(s0 + 12)), 0);
        const o = [sh3[0], sh3[1], sh3[2]], k3 = Math.floor(hsh(s0 + 14) * 3); gl.uniform3fv(UA.uC0, o[k3 % 3]); gl.uniform3fv(UA.uC1, o[(k3 + 1) % 3]); gl.uniform3fv(UA.uC2, o[2]);
        gl.uniform1f(UA.uThr, thr ? 1 : 0); gl.uniform3f(UA.uAT, t, s0 * 10, aK * life * (near ? 0.6 : 0.95) * (thr ? 0.75 : 1));
        gl.drawElements(gl.TRIANGLES, G1.n, gl.UNSIGNED_SHORT, 0); }
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(curP || PR); };   // v477 PP (curP: the hq program)
    if (LG && LG.aura && !o.bare /* v704: only its body and wings, for the glow's outline (20b) */) { const cy = LG.aura.cy, sp = t * 0.7, q = 1 + 0.04 * Math.sin(t * 2.1);
      gl.blendFunc(gl.ONE, gl.ONE); const gq = 1.04 + 0.02 * Math.sin(t * 2.1), ga = 0.75 + 0.2 * Math.sin(t * 2.1);
      lay(L.laRotG, { free: true, A: place(0, cy, gq, sp, 0, 0, gq), alpha: ga }); lay(L.laRingG, { free: true, A: place(0, cy, gq, 0, 0, 0, gq), alpha: ga * 0.8 }); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      lay(L.laRot, { free: true, A: place(0, cy, 1, sp, 0, 0) }); lay(L.laStill, { free: true }); lay(L.laGlow, { free: true, A: place(0, cy, q, 0, 0, 0, q), alpha: 0.85 + 0.15 * Math.sin(t * 2.1) }); lay(L.laRing, { free: true, A: place(0, cy, 1, -sp, 0, 0) }); }
    // its lights: glows added onto what is under them, each trailing a fading tail back along its orbit, so the path reads
    // all the way round; on the far side they pass behind the body (in front of the wings), dimmer, on the near side in front
    const lights = front => { if (!LG || !LG.lights || !L.light || (E.lite && !o.lights)) return;   // (o.lights: a plain drawing's caller draws them unless it asks for these)
      const Lt = LG.lights; gl.blendFunc(gl.ONE, gl.ONE);
      for (let i = 0; i < Lt.n; i++) { const ring = i >= 2 ? 1 : 0, a0 = legLightPhase(i, t), dir = ring ? -1 : 1;
        for (let j = 6; j >= 0; j--) { const Q = legLightAt(a0 - dir * j * 0.11, Lt.cy, Lt.Rr, ring); if (Q[3] !== front) continue;
          const dep = 0.82 + 0.18 * (Q[1] - Lt.cy) / (Lt.Rr * 0.32 + 1e-3) * (ring ? -1 : 1), q = 2.3 * LS * (ring ? 0.78 : 1) * (j ? 0.62 - j * 0.05 : 1) * clamp(dep, 0.75, 1.1);
          lay(L.light, { free: true, A: place(0, 0, q, 0, Q[0] * LS, Q[1] * LS - (P.hop || 0), q), alpha: (j ? 0.32 * (1 - j / 7) : 1) * (front ? 1 : 0.7) });
          if (!j && L.lightCore) { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); lay(L.lightCore, { free: true, A: place(0, 0, q, 0, Q[0] * LS, Q[1] * LS - (P.hop || 0), q), alpha: front ? 1 : 0.85 }); gl.blendFunc(gl.ONE, gl.ONE); } } }
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); };
    if (LG && LG.wings) {
      const B = LG.beat, up = LG.flap[0], down = LG.flap[1], amp0 = P.legAmp == null ? 8 : P.legAmp, fold = Math.min(B[2] > 1.2 ? 0.62 : 0.3, amp0 / 50 * B[2]), amp = amp0 * B[1], ph = (P.legPh == null ? t * 3.2 : P.legPh) * B[0];
      const zW = -0.62 * bw, card2 = 0.5 + 0.5 * Math.abs(cw), mul = (a, b) => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3]], R = a => [Math.cos(a), -Math.sin(a), Math.sin(a), Math.cos(a)];
      LG.wings.forEach((w, i) => {
        // the beat: a quick downstroke and a slower lift (the wave leans), and the wing bending as it goes, its tip
        // trailing behind its root (flex, against the way it moves) and trembling a little at the top of each stroke
        // (the swing stays a smooth wave within the wings' reach, up and down: a fast flight beats wider, never stuck at
        // the ends; a feathered or dragon wing barely closes as it beats, a butterfly's folds right up)
        const x = ph - w.lag, wv = Math.sin(x + 0.3 * Math.sin(x)), dv = Math.cos(x + 0.3 * Math.sin(x)) * (1 + 0.3 * Math.cos(x));
        const a = wv * Math.min(amp, wv >= 0 ? up : down) * w.k, kk = (0.5 + 0.5 * wv) * w.k, sp = 1 - fold * kk, su = 1 - fold * 0.25 * kk;
        const flex = (clamp(-dv * amp * 0.3, -6, 6) + Math.sin(t * 23 + i * 1.7) * 1.2 * (1 - Math.abs(dv) * 0.6)) * w.k;
        [[1, L['lw' + i]], [-1, L['lwR' + i]]].forEach(([sd, tx]) => { if (!tx) return;
          const px = sd * w.pv[0], py = w.pv[1], th = w.th * sd * D, M = mul([card2, 0, 0, 1], mul(R(a * sd * D), mul(R(th), mul([su, 0, 0, sp], R(-th))))), dx = (px * cw + zW * sw) - px;
          const b = tx.box, reach = Math.max(Math.hypot(b[0] - px, b[1] - py), Math.hypot(b[0] + b[2] - px, b[1] - py), Math.hypot(b[0] - px, b[1] + b[3] - py), Math.hypot(b[0] + b[2] - px, b[1] + b[3] - py));
          const wo = { fine: true, bend: [px, py, flex * sd * D, reach], A: [[M[0], M[1], px + dx - (M[0] * px + M[1] * py)], [M[2], M[3], py - (M[2] * px + M[3] * py)]] };
          // v477b PP: (the hq one: the wing's soft glow first, light added)
          if (HQ) { if (!o.bare) lay(tx, Object.assign({}, wo, { grow: 9, alpha: 0.45 + 0.1 * Math.sin(t * 2.1 + i), hq: HQG })); gl.uniform2f(U.uErode, 3.5 / base.box[2], 3.5 / base.box[3]); }
          lay(tx, wo); }); });
    }
    aurora(false);
    lay(L.back, { fine: true, A: backA, bend: earBend });
    if (L.wing && C.wingPv) { const [wx, wy] = C.wingPv, zW = -0.62 * bw, card2 = 0.42 + 0.58 * Math.abs(cw), fl = (P.wing || 0) * D;
      const ws = [[1, L.wing, wx], [-1, L.wingR, -wx]]; if (sw > 0) ws.reverse();
      ws.forEach(([sd, tx, px]) => lay(tx, { fine: true, A: place(px, wy, card2, 0, (px * cw + zW * sw) - px, 0), bend: [px, wy, sd * (fl + sd * (P.wingAs || 0) * D), 70] })); }   // (v610 AB: wingAs, one side flared)
    if (L.tail && C.tp) { const [tx, ty] = C.tp, zT = -0.85 * bw, ax = tx * cw + zT * sw * 0.8; lay(L.tail, { fine: true, A: place(tx, ty, 1, 0, ax - tx, 0), bend: [tx, ty, (P.tail || 0) * D, 40] }); }
    const haloA = C.hqCrown ? {} : { A: place(0, 0, 1, 0.03 * Math.sin(t * 1.3), 0, -Math.sin(t * 1.9) * 2), glow: 0.15 + 0.15 * Math.max(0, Math.sin(t * 3.1)) }; if (L.haloB) lay(L.haloB, haloA);   /* v658 (the halo's far side) */
    lay(L.backPost, { fine: true, A: backA, bend: earBend });
    // arms and shoulder plates: behind the body's outline (the drawing already sets them out from its side), at its sides
    // whatever the turn (the outline does not turn); a raised arm swings out clear of the body; the far side first
    const AJ = [];   // v477e PP (the arms as laid: for the joint pass)
    if (C.armPv && (L.arm || L.paul)) {
      const ax0 = C.armPv[0], ay0 = C.armPv[1], pv = C.paulPv, sides = [[1, -(P.armL || 0) * D, L.arm, L.paul], [-1, -(P.armR || 0) * D, L.armR, L.paulR]]; if (sw > 0) sides.reverse();
      // v477e PP: (a lifted arm moves only a little out and up: its shoulder stays on the body)
      const sh = (sd, a2) => { const lift = ss(0.6, 2.2, Math.abs(a2)); return { nw: 1 - 0.15 * Math.max(0, -sd * sw), out: -sd * 2 * lift, up: -1.5 * lift }; };
      const AS = P.armStr && P.armStr.ext > 0.05 ? P.armStr : null;   // v492 PH (an arm lengthened to reach a zip line's grip: PET_HANG, 02h2; on the fine grid)
      if (WR) sides.forEach(([sd, a2]) => { const q = sh(sd, a2); if (sd > 0) { A30Q.aL = -sd * a2; A30Q.nwL = q.nw; A30Q.oxL = q.out; A30Q.oyL = q.up; } else { A30Q.aR = -sd * a2; A30Q.nwR = q.nw; A30Q.oxR = q.out; A30Q.oyR = q.up; } });   // v596 AW (each cap follows its own arm)
      sides.forEach(([sd, a2, tx]) => { if (!tx) return; const q = sh(sd, a2), A = place(sd * ax0, ay0, q.nw, -sd * a2, q.out, q.up), jp = [sd * ax0, ay0], str = AS ? [sd * ax0, ay0, sd * AS.hv[0], AS.hv[1], AS.cut, AS.ext] : null; layArm = true; lay(tx, { A, jp, jr: C.armJr, str, fine: !!str }); layArm = false; if (L.arm) AJ.push([tx, A, jp, [sd * ax0 + q.out, ay0 + q.up], str]); });
      if (pv) sides.forEach(([sd, a2, , tx]) => { if (!tx || (WR && !(sd > 0 ? A30Q.hideL : A30Q.hideR))) return; const q = sh(sd, a2); /* v596 AW (a gold guard under its cap is left out) */ lay(tx, { A: place(sd * pv[0], pv[1], q.nw, -sd * a2 * 0.18, q.out, q.up * 0.6) }); });
    }
    lights(false);
    const feet = () => { if (L.foot && C.footPv) { const lx = -C.footPv[0], zF = 0.32 * bw, fs = [[1, P.footL || [0, 0]], [-1, P.footR || [0, 0]]]; if (sw > 0) fs.reverse();
      fs.forEach(([sd, ft]) => { const x = -sd * lx, xs = x * cw + zF * sw, fA = place(0, 0, 1, 0, xs - x + ft[0], ft[1]);
        // v477f PP: (the hq one's tentacle feet sway gently)
        if (WR) { if (sd > 0) A30Q.fxL = xs + ft[0]; else A30Q.fxR = xs + ft[0]; }   // v602 (where each foot is: the hem lifts over it)
        lay(sd < 0 ? L.footR : L.foot, C.tentFeet ? { A: fA, fine: true, bend: [x, -9, (Math.sin(t * 2.1 + sd * 1.3) * 0.16 + ft[1] * 0.02) * sd, 16] } : { A: fA });
        // v477b PP: (the hq one: its sole and beans showing as it lifts)
        const so = HQ && (sd < 0 ? L.footSoleR : L.footSole), up = clamp(-ft[1] / 4.5, 0, 1); if (so && up > 0.02) lay(so, { A: fA, alpha: up * 0.95 }); }); } };
    if (C.footUnder) feet();   /* v658 (an octopus's arms come out from under it) */
    // the body; what faces front slides round it with the turn and keeps inside its outline; the dirt on it
    lay(base, AJ.length === 2 ? { fine: true, jr2: C.armJr * 0.8, j2: [AJ[0][3][0], AJ[0][3][1], AJ[1][3][0], AJ[1][3][1]] } : { fine: true });
    if (L.dirt && P.dirt > 0.01) lay(L.dirt, { fine: true, alpha: Math.min(1, P.dirt) });
    // v477e PP: where each arm grows out of the body, the body's outline over it painted out
    if (window.__pglOnly) window.__pglJ = AJ.map(a => a[3]);
    if (C.armJr && window.__pglOnly !== 'arms') AJ.forEach(([tx, A, jp, , str]) => lay(tx, AJ.length === 2 ? { A, joint: true, jp, jr: C.armJr, hq: HQJ, jr2: C.armJr * 0.8, j2: [AJ[0][3][0], AJ[0][3][1], AJ[1][3][0], AJ[1][3][1]], str, fine: !!str } : { A, joint: true, jp, jr: C.armJr, hq: HQJ, str, fine: !!str }));   /* v492 PH (str) */
    if (P.faceWarm && P.faceWarm !== P.face) featFor(E, P.faceWarm);   // v608 AA (a face the caller will want soon, made ahead: the attack face before the first shot)
    const fe = featFor(E, P.face || 'normal') || E.feats.get(faceKey('normal')), lk = P.look || [0, 0];
    gl.uniform1f(U.uYaw, yaw * 0.62); lay(fe, { fine: true, wrap: bw * 1.08, mask: true, A: place(0, 0, 1, 0, 0, lk[1] * 3), hq: HQF }); gl.uniform1f(U.uYaw, yaw);   // v477 PP (hq: HQF)
    /* v661: glints on a crystal pet, each flaring up in its own time (one small picture, added on) */ if (L.twk && C.twk) { gl.blendFunc(gl.ONE, gl.ONE); C.twk.forEach(([gx, gy, gs, ph], i) => { const wr2 = bw * 1.08, an = Math.asin(clamp(gx / wr2, -0.99, 0.99)) + yaw * 0.62; if (Math.abs(an) > 1.45) return; const tw = Math.pow(Math.max(0, Math.sin(t * (0.9 + ph * 0.9) + i * 2.4 + ph * 6)), 6), rr = gs * (1.6 + 3.2 * tw); if (tw > 0.02) lay({ t: L.twk.t, box: [wr2 * Math.sin(an) - rr, gy - rr, rr * 2, rr * 2] }, { alpha: Math.min(1, tw * 1.1) }); }); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
    // v591 AR: the armour it wears (03b2: o.arm, a definition or null/false for none; otherwise the one its pet wears)
    // v596 AW: a wraparound outfit (03b2b: its fit from the pet's own form), or a test piece as before
    if (!WR && AD && !AD.wrap) armLay(AD, armAnchor(E.form, C.sc), P, yaw, t, fx, fy, fw, fh, nar);
    if (HD) hgLay(HD, HA, P, yaw, t, fx, fy, fw, fh, nar);   // v593 HG (on the head, over the face and the armour)
    // the feet on the floor, forward of the middle; the far one first
    if (!C.footUnder) feet();
    // v597: the wraparound outfit after the feet, so its hem laps over their tops (the user: it covers a little of the feet)
    if (WR) arm30Lay(WR, arm30Anchor(f, C.sc), P, sw, fx, fy, fw, fh, nar, f);
    // v477b PP: the hq one's gems twinkling (they slide round with the face)
    if (HQ && C.hqGems) C.hqGems.forEach(([gx, gy, gs], i) => { const wr2 = bw * 1.08, xx = wr2 * Math.sin(Math.asin(clamp(gx / wr2, -0.99, 0.99)) + yaw * 0.62), tw = Math.pow(0.5 + 0.5 * Math.sin(t * 2.3 + i * 2.1), 3), r = 9 * gs * (0.8 + 0.3 * tw);
      lay({ t: base.t, box: [xx + 2.2 * gs - r, gy - 3 * gs - r + (P.look ? P.look[1] * 3 : 0), r * 2, r * 2] }, { hq: HQT, alpha: 0.25 + 0.75 * tw }); });
    // orbs of light round its middle (behind it on the far side), the halo or crown bobbing over its head
    if (L.orb && C.orbit) { const O = C.orbit; for (let i = 0; i < O.n; i++) { const a = t * 1.2 + i * Math.PI * 2 / O.n; lay(L.orb, { free: true, A: place(0, 0, 1, 0, Math.cos(a + yaw) * O.r, O.cy + Math.sin(a) * O.r * 0.5 - (P.hop || 0)), alpha: Math.sin(a) < -0.2 ? 0.55 : 1 }); } }
    lights(true);
    aurora(true);
    // v477d PP: (the hq one's crown sits on its head: no bob)
    if (L.halo) lay(L.halo, C.hqCrown ? { glow: 0.06 * Math.max(0, Math.sin(t * 3.1)) } : { A: place(0, 0, 1, 0.03 * Math.sin(t * 1.3), 0, -Math.sin(t * 1.9) * 2), glow: 0.15 + 0.15 * Math.max(0, Math.sin(t * 3.1)) });
    if (HQ) { U = U0; aP = aP0; curP = null; gl.useProgram(PR); }   // v477 PP
    // laid into the caller's picture where the pet's picture went
    const tg = performance.now();
    if (SL) { if (!SL.c2) { SL.c2 = document.createElement('canvas'); SL.g2 = SL.c2.getContext('2d'); } if (SL.c2.width !== W || SL.c2.height !== H) { SL.c2.width = W; SL.c2.height = H; } else SL.g2.clearRect(0, 0, W, H);
      SL.g2.drawImage(cv, 0, 0, W, H, 0, 0, W, H); SL.W = W; SL.H = H; SL.box = [fx, fy, fw, fh]; SL.face = faceKey(P.face || 'normal'); SL.gen = gen;   // v478e (the picture kept)
      c.drawImage(SL.c2, 0, 0, W, H, fx * k, fy * k, fw * k, fh * k); }
    else c.drawImage(cv, 0, 0, W, H, fx * k, fy * k, fw * k, fh * k);
    if (o.bake) return true;   // v477i PP (a picture made once, 09c: not a frame of play, so not counted in what a frame costs)
    const dt = performance.now() - tg; COST.ema = COST.n ? COST.ema * 0.92 + dt * 0.08 : dt; COST.n++;
    CB.ema = CB.n ? CB.ema * 0.9 + dt * 0.1 : dt; CB.n++;
    if (CB.n > 30 && CB.ema > 3.5 && !window.__forcePetGL && framesSlow()) {   /* v478b: only when the frames themselves are slow */ if (E.hq && typeof petHQSlow !== 'undefined' && !petHQSlow) { petHQSlow = true; CB.n = 0; } /* v477h: too slow: the hq drawing goes first */ else if (CB.q > 0.55) { CB.q *= 0.8; CB.n = 0; } else { CB.slow = true; CB.slowAt = performance.now(); } }
    return true;
  }
  // (whether draw would draw this pet now, its layers made: a caller that draws a Legendary's lights itself otherwise)
  /* v663 (under a wraparound outfit a pet is drawn from its copy without its own gold plate, and only that one is painted: asking after the plain one alone never came true, and the small portraits
     stayed empty: the user) */ const SK = new WeakMap(), keysOf = f => { const K = [f.__glk || JSON.stringify(f)]; const a = typeof armOfForm === 'function' ? armOfForm(f) : null; if (a && a.wrap) { const f2 = arm30Strip(f); if (f2 !== f) { let k = SK.get(f2); if (!k) SK.set(f2, k = f2.__glk || JSON.stringify(f2)); K.push(k); } } return K; };
  const will = (f, lite, frame) => { if (!f || !gl || window.__noPetGL || COST.slow || (f.x && f.x.gold && !legendOK)) return false;
    const fks = keysOf(f), fr = frame || ''; for (const E2 of CACHE.values()) if (E2.ready && fks.includes(E2.fk) && E2.lite === !!lite && E2.frame === fr && !E2.slowLast) return true; return false; };
  // (the frame a pet's picture is drawn in, in its units, once its layers are made: [x, y, w, h])
  const box = (f, lite, frame) => { if (!f || !gl) return null; const fk = f.__glk || JSON.stringify(f), fr = frame || ''; for (const E2 of CACHE.values()) if (E2.ready && E2.fk === fk && E2.lite === !!lite && E2.frame === fr) return E2.fb; return null; };
  // v471 EV: (whether a face of this pet has its own picture made yet: until then draw stands the normal face in; the giant evil
  // Cocopets' baked poses (20zz9) wait for it rather than baking the stand-in)
  const faceReady = (f, fc, lite) => { if (!f || !gl) return false; const fks = keysOf(f), key = faceKey(fc); for (const E2 of CACHE.values()) if (E2.ready && fks.includes(E2.fk) && E2.lite === !!lite && E2.feats && E2.feats.get(key)) return true; return false; };
  // v471 EV: (a pet's layers let go now (their textures given back): the giant evil Cocopets, once their poses are baked; only made
  // layers, so a build in flight is never cut off; drawn again later, it is simply made again)
  const drop = (f, fr, lite) => { if (!f) return 0; const fk = f.__glk || JSON.stringify(f); let n = 0; for (const [k2, E2] of [...CACHE.entries()]) if (E2.fk === fk && E2.ready && (fr === undefined || (E2.frame === (fr || '') && E2.lite === !!lite))) {   /* v477i PP (fr, lite: only that drawing of it) */ dispose(E2); CACHE.delete(k2); n++; } return n; };
  /* v662 is its painting on the way (the caller shows no older drawing meanwhile)? Not when it failed or takes too long */
  const pending = (f, lite) => { if (!f || !gl || window.__noPetGL || COST.slow || (f.x && f.x.gold && !legendOK) || typeof PETPAINT === 'undefined' || !PETPAINT.on()) return false; const fks = keysOf(f), now = performance.now(); let any = false; for (const E of CACHE.values()) if (fks.includes(E.fk)) { if (E.ready) { if (E.slowLast) return false; } else if (!E.failed && now - E.born < 20000) any = true; } return any; };
  /* asked for, not drawn */ const want = (f, ppu) => { try { const c = SCR || (SCR = document.createElement('canvas').getContext('2d')); return draw(c, f, ppu, { t: 0 }, { lite: true, probe: true }); } catch (e) { return false; } }; let SCR = null;
  /* a pet made ready to be drawn at d pixels a unit, with these faces: true once it is, false after ms */
  async function prep(f, d, faces, ms, say) { if (!init()) return false; const c = document.createElement('canvas'); c.width = c.height = 8; const g = c.getContext('2d'), t0 = performance.now(), k = d / 1.06; for (const face of ['normal'].concat(faces || [])) { let ok = false; while (performance.now() - t0 < ms) { try { ok = draw(g, f, k, { t: 0, face }, { lite: true, probe: true }) && (face === 'normal' || faceReady(f, face, true) || faceReady(typeof arm30Strip === 'function' ? arm30Strip(f) : f, face, true)); } catch (e) { return false; } if (ok) break; if (say) say(); await new Promise(r => setTimeout(r, 30)); } if (!ok) return false; } return true; }
  return { pending, prep, want, dens: ppu => DENS.find(v => v >= ppu * 1.05) || DENS[DENS.length - 1], armStats: ARMS /* v591 AR */, arm30Stats: A30S /* v596 AW */, warmArm /* v601 */, warmHg /* v603 */, hgStats: HGS /* v593 HG */, rate: RATE, tick: t => { frameTick.manual = true; frameTick(t); }, cost: COST, legends: on => { legendOK = !!on; }, will, box, draw, faceReady, drop, ready: f => { const E = f && init() ? entry(f, 2, false) : null; return !!E; }, available: () => init(), get cache() { return CACHE; } };
})();
/* v658: a whole pet as one small picture, painted as it is in the room: for the lists, the party's icons and the Switch button, which show
   its drawing until this is ready. One at a time, after the pets on screen; f: its form, vb: the picture's frame, w: pixels across, face; keep: its layers stay */
const PETPIC = { q: [], on: false };
function petPaintPic(f, vb, w, face, keep) { return typeof PETPAINT === 'undefined' || !PETPAINT.on() || window.__noPetGL ? Promise.resolve(null) : new Promise(res => { PETPIC.q.push({ f, vb, w, face, keep, res }); if (!PETPIC.on) { PETPIC.on = true; setTimeout(petPicNext, 30); } }); }
async function petPicNext() { if (typeof PetReady !== 'undefined' && PetReady.busy) { setTimeout(petPicNext, 80); return; } const j = PETPIC.q.shift(); if (!j) { PETPIC.on = false; return; } let out = null; try { const h = Math.max(1, Math.round(j.w * j.vb[3] / j.vb[2])), c = document.createElement('canvas'); c.width = j.w; c.height = h; const g = c.getContext('2d'), k = j.w / j.vb[2], t0 = performance.now(), P = { t: 0, face: j.face || 'normal' };
    while (performance.now() - t0 < 15000) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, j.w, h); g.setTransform(k, 0, 0, k, -j.vb[0] * k, -j.vb[1] * k); let ok = false; try { ok = PetGL.draw(g, j.f, 1, P, { lite: true, bake: true }); } catch (e) { break; } if (ok && P.face !== 'normal' && !PetGL.faceReady(j.f, P.face, true)) ok = false; if (ok) { out = c; break; } await new Promise(r => setTimeout(r, 40)); }
    if (!out) c.width = c.height = 0; if (!j.keep && !PETPIC.q.some(q => q.f === j.f)) { let own = false; try { own = curForm() === j.f || (st.party || []).some(u => { const p = st.others.find(o => o.uid === u); return p && formOf(p) === j.f; }); } catch (e) {} if (!own) PetGL.drop(j.f, '', true); } } catch (e) {} j.res(out); setTimeout(petPicNext, 0); }
