/* ---------- v483 UB: the sleek combat UI ----------
   Two painters for the dungeon and the rifts (20b-game-dungeon.js calls them; 20g-dun-anima.js for the summon button):
   - banners: every banner of 20b's banner() and the stage's opening card, as a slim feathered plate (big), a glass pill (small) or
     a band of night sky (astral), a modern rounded display face for titles with a crisp outline and the accent's glow, a lighter
     face for descriptions; every line measured and fitted (titles scaled or wrapped to two lines, descriptions wrapped to three,
     four at the most, then scaled) inside the safe width at any screen size; a short slide and fade in and out (fade only with
     reduced motion). Each banner is painted once into a picture at the screen's resolution and laid down per frame.
   - widgets: the combat controls' faces (glassy dark discs, element-coloured rims, inner light, the cooldown's radial sweep, the
     stick's ring and thumb, the summon button's gauge) drawn by the GPU in a tiny WebGL context of their own (one small shader,
     compiled at once, no shared state with the big painters) into kept pictures, redrawn only when a button's state changes or
     its cooldown ticks (at most 30 times a second per button, 12 with Fewer effects); glyphs, numbers and labels are crisp
     vector and text on top. Without WebGL (or after a lost context) the same pictures are painted with 2D gradients.
   Per frame the HUD only lays the kept pictures down (as before), plus a ready button's soft pulse (still with Fewer effects or
   reduced motion). SLEEK.stats counts paints (GPU and 2D) and blits for the readout and the tests. */
const SLEEK = (() => {
  const TAU = Math.PI * 2;
  // the faces: SF Pro Rounded on Apple devices (ui-rounded), Fredoka elsewhere (loaded with the page's fonts), then the game's own
  const FT = 'ui-rounded, "SF Pro Rounded", Fredoka, "M PLUS Rounded 1c", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  let FE = 0;   // the fonts' epoch: kept pictures are made again once a face has come in
  try { if (typeof document !== 'undefined' && document.fonts) { document.fonts.addEventListener('loadingdone', () => { FE++; }); for (const f of ['700 20px Fredoka', '600 12px Fredoka', '500 12px Fredoka', '700 12px "M PLUS Rounded 1c"']) document.fonts.load(f).catch(() => {}); } } catch (e) {}
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const DPR = () => (typeof arc !== 'undefined' && arc.dpr) || 1;
  const low = () => typeof st !== 'undefined' && !!st && !!st.lowFx;
  const calm = () => typeof reduceMotion !== 'undefined' && !!reduceMotion;
  const ST = { gl: 0, d2: 0, paints: 0, blits: 0, banners: 0, nums: 0, lost: 0 };
  const font = (w, s) => `${w} ${Math.round(s * 100) / 100}px ${FT}`;
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;

  /* colours */
  const CC = new Map();
  function rgb(c) {
    if (Array.isArray(c)) return c;
    let v = CC.get(c); if (v) return v; v = [1, 0.89, 0.48]; const s = String(c || '').trim(); let m = /^#([0-9a-f]{3,8})$/i.exec(s);
    if (m) { let h = m[1]; if (h.length <= 4) h = h.split('').map(q => q + q).join(''); v = [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255]; }
    else if ((m = /rgba?\(([^)]+)\)/i.exec(s))) { const p = m[1].split(',').map(parseFloat); v = [p[0] / 255, p[1] / 255, p[2] / 255]; }
    if (v.some(q => !(q >= 0))) v = [1, 0.89, 0.48];
    if (CC.size > 300) CC.clear(); CC.set(c, v); return v;
  }
  const css = (v, a) => `rgba(${Math.round(v[0] * 255)},${Math.round(v[1] * 255)},${Math.round(v[2] * 255)},${a == null ? 1 : Math.round(a * 1000) / 1000})`;
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const WH = [1, 1, 1], INK = [0.06, 0.05, 0.14];
  // a colour too dark to read as a glow on the dark glass is lifted
  const lift = v => { const L = 0.3 * v[0] + 0.59 * v[1] + 0.11 * v[2]; return L < 0.42 ? mix(v, WH, (0.42 - L) / 0.58 * 0.9) : v; };

  /* a kept picture laid down with its centre at x, y, its pixels on the screen's */
  function blit(c, p, x, y, a) {
    ST.blits++;
    const M = c.getTransform(), k = M.a;
    if (a != null && a < 1) { const a0 = c.globalAlpha; c.globalAlpha = a0 * a; blit(c, p, x, y); c.globalAlpha = a0; ST.blits--; return; }
    if (M.b || M.c || k !== M.d || !(k >= 1.5)) { c.drawImage(p.cv, x - p.w / 2, y - p.h / 2, p.w, p.h); return; }
    c.drawImage(p.cv, (Math.round((x - p.w / 2) * k + M.e) - M.e) / k, (Math.round((y - p.h / 2) * k + M.f) - M.f) / k, p.w, p.h);
  }

  /* ---------------- the widgets' GPU painter ---------------- */
  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.0,1.0);}';
  const FS = `precision mediump float;
uniform vec2 uRes, uOff; uniform float uK, uR, uKind, uCd, uG; uniform vec3 uCol; uniform vec4 uS;
const float TAU = 6.2831853;
float sat(float x) { return clamp(x, 0.0, 1.0); }
float ringA(float d, float r, float w, float a) { return 1.0 - smoothstep(w * 0.5 - a, w * 0.5 + a, abs(d - r)); }
/* the share of the turn from 12 o'clock, clockwise (0..1), and the signed distance in px to the arc [0, e) (negative inside) */
float turn(vec2 q) { return fract(atan(q.x, -q.y) / TAU + 1.0); }
float arcIn(vec2 q, float d, float e, float a) {
  float f = turn(q), m = (e + 1.0) * 0.5, g = f > m ? f - 1.0 : f;
  float din = min(g, e - f) * TAU * max(d, 1.0);   /* (inside: the nearer of its two edges) */
  return smoothstep(-a, a, din);
}
void main() {
  vec2 q = (gl_FragCoord.xy - uOff - uRes * 0.5) / uK; q.y = -q.y;
  float a = 0.9 / uK, d = length(q); vec4 o = vec4(0.0);
  vec3 acc = uCol;
  if (uKind < 0.5 || uKind > 3.5) {
    /* a button: uS = ready, has the MP, pressed, tier (+); uCd 1 while it cools; kind 4 the summon button, uG its gauge */
    float rdy = uS.x, can = uS.y, prs = uS.z, tier = uS.w;
    float R = uR * (1.0 - 0.05 * prs);
    float sh = (1.0 - smoothstep(R - 6.0, R + 7.0, length(q - vec2(0.0, 3.0)))) * 0.45;
    float hz = max(d - R, 0.0) / (R * 0.3);
    float halo = rdy * exp(-hz * hz) * 0.26 * smoothstep(R - 1.0, R + 1.5, d);
    vec4 bg = vec4(acc * halo, sat(sh * (1.0 - halo) + halo));
    float body = 1.0 - smoothstep(R - a, R + a, d);
    float yv = sat((q.y + R) / (2.0 * R));
    vec3 col = mix(vec3(0.15, 0.13, 0.28), vec3(0.035, 0.03, 0.08), yv);
    float il = exp(-pow(length(q - vec2(0.0, R * 0.66)) / (R * 0.92), 2.0));
    col += acc * il * mix(0.14, 0.95, rdy);
    col = mix(col, acc * 0.58 + col * 0.42, rdy * 0.42 * (1.0 - 0.55 * d / R));
    if (uKind > 3.5) { float bd = exp(-pow(d / (R * 0.62), 2.0)); col = mix(col, mix(acc, vec3(0.93, 0.9, 1.0), 0.62) * mix(0.62, 0.9, rdy), bd * 0.85); }   /* (the summon button: a lit backdrop for the Anima's portrait) */
    float e = length((q - vec2(0.0, -R * 0.52)) / vec2(R * 0.78, R * 0.36));
    col += vec3(1.0) * (1.0 - smoothstep(0.1, 1.0, e)) * mix(0.06, 0.13, rdy);
    float cool = step(0.5, uCd);   /* (cooling: the time still to pass dark, its rim dim; the passed part is laid over each frame, in btn()) */
    col *= 1.0 - 0.34 * cool;
    float rw = uR > 32.0 ? 2.6 : 2.2, rr = R - rw * 0.5 - 0.5;
    float rim = ringA(d, rr, rw, a);
    float lt = sat(0.5 - 0.5 * dot(q / max(d, 0.001), normalize(vec2(0.55, 1.0))));
    vec3 rc = mix(acc * 0.6, mix(acc, vec3(1.0), 0.6), lt);
    vec3 dimc = mix(vec3(0.34, 0.32, 0.46), rc, 0.3);
    rc = mix(dimc, rc, (1.0 - cool) * mix(0.55, 1.0, rdy));
    if (can < 0.5) rc = mix(rc, vec3(0.95, 0.4, 0.5), 0.6);
    col = mix(col, rc, rim);
    float r2 = rr - rw * 0.5 - 2.0;
    float hl = ringA(d, r2, 1.0, a);
    col = mix(col, mix(vec3(1.0), vec3(1.0, 0.85, 0.42), tier), hl * mix(0.09, 0.55, tier));
    if (uKind > 3.5) {   /* the summon gauge: a band of the Anima's colour filling round from the top */
      float gr = R - 6.5, gw = 4.2;
      float band = ringA(d, gr, gw, a);
      float lit = uG >= 0.999 ? 1.0 : uG > 0.0 ? arcIn(q, d, uG, a) : 0.0;
      vec3 gc = mix(acc * 0.9, mix(acc, vec3(1.0), 0.45), lt);
      col = mix(col, mix(vec3(0.2, 0.18, 0.32), gc, lit), band * mix(0.55, 1.0, lit));
      col += acc * exp(-pow((d - gr) / 3.2, 2.0)) * lit * 0.35;
    }
    col += prs * 0.07;
    vec4 fg = vec4(col * body, body);
    o = fg + bg * (1.0 - fg.a);
  } else if (uKind < 1.5) {
    /* the stick: a minimal ring, a faint well inside it, four small marks; uG 1 while a thumb holds it */
    float held = uG;
    float well = (1.0 - smoothstep(uR - a, uR + a, d)) * mix(0.1, 0.34, smoothstep(uR * 0.2, uR, d)) * mix(1.0, 1.25, held);
    float ring = ringA(d, uR - 1.0, 1.8, a);
    float glow = exp(-pow((d - uR + 1.0) / 4.0, 2.0)) * mix(0.18, 0.5, held);
    vec3 rc = mix(vec3(1.0), mix(acc, vec3(1.0), 0.45), held);
    float dots = 0.0;
    for (int i = 0; i < 4; i++) { float an = float(i) * 1.5707963; vec2 c = vec2(cos(an), sin(an)) * (uR - 9.0); dots += 1.0 - smoothstep(1.5 - a, 1.5 + a, length(q - c)); }
    vec4 w = vec4(vec3(0.04, 0.03, 0.1) * well, well);
    vec4 g = vec4(acc * glow, glow * 0.9);
    vec4 r = vec4(rc * (ring * 0.7 + dots * 0.5), ring * 0.7 + dots * 0.5);
    o = r + (g + w * (1.0 - g.a)) * (1.0 - r.a);
  } else if (uKind < 2.5) {
    /* the stick's thumb: a small glowing pearl; uG 1 while held (the element's colour), else a calm lavender */
    float held = uG; float R = uR;
    vec3 base = mix(vec3(0.88, 0.86, 0.98), acc, held);
    float body = 1.0 - smoothstep(R - a, R + a, d);
    vec2 hp = q - vec2(-R * 0.3, -R * 0.36);
    float core = exp(-dot(hp, hp) / (R * R * 0.28));
    vec3 col = mix(base * 0.62, base, sat(1.0 - d / R * 0.8));
    col = mix(col, vec3(1.0), core * 0.85);
    float rim = ringA(d, R - 0.9, 1.4, a);
    col = mix(col, vec3(1.0), rim * 0.75);
    float gz = max(d - R, 0.0) / (R * 0.55);
    float glow = exp(-gz * gz) * mix(0.25, 0.7, held) * smoothstep(R - 1.0, R + 1.0, d);
    float sh = (1.0 - smoothstep(R - 4.0, R + 5.0, length(q - vec2(0.0, 2.5)))) * 0.3 * (1.0 - held);
    vec4 fg = vec4(col * body, body);
    vec4 bg = vec4(base * glow, sat(glow + sh));
    o = fg + bg * (1.0 - fg.a);
  } else {
    /* a ready button's halo, laid on with its pulse */
    float hz = (d - uR - 2.0) / (uR * 0.26);
    float h = exp(-hz * hz) * 0.85 + exp(-pow((d - uR - 1.0) / 1.6, 2.0)) * 0.35;
    o = vec4(mix(acc, vec3(1.0), 0.25) * h, h);
  }
  gl_FragColor = o;
}`;
  let gl = null, gcv = null, prog = null, U = null, buf = null, gFail = false, gLost = false;
  function glInit() {
    gcv = document.createElement('canvas'); gcv.width = 256; gcv.height = 256;
    const o = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false, powerPreference: 'low-power' };
    gl = gcv.getContext('webgl', o) || gcv.getContext('experimental-webgl', o);
    if (!gl) { gFail = true; return; }
    gcv.addEventListener('webglcontextlost', e => { e.preventDefault(); gLost = true; ST.lost++; }, false);
    gcv.addEventListener('webglcontextrestored', () => { try { build(); gLost = false; } catch (e) { gFail = true; } }, false);
    build();
  }
  function build() {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error('SLEEK shader: ' + gl.getShaderInfoLog(o)); return o; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('SLEEK link: ' + gl.getProgramInfoLog(p));
    prog = p; U = {}; for (const n of ['uRes', 'uOff', 'uK', 'uR', 'uKind', 'uCd', 'uG', 'uCol', 'uS']) U[n] = gl.getUniformLocation(p, n);
    buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  }
  function glReady() {
    if (gFail || (typeof window !== 'undefined' && window.__SLEEK_NOGL)) return false;
    if (!gl) { try { glInit(); } catch (e) { gFail = true; gl = null; } }
    return !!gl && !!prog && !gLost && !gl.isContextLost();
  }
  const KIND = { btn: 0, ring: 1, thumb: 2, halo: 3, anima: 4 };
  function glPaint(x, wpx, hpx, P, k) {
    if (gcv.width < wpx || gcv.height < hpx) { gcv.width = Math.max(gcv.width, wpx); gcv.height = Math.max(gcv.height, hpx); }
    const oy = gcv.height - hpx;
    gl.viewport(0, oy, wpx, hpx); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, oy, wpx, hpx); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.SCISSOR_TEST);
    gl.disable(gl.BLEND); gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const c = rgb(P.col), S = P.s || [0, 1, 0, 0];
    gl.uniform2f(U.uRes, wpx, hpx); gl.uniform2f(U.uOff, 0, oy); gl.uniform1f(U.uK, k); gl.uniform1f(U.uR, P.r); gl.uniform1f(U.uKind, KIND[P.kind] || 0);
    gl.uniform1f(U.uCd, P.cd || 0); gl.uniform1f(U.uG, P.g || 0); gl.uniform3f(U.uCol, c[0], c[1], c[2]); gl.uniform4f(U.uS, S[0], S[1], S[2], S[3]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    x.drawImage(gcv, 0, 0, wpx, hpx, 0, 0, wpx, hpx);
  }

  /* the same pictures with 2D gradients (no WebGL, or its context lost) */
  function arcPath(x, cx, cy, r, f0, f1) { x.arc(cx, cy, r, -Math.PI / 2 + f0 * TAU, -Math.PI / 2 + f1 * TAU); }
  function paint2D(x, w, h, P) {
    const cx = w / 2, cy = h / 2, A = rgb(P.col), S = P.s || [0, 1, 0, 0], rdy = S[0], prs = S[2], tier = S[3], kind = P.kind || 'btn';
    if (kind === 'btn' || kind === 'anima') {
      const R = P.r * (1 - 0.05 * prs), cool = (P.cd || 0) > 0.5;
      if (rdy) { const hg = x.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.5); hg.addColorStop(0, css(A, 0.42)); hg.addColorStop(1, css(A, 0)); x.fillStyle = hg; x.fillRect(0, 0, w, h); }
      x.save(); x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 8; x.shadowOffsetY = 3; x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.fillStyle = '#0B0920'; x.fill(); x.restore();
      x.save(); x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.clip();
      const bg = x.createLinearGradient(0, cy - R, 0, cy + R); bg.addColorStop(0, 'rgb(38,33,71)'); bg.addColorStop(1, 'rgb(9,8,20)'); x.fillStyle = bg; x.fillRect(cx - R, cy - R, R * 2, R * 2);
      const ig = x.createRadialGradient(cx, cy + R * 0.66, 0, cx, cy + R * 0.66, R * 1.15); ig.addColorStop(0, css(A, rdy ? 0.85 : 0.15)); ig.addColorStop(1, css(A, 0)); x.fillStyle = ig; x.fillRect(cx - R, cy - R, R * 2, R * 2);
      if (kind === 'anima') { const bd = x.createRadialGradient(cx, cy, 0, cx, cy, R * 0.75); bd.addColorStop(0, css(mix(A, [0.93, 0.9, 1], 0.62), rdy ? 0.85 : 0.6)); bd.addColorStop(1, css(mix(A, [0.93, 0.9, 1], 0.62), 0)); x.fillStyle = bd; x.fillRect(cx - R, cy - R, R * 2, R * 2); }
      x.save(); x.translate(cx, cy - R * 0.52); x.scale(1, 0.46); const sg = x.createRadialGradient(0, 0, 0, 0, 0, R * 0.8); sg.addColorStop(0, `rgba(255,255,255,${rdy ? 0.14 : 0.07})`); sg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = sg; x.beginPath(); x.arc(0, 0, R * 0.8, 0, TAU); x.fill(); x.restore();
      if (cool) { x.fillStyle = 'rgba(0,0,0,.34)'; x.fillRect(cx - R, cy - R, R * 2, R * 2); }
      x.restore();
      const rw = P.r > 32 ? 2.6 : 2.2, rr = R - rw / 2 - 0.5, lit = mix(A, WH, 0.35), dim = mix([0.34, 0.32, 0.46], A, 0.3), noMP = !S[1];
      const rc = v => noMP ? mix(v, [0.95, 0.4, 0.5], 0.6) : v;
      x.lineWidth = rw; x.strokeStyle = css(rc(dim)); x.beginPath(); x.arc(cx, cy, rr, 0, TAU); x.stroke();
      const lg = x.createLinearGradient(cx - R, cy - R, cx + R * 0.6, cy + R); lg.addColorStop(0, css(rc(mix(lit, dim, rdy ? 0 : 0.38)))); lg.addColorStop(1, css(rc(mix(mix(A, [0, 0, 0], 0.35), dim, rdy ? 0 : 0.38))));
      if (!cool) { x.strokeStyle = lg; x.beginPath(); x.arc(cx, cy, rr, 0, TAU); x.stroke(); }
      x.lineWidth = 1; x.strokeStyle = tier ? 'rgba(255,217,107,.6)' : 'rgba(255,255,255,.1)'; x.beginPath(); x.arc(cx, cy, rr - rw / 2 - 2, 0, TAU); x.stroke();
      if (kind === 'anima') { const gr = R - 6.5, gv = P.g || 0; x.lineWidth = 4.2; x.strokeStyle = 'rgba(52,46,82,.75)'; x.beginPath(); x.arc(cx, cy, gr, 0, TAU); x.stroke(); if (gv > 0) { x.strokeStyle = css(mix(A, WH, 0.2)); x.beginPath(); arcPath(x, cx, cy, gr, 0, Math.min(1, gv)); x.stroke(); } }
      if (prs) { x.fillStyle = 'rgba(255,255,255,.07)'; x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.fill(); }
    } else if (kind === 'ring') {
      const R = P.r, held = P.g || 0, wg = x.createRadialGradient(cx, cy, R * 0.2, cx, cy, R); wg.addColorStop(0, 'rgba(10,8,26,.1)'); wg.addColorStop(1, `rgba(10,8,26,${held ? 0.42 : 0.34})`); x.fillStyle = wg; x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.fill();
      x.save(); x.shadowColor = css(A, held ? 0.7 : 0.35); x.shadowBlur = 7; x.lineWidth = 1.8; x.strokeStyle = held ? css(mix(A, WH, 0.45), 0.8) : 'rgba(255,255,255,.7)'; x.beginPath(); x.arc(cx, cy, R - 1, 0, TAU); x.stroke(); x.restore();
      x.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 4; i++) { const an = i * Math.PI / 2; x.beginPath(); x.arc(cx + Math.cos(an) * (R - 9), cy + Math.sin(an) * (R - 9), 1.5, 0, TAU); x.fill(); }
    } else if (kind === 'thumb') {
      const R = P.r, held = P.g || 0, base = mix([0.78, 0.75, 0.92], A, held);
      const gg = x.createRadialGradient(cx, cy, R * 0.8, cx, cy, R * 1.6); gg.addColorStop(0, css(base, held ? 0.6 : 0.25)); gg.addColorStop(1, css(base, 0)); x.fillStyle = gg; x.beginPath(); x.arc(cx, cy, R * 1.6, 0, TAU); x.fill();
      const bg = x.createRadialGradient(cx - R * 0.3, cy - R * 0.36, 1, cx, cy, R); bg.addColorStop(0, '#FFFFFF'); bg.addColorStop(0.45, css(base)); bg.addColorStop(1, css(mix(base, [0, 0, 0], 0.38))); x.fillStyle = bg; x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.fill();
      x.lineWidth = 1.4; x.strokeStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.arc(cx, cy, R - 0.9, 0, TAU); x.stroke();
    } else {
      const R = P.r, hg = x.createRadialGradient(cx, cy, R * 0.85, cx, cy, R * 1.5); hg.addColorStop(0, css(mix(A, WH, 0.25), 0)); hg.addColorStop(0.18, css(mix(A, WH, 0.25), 0.8)); hg.addColorStop(1, css(A, 0)); x.fillStyle = hg; x.fillRect(0, 0, w, h);
    }
  }

  /* kept pictures, a few per button (slot): states that come and go (ready, pressed) are kept; a cooldown's ticks are held to the
     paint rate (a picture changed only by its sweep or its seconds is painted at most every 33 ms, 83 ms with Fewer effects) */
  const SLOTS = new Map();
  function pic(slot, key, w, h, P, over, base) {
    const k = DPR(), kk = key + '|' + k + '|' + FE;
    let S = SLOTS.get(slot); if (!S) SLOTS.set(slot, S = { pics: new Map(), last: null, base: null, t: -1e9 });
    let p = S.pics.get(kk); if (p) { if (S.last !== p) { S.pics.delete(kk); S.pics.set(kk, p); S.last = p; S.base = p.base; } return p; }
    const t = now(); if (base != null && S.last && S.base === base + '|' + k + '|' + FE && t - S.t < (low() ? 83 : 33)) return S.last;
    let cv = null; if (S.pics.size >= 4) { const k0 = S.pics.keys().next().value; cv = S.pics.get(k0).cv; S.pics.delete(k0); }
    if (!cv) cv = document.createElement('canvas');
    const wpx = Math.max(1, Math.ceil(w * k)), hpx = Math.max(1, Math.ceil(h * k)); if (cv.width !== wpx || cv.height !== hpx) { cv.width = wpx; cv.height = hpx; }
    const x = cv.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, wpx, hpx);
    if (P) { let done = false; if (glReady()) { try { glPaint(x, wpx, hpx, P, k); ST.gl++; done = true; } catch (e) { gFail = true; } } if (!done) { x.setTransform(k, 0, 0, k, 0, 0); paint2D(x, wpx / k, hpx / k, P); ST.d2++; } }
    x.setTransform(k, 0, 0, k, 0, 0); if (over) { x.save(); over(x, wpx / k, hpx / k); x.restore(); }
    p = { cv, w: wpx / k, h: hpx / k, base: base != null ? base + '|' + k + '|' + FE : null }; S.pics.set(kk, p); S.last = p; S.base = p.base; S.t = t; ST.paints++;
    return p;
  }

  /* crisp vector glyphs: the game's own icons (GLYPHS, 02d) in white on the glass, their detail lines cut in ink */
  const OWN = {
    dodge: [['s', 'M18.9 7.4A8.6 8.6 0 1 0 20.5 13.9'], ['s', 'M15.2 6.3l3.9 1.1-1 3.9']],
    star: [['f', 'M12 2.6l2.7 6.1 6.6.6-5 4.4 1.5 6.5L12 16.8l-5.8 3.4 1.5-6.5-5-4.4 6.6-.6z']],
    lock: [['f', 'M6.5 11h11a1.5 1.5 0 0 1 1.5 1.5v6A1.5 1.5 0 0 1 17.5 20h-11A1.5 1.5 0 0 1 5 18.5v-6A1.5 1.5 0 0 1 6.5 11z'], ['s', 'M8.5 11V8.2a3.5 3.5 0 0 1 7 0V11']],
    /* v490 JB: the Jump button (20b4j): a hop (an arrow up off the ground), SUPER JUMP (two chevrons over a spring), ZIP (a trolley
       on a cable), ZOOM (streaks into a gate ring) */
    hop: [['s', 'M12 16.5V5.5'], ['s', 'M7.4 10.1L12 5.5l4.6 4.6'], ['s', 'M6.5 20.2h11']],
    hop2: [['s', 'M6.8 10.2L12 5l5.2 5.2'], ['s', 'M6.8 15.2L12 10l5.2 5.2'], ['s', 'M6.5 20.6l2.2-1.5 2.2 1.5 2.2-1.5 2.2 1.5 2.2-1.5']],
    zipl: [['s', 'M2.8 5.2l18.4 7.4'], ['f', 'M12 6.6a2.4 2.4 0 1 1 0 4.8a2.4 2.4 0 1 1 0-4.8z'], ['s', 'M12 11v5.2'], ['s', 'M8.6 16.6h6.8'], ['s', 'M4.5 19.8l3-1.2M9.5 21.2l3-1.2']],
    zoomr: [['s', 'M16.6 6.8a5.2 5.2 0 1 1 0 10.4a5.2 5.2 0 1 1 0-10.4z'], ['f', 'M16.6 10.2a1.8 1.8 0 1 1 0 3.6a1.8 1.8 0 1 1 0-3.6z'], ['s', 'M2.6 9.3h7.6M1.8 12h9.4M2.6 14.7h7.6']],
    dive: [['s', 'M4.2 3.6l9.4 9.4'], ['s', 'M8.6 13.4h5.2V8.2'], ['s', 'M15.4 19.6c2.8.2 5.2-.9 5.2-2.4 0-1.2-1.6-2-3.6-2.2'], ['s', 'M3.4 19.8h8.2'], ['s', 'M6.4 16.8l-1.6-1.4M11.6 16.6l1-1.6']],   /* v526 DB: DIVE BOMB (a dive down and right into the ground, its whirl) */
    trav: [['s', 'M2.8 20.4h6.4'], ['s', 'M14.8 3.6h6.4'], ['s', 'M6 17.4C5.6 10.4 10.4 6.4 17.2 7.2'], ['s', 'M14.2 4.9l3 2.3-2.4 2.9']],   /* (R13 TV) TRAVERSE: an arc from a pad on the floor over to a pad hung upside down */
    /* v697: the elements that had no small sign of their own (the Encore's emblem) */
    el_water: [['f', 'M12 2.8C15.6 7.4 18.4 10.8 18.4 14.6a6.4 6.4 0 0 1-12.8 0C5.6 10.8 8.4 7.4 12 2.8z']], el_earth: [['f', 'M2 19.8L9 6.6l4.2 7 2.4-3.6 6.4 9.8z']], el_light: [['f', 'M12 20.6C5.4 15.8 2.6 12.4 2.6 8.7a4.7 4.7 0 0 1 9.4-1.4 4.7 4.7 0 0 1 9.4 1.4c0 3.7-2.8 7.1-9.4 11.9z']], el_dark: [['f', 'M15.6 2.8a9.4 9.4 0 1 0 5.6 13A8 8 0 0 1 15.6 2.8z']],
    /* v696: the party's Limit Break, by the form it will take: the knot of three threads cut (Midnight Relay), the raven stooping (Requiem of Ravens), the black sun in its crown of blades (Crown of Totality) */
    lim1: [['f', 'M8.29 14.48L15.5 6.98L20.37 4.63L18.02 9.5L10.52 16.71zM5.87 14.08L6.37 13L12 18.63L10.92 19.13zM4.46 19.31L7.78 15.99L9.01 17.22L5.69 20.54zM3.12 20.5a1.38 1.38 0 1 0 2.75 0a1.38 1.38 0 1 0 -2.75 0z'], ['f', 'M13.48 16.71L5.98 9.5L3.63 4.63L8.5 6.98L15.71 14.48zM13.08 19.13L12 18.63L17.63 13L18.13 14.08zM18.31 20.54L14.99 17.22L16.22 15.99L19.54 19.31zM18.12 20.5a1.38 1.38 0 1 0 2.75 0a1.38 1.38 0 1 0 -2.75 0z'], ['f', 'M12 6.5L9.77 3.4L12 0.3L14.23 3.4zM3 14.9L1.2 12.4L3 9.9L4.8 12.4zM21 14.9L19.2 12.4L21 9.9L22.8 12.4z'], ['d', 'M10.3 9.7L8.9 11.1M15.1 14.5L13.7 15.9']],
    lim2: [['f', 'M12 9.4C16.2 7.6 19.6 5.0 23.2 1.4C23.4 4.4 23.2 6.6 22.2 8.0C21.6 8.2 21 8.2 20.6 8.0C20.6 10.2 20.2 11.4 19 12.2C18.6 12.6 18.2 12.8 17.8 12.6C16.8 14.2 14.6 14.6 12 14.6z'], ['f', 'M12 9.4C7.8 7.6 4.4 5.0 0.8 1.4C0.6 4.4 0.8 6.6 1.8 8.0C2.4 8.2 3 8.2 3.4 8.0C3.4 10.2 3.8 11.4 5 12.2C5.4 12.6 5.8 12.8 6.2 12.6C7.2 14.2 9.4 14.6 12 14.6z'], ['f', 'M12 7.4C14.6 8.4 15.6 11 14.8 13.8 14.2 16.2 12.9 18.6 12 22.8 11.1 18.6 9.8 16.2 9.2 13.8 8.4 11 9.4 8.4 12 7.4z'], ['d', 'M9.9 11.6L11.5 13M14.1 11.6L12.5 13']],
    lim3: [['s', 'M7.8 11.2a4.2 4.2 0 1 0 8.4 0a4.2 4.2 0 1 0 -8.4 0z'], ['f', 'M12 4.9L13.8 3.3L12 -0.4L10.2 3.3zM8.12 6.24L8.32 4.05L5.47 2.85L5.95 5.9zM15.88 6.24L18.05 5.9L18.53 2.85L15.68 4.05zM5.84 9.89L4.56 8.19L1.83 9.04L3.98 10.93zM18.16 9.89L20.02 10.93L22.17 9.04L19.44 8.19z'], ['f', 'M18.58 13.53L19.64 14.17L14.97 18.84L14.33 17.78zM17.83 15.69L21.16 19.01L19.81 20.36L16.49 17.03zM19.69 20.39a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0zM9.67 17.78L9.03 18.84L4.36 14.17L5.42 13.53zM7.51 17.03L4.19 20.36L2.84 19.01L6.17 15.69zM1.31 20.39a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0z'], ['f', 'M14.4 11.2L12 12L9.6 11.2L12 10.4zM12 13.6L11.2 11.2L12 8.8L12.8 11.2z']],
    smash: [['s', 'M12 3v10.4'], ['s', 'M7.4 9.2L12 13.8l4.6-4.6'], ['s', 'M5 19.4h14'], ['s', 'M4.6 16.4l-2.4-1.8M19.4 16.4l2.4-1.8M8.2 16.2l-.9-1.5M15.8 16.2l.9-1.5']],   /* v493 SM: SMASH (an arrow driven down into the ground, the impact flying off it) */
  };
  const OWNP = {}, ownSVG = id => (OWN[id] || []).map(([m, d]) => (m === 'f' ? `<path d="${d}" fill="currentColor"/>` : m === 's' ? `<path d="${d}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>` : `<path d="${d}" fill="none" stroke="rgba(40,22,10,.85)" stroke-width="1.4" stroke-linecap="round"/>`)).join(''); /* (v730: the Limits' emblems in the menu) */
  function glyphParts(id) {
    if (OWN[id]) return OWNP[id] || (OWNP[id] = OWN[id].map(([m, d]) => [m, new Path2D(d)]));
    if (typeof GLYPHS === 'undefined') return null;
    const parts = GLYPHS[id] || GLYPHS.orb; if (!parts) return null;
    if (typeof glyphPaths !== 'undefined') { if (!glyphPaths[id]) glyphPaths[id] = parts.map(([m, d]) => [m, new Path2D(d)]); return glyphPaths[id]; }
    return parts.map(([m, d]) => [m, new Path2D(d)]);
  }
  function icon(x, id, cx, cy, size, alpha, glow) {
    const P = glyphParts(id); if (!P) return; const k = size / 24;
    x.save(); x.translate(cx - size / 2, cy - size / 2); x.scale(k, k); x.globalAlpha = alpha == null ? 1 : alpha; x.lineCap = 'round'; x.lineJoin = 'round';
    const lay = sh => { for (const [m, p] of P) { if (m === 'f') { x.fillStyle = '#FFFFFF'; x.fill(p); } else if (m === 's') { x.lineWidth = 2.5; x.strokeStyle = '#FFFFFF'; x.stroke(p); } else if (!sh) { x.lineWidth = 1.6; x.strokeStyle = 'rgba(22,16,44,.92)'; x.stroke(p); } } };
    if (glow) { x.shadowColor = glow; x.shadowBlur = 7 * size / 24 / k; lay(true); x.shadowColor = 'transparent'; x.shadowBlur = 0; }
    else { x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 3 / k; x.shadowOffsetY = 1 / k; lay(true); x.shadowColor = 'transparent'; x.shadowBlur = 0; x.shadowOffsetY = 0; }
    lay(false); x.restore();
  }
  const cdFmt = cd => cd >= 60 ? Math.floor(Math.ceil(cd) / 60) + ':' + String(Math.ceil(cd) % 60).padStart(2, '0') : cd >= 10 ? String(Math.ceil(cd)) : cd.toFixed(1);

  /* the press: a button tapped shows pressed for a moment */
  const PRESS = new Map();
  const press = k => PRESS.set(k, now());
  const pressed = k => { const t = PRESS.get(k); return t != null && now() - t < 140; };

  /* a combat button: b { x, y, r }; o { slot, col, ready, can, tier, cd (seconds left), cdMax, glyph, glyphFn(x, cx, cy, s), kind
     ('btn' | 'anima'), gauge (0..1), pulse (a ready button breathes), dim (alpha), noText } */
  /* the cooldown's moving parts, laid down each frame over the kept face (no repaint while it sweeps): the passed part (a wedge
     of the element's light and its lit rim: two paths), the sweep's edge (a kept fine line of light, turned), the seconds (a
     kept picture per value) */
  const EDGES = new Map(), NUMS = new Map();
  function edgePic(r, col) {
    const k = DPR(), key = r + '|' + col + '|' + k; let p = EDGES.get(key); if (p) return p;
    const w = 6, h = r, cv = document.createElement('canvas'); cv.width = Math.ceil(w * k); cv.height = Math.ceil(h * k); const x = cv.getContext('2d'); x.scale(k, k);
    const A = lift(rgb(col)), gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, css(mix(A, WH, 0.5), 0)); gr.addColorStop(0.08, css(mix(A, WH, 0.5), 0.95)); gr.addColorStop(0.75, css(A, 0.5)); gr.addColorStop(1, css(A, 0));
    x.fillStyle = gr; x.shadowColor = css(A, 0.9); x.shadowBlur = 3; x.fillRect(w / 2 - 0.7, 2.5, 1.4, h - 2.5);
    p = { cv, w, h }; if (EDGES.size > 24) EDGES.clear(); EDGES.set(key, p); return p;
  }
  function numPic(txt, fs) {
    const k = DPR(), key = txt + '|' + fs + '|' + k + '|' + FE; let p = NUMS.get(key); if (p) return p;
    const mc = MC(); mc.font = font(700, fs); const w = Math.ceil(mc.measureText(txt).width + 10), h = Math.ceil(fs * 1.5 + 6), cv = document.createElement('canvas'); cv.width = Math.ceil(w * k); cv.height = Math.ceil(h * k);
    const x = cv.getContext('2d'); x.scale(k, k); x.font = font(700, fs); x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = 'rgba(0,0,0,.8)'; x.shadowBlur = 4; x.fillStyle = '#FFFFFF'; x.fillText(txt, w / 2, h / 2 + fs * 0.04);
    p = { cv, w: cv.width / k, h: cv.height / k }; ST.nums++; NUMS.set(key, p); if (NUMS.size > 96) NUMS.delete(NUMS.keys().next().value); return p;
  }
  /* a combat button: b { x, y, r }; o { slot, col, ready, can, tier, cd (seconds left), cdMax, glyph, glyphFn(x, cx, cy, s, a, glow),
     kind ('btn' | 'anima'), gauge (0..1), pulse (a ready button breathes), dim (alpha), noText }. Its face is a kept GPU picture,
     painted again only when its state changes (ready, the MP, pressed, cooling or not, the gauge's percent) */
  function btn(c, b, o) {
    const r = b.r, kind = o.kind || 'btn', col = o.col || '#FFE37A', rd = o.ready ? 1 : 0, can = o.can === false ? 0 : 1, prs = pressed(o.slot) ? 1 : 0, tier = o.tier ? 1 : 0;
    const f = o.cd > 0.05 && o.cdMax > 0 ? Math.min(1, o.cd / o.cdMax) : 0, cool = f > 0 ? 1 : 0, num = cool && !o.noText;
    const gq = kind === 'anima' ? Math.round(clamp01(o.gauge || 0) * 100) / 100 : 0;
    const key = [kind, r, col, rd, can, prs, tier, o.glyph || '', gq, cool, num ? 1 : 0].join('|');
    const S = Math.ceil(r * 2 + Math.max(14, r * 0.9));
    const p = pic(o.slot, key, S, S, { kind, r, col, s: [rd, can, prs, tier], cd: cool, g: gq }, (x, w, h) => {
      const cx = w / 2, cy = h / 2 - (kind === 'btn' ? (r > 32 ? 2 : 1) : 0), A = lift(rgb(col));
      if (o.glyph || o.glyphFn) { const al = num ? 0.2 : cool ? 0.45 : rd ? 1 : 0.55, glow = rd && !cool ? css(A, 0.9) : null; if (o.glyphFn) o.glyphFn(x, cx, cy, r, al, glow); else icon(x, o.glyph, cx, cy, r * (kind === 'btn' ? 0.92 : 0.8) * (o.glyph.slice(0, 3) === 'lim' ? 1.32 : 1), al, glow); }
    }, kind === 'anima' ? key.replace('|' + gq + '|', '|g|') : null);   /* (a filling gauge: painted at most every 33 ms) */
    if (o.pulse && rd && !prs && !cool) { const still = low() || calm(), a = still ? 0.5 : 0.28 + 0.34 * (0.5 + 0.5 * Math.sin(now() / 1000 * 3.4)); const hp = pic('halo', ['halo', r, col].join('|'), r * 3.4, r * 3.4, { kind: 'halo', r, col }); c.save(); c.globalCompositeOperation = 'lighter'; blit(c, hp, b.x, b.y, a); c.restore(); }
    blit(c, p, b.x, b.y, o.dim);
    if (cool) {
      const a0 = -Math.PI / 2 + f * TAU, R = r * (1 - 0.05 * prs), al = o.dim == null ? 1 : o.dim;
      if (f < 0.999) { const A = rgb(col), rw = r > 32 ? 2.6 : 2.2, rr = R - rw / 2 - 0.5, a1 = -Math.PI / 2 + TAU, L = can ? mix(lift(A), WH, 0.3) : mix(mix(A, WH, 0.3), [0.95, 0.4, 0.5], 0.6);
        c.save(); c.globalAlpha *= al; c.beginPath(); c.moveTo(b.x, b.y); c.arc(b.x, b.y, rr - rw / 2, a0, a1); c.closePath(); c.fillStyle = css(A, 0.2); c.fill();
        c.beginPath(); c.arc(b.x, b.y, rr, a0, a1); c.lineWidth = rw; c.strokeStyle = css(L); c.stroke(); c.restore(); }
      const ep = edgePic(R, col); c.save(); c.globalAlpha *= al; c.translate(b.x, b.y); c.rotate(a0 + Math.PI / 2); c.drawImage(ep.cv, -ep.w / 2, -R, ep.w, ep.h * 0.78); c.restore(); ST.blits++;
      if (num) { const t = cdFmt(o.cd); blit(c, numPic(t, Math.round(r * (t.length > 3 ? 0.4 : 0.46) * 2) / 2), b.x, b.y - (r > 32 ? 1 : 0), al); }
    }
    return p;
  }

  /* v696: a gauge round a button (the user: "the same stylistic design as the other icon, the sleek contemporary design"): a fine rim of the same glass a breath outside it, filled from twelve o'clock with one smooth line of light,
     a hair's breadth between its tenths, a point of light at its head. o { slot, v 0..1, n (parts), col, dim }. A kept picture, as the button's face is */
  function gauge(c, b, o) {
    const r = b.r, v = Math.round(clamp01(o.v) * 200) / 200, n = o.n || 10, col = o.col || '#FFC04D', R = r + 5.4, S = Math.ceil(r * 2 + 40);
    const p = pic(o.slot || 'gauge', ['gauge', r, v, n, col].join('|'), S, S, null, (x, w, h) => { const cx = w / 2, cy = h / 2, A = rgb(col), a0 = -Math.PI / 2, a1 = a0 + v * TAU, ring = (rr, lw, st, f0, f1) => { x.lineWidth = lw; x.strokeStyle = st; x.beginPath(); x.arc(cx, cy, rr, f0 == null ? 0 : f0, f1 == null ? TAU : f1); x.stroke(); };
      x.lineCap = 'round'; x.save(); x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 5; x.shadowOffsetY = 1.5; ring(R, 3.4, 'rgba(16,12,36,.62)'); x.restore();
      const tg = x.createLinearGradient(cx - R, cy - R, cx + R * 0.6, cy + R); tg.addColorStop(0, 'rgba(226,218,255,.40)'); tg.addColorStop(1, 'rgba(120,108,168,.20)'); ring(R, 2.4, tg);
      if (v > 0.001) { const lg = x.createLinearGradient(cx - R, cy - R, cx + R * 0.6, cy + R); lg.addColorStop(0, css(mix(A, WH, 0.62))); lg.addColorStop(0.55, css(A)); lg.addColorStop(1, css(mix(A, [0.75, 0.32, 0.10], 0.35)));
        x.save(); x.shadowColor = css(A, 0.85); x.shadowBlur = 7; ring(R, 3.2, lg, a0, a1); x.restore(); ring(R + 0.75, 0.8, 'rgba(255,255,255,.55)', a0, a1); }
      x.save(); x.globalCompositeOperation = 'destination-out'; x.lineCap = 'butt'; x.lineWidth = 1.3; for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, ca = Math.cos(a), sa = Math.sin(a); x.beginPath(); x.moveTo(cx + ca * (R - 2.6), cy + sa * (R - 2.6)); x.lineTo(cx + ca * (R + 2.6), cy + sa * (R + 2.6)); x.stroke(); } x.restore();
      if (v > 0.001 && v < 0.999) { const hx = cx + Math.cos(a1) * R, hy = cy + Math.sin(a1) * R; x.save(); x.shadowColor = css(mix(A, WH, 0.3)); x.shadowBlur = 8; x.fillStyle = '#FFFFFF'; x.beginPath(); x.arc(hx, hy, 2.5, 0, TAU); x.fill(); x.fill(); x.restore(); }
    }, ['gauge', r, n, col].join('|'));
    blit(c, p, b.x, b.y, o.dim); return R;
  }

  /* a label under a button: parts [[text, colour], ...] in the clean face, a soft shadow for any floor */
  const LABELS = new Map();
  function label(c, parts, x, y, o) {
    o = o || {}; const fs = o.size || 9.5, wt = o.weight || 700, k = DPR(), key = parts.map(p => p[0] + '~' + p[1]).join('|') + '|' + fs + '|' + wt + '|' + k + '|' + FE + (o.soft ? '|s' : '');
    let p = LABELS.get(key);
    if (!p) {
      const mc = MC(); mc.font = font(wt, fs); const ws = parts.map(q => mc.measureText(q[0]).width), tw = ws.reduce((a, b) => a + b, 0);
      const w = Math.ceil(tw + 10), h = Math.ceil(fs * 1.6 + 6), cv = document.createElement('canvas'); cv.width = Math.ceil(w * k); cv.height = Math.ceil(h * k);
      const x = cv.getContext('2d'); x.scale(k, k); x.font = font(wt, fs); x.textBaseline = 'middle'; x.textAlign = 'left'; x.lineJoin = 'round';
      let X0 = (w - tw) / 2; const Y = h / 2 + 0.5;
      x.lineWidth = o.soft ? 1.4 : 2.6; x.strokeStyle = o.soft ? 'rgba(8,6,20,.38)' : 'rgba(8,6,20,.62)'; let X = X0; parts.forEach((q, i) => { x.strokeText(q[0], X, Y); X += ws[i]; });   /* (o.soft, v709: on glass, a breath of shade is enough) */
      x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 3; X = X0; parts.forEach((q, i) => { x.fillStyle = q[1]; x.fillText(q[0], X, Y); X += ws[i]; });
      p = { cv, w: cv.width / k, h: cv.height / k }; LABELS.set(key, p); if (LABELS.size > 80) LABELS.delete(LABELS.keys().next().value);
    }
    if (o.align) x += (o.align === 'right' ? -1 : 1) * (p.w / 2 - 5);   /* (v709: x its end or its beginning) */ const a0 = c.globalAlpha; if (o.alpha != null) c.globalAlpha = a0 * o.alpha; blit(c, p, x, y); c.globalAlpha = a0;
  }

  /* the move stick: its ring at (bx, by), its thumb at (kx, ky) */
  function stick(c, bx, by, R, kx, ky, held, col, alpha) {
    const a0 = c.globalAlpha; c.globalAlpha = a0 * (alpha == null ? 1 : alpha);
    const ring = pic('stk', ['ring', R, held ? col : '-'].join('|'), R * 2 + 24, R * 2 + 24, { kind: 'ring', r: R, col: held ? col : '#C9C0E8', g: held ? 1 : 0 });
    blit(c, ring, bx, by);
    const TR = 19, th = pic('thumb', ['thumb', TR, held ? col : '-'].join('|'), TR * 4, TR * 4, { kind: 'thumb', r: TR, col: held ? col : '#C9C0E8', g: held ? 1 : 0 });
    c.globalAlpha = a0 * Math.min(1, (alpha == null ? 1 : alpha) * 1.35); blit(c, th, kx, ky); c.globalAlpha = a0;
  }

  /* a small square chip of the status row (a power stone): glass, its colour's rim, its glyph, a count */
  function chip(c, x, y, s, col, glyph, n) {
    const p = pic('chip|' + glyph, ['chip', s, col, glyph, n || 0].join('|'), s + 6, s + 6, null, (x2, w, h) => {
      const A = rgb(col), r = 7, x0 = 3, y0 = 3; x2.save(); x2.shadowColor = 'rgba(0,0,0,.4)'; x2.shadowBlur = 4; x2.shadowOffsetY = 1.5;
      const rr = () => { x2.beginPath(); x2.moveTo(x0 + r, y0); x2.arcTo(x0 + s, y0, x0 + s, y0 + s, r); x2.arcTo(x0 + s, y0 + s, x0, y0 + s, r); x2.arcTo(x0, y0 + s, x0, y0, r); x2.arcTo(x0, y0, x0 + s, y0, r); x2.closePath(); };
      const gr = x2.createLinearGradient(0, y0, 0, y0 + s); gr.addColorStop(0, 'rgba(40,34,74,.9)'); gr.addColorStop(1, 'rgba(10,8,24,.9)'); x2.fillStyle = gr; rr(); x2.fill(); x2.restore();
      const ig = x2.createRadialGradient(x0 + s / 2, y0 + s, 0, x0 + s / 2, y0 + s, s); ig.addColorStop(0, css(A, 0.4)); ig.addColorStop(1, css(A, 0)); x2.fillStyle = ig; rr(); x2.fill();
      x2.lineWidth = 1.4; x2.strokeStyle = css(lift(A), 0.9); rr(); x2.stroke();
      icon(x2, glyph, x0 + s / 2, y0 + s / 2, s * 0.62, 1, css(lift(A), 0.8));
      if (n > 1) { x2.font = font(700, 8); x2.textAlign = 'right'; x2.textBaseline = 'alphabetic'; x2.lineWidth = 2.4; x2.strokeStyle = 'rgba(8,6,20,.8)'; x2.strokeText('×' + n, x0 + s - 1.5, y0 + s - 2); x2.fillStyle = css(mix(A, WH, 0.4)); x2.fillText('×' + n, x0 + s - 1.5, y0 + s - 2); }
    });
    blit(c, p, x + s / 2, y + s / 2);
  }

  /* ---------------- banners ---------------- */
  const MC = () => { if (!MC.x) MC.x = document.createElement('canvas').getContext('2d'); return MC.x; };
  const KICKS = { CURSE: 1, BOON: 1, BLESSING: 1, 'NEW MONSTER': 1, TIP: 1, HAZARD: 1, BANE: 1, RULE: 1, BOSS: 1, WARNING: 1 };
  /* a banner's parts: a title of the shape "KIND: Name" gives its kind as the kicker over the name */
  function parts(b) {
    let title = String(b.s == null ? '' : b.s), kicker = b.kicker || '';
    const m = !kicker && /^([A-Za-z][A-Za-z '.-]{1,15}):\s+(.+)$/.exec(title);
    if (m && (KICKS[m[1].toUpperCase()] || m[1].length <= 12)) { kicker = m[1].toUpperCase(); title = m[2]; }
    const subs = b.subs || (b.sub ? [[String(b.sub), null]] : []);
    // the accents by kind: a hazard amber (its kicker HAZARD), a boss red under gold; the rest keep the caller's colour (curses
    // violet, boons teal, new monsters pink, the stage card its land's accent)
    let col = b.color || '#FFE37A', col2 = null;
    if (b.kind === 'hazard') { col = '#FFB347'; if (!kicker) kicker = 'HAZARD'; }
    else if (b.kind === 'boss') { col = '#FF6A4D'; col2 = '#FFD36A'; }
    return { title, kicker, subs, col, col2, big: !!b.big, astral: !!b.astral, intro: !!b.intro, bare: b.kind === 'pop' };   /* (v483b: 'pop', a quick cheer such as a combo or a perfect dodge: just the text, no plate) */
  }
  // the room for text (the hard rule: nothing ever reaches past it)
  const safe = W => { const M = Math.max(10, Math.round(W * 0.035)); return { M, TW: Math.max(60, W - 2 * M - 20) }; };
  function wrap(x, s, TW) {
    const ws = s.split(/\s+/).filter(Boolean), out = []; let cur = '';
    for (const w of ws) { const t = cur ? cur + ' ' + w : w; if (!cur || x.measureText(t).width <= TW) cur = t; else { out.push(cur); cur = w; } }
    if (cur) out.push(cur); return out;
  }
  function fitTitle(x, s, fs0, TW) {
    x.font = font(800, fs0); const w1 = x.measureText(s).width;
    if (w1 <= TW) return { lines: [s], fs: fs0 };
    const k1 = TW / w1, ws = s.split(' ');
    if (k1 >= 0.8 || ws.length < 2) return { lines: [s], fs: fs0 * k1 };
    let best = null; for (let i = 1; i < ws.length; i++) { const a = ws.slice(0, i).join(' '), b = ws.slice(i).join(' '), m = Math.max(x.measureText(a).width, x.measureText(b).width); if (!best || m < best.m) best = { a, b, m }; }
    const k2 = Math.min(1, TW / best.m);
    return k2 > k1 * 1.12 ? { lines: [best.a, best.b], fs: fs0 * k2 } : { lines: [s], fs: fs0 * k1 };
  }
  function tracked(x, s, tr) { let w = 0; for (const ch of s) w += x.measureText(ch).width + tr; return Math.max(0, w - tr); }
  /* the layout of a banner at a screen width: the lines, their sizes, the picture's size; every line's drawn width is kept
     (lw) so a test can check it against the room (TW) */
  function layout(B, W) {
    const x = MC(), { M, TW } = safe(W), big = B.big || B.astral, L = { B, W, M, TW, rows: [] };
    let y = big ? 14 : 9;
    if (B.astral) y += 10;
    if (B.kicker) { let ks = big ? 10.5 : 9, tr = big ? 2.4 : 1.8; x.font = font(700, ks); let kw = tracked(x, B.kicker, tr); const room = TW - 52; if (kw > room) { const k = room / kw; ks *= k; tr *= k; x.font = font(700, ks); kw = tracked(x, B.kicker, tr); } L.rows.push({ t: 'k', s: B.kicker, fs: ks, tr, y: y + ks * 0.55, w: kw }); y += ks + (big ? 6 : 4); }
    const fs0 = B.intro ? 26 : B.astral ? 27 : big ? 26 : B.bare ? 23 : 18.5, T = fitTitle(x, B.title, fs0, TW); x.font = font(800, T.fs);
    T.lines.forEach((s, i) => { const w = x.measureText(s).width; L.rows.push({ t: 'T', s, fs: T.fs, y: y + T.fs * 0.56, w, sx: w > TW ? TW / w : 1 }); y += T.fs * (i < T.lines.length - 1 ? 1.04 : 1.0); });
    const subs = B.subs.filter(q => q && q[0]);
    if (subs.length) {
      y += big ? 6 : 4;
      /* (up to three lines, the face shrinking to 10 px; a very long one (a monster's whole tip on a 320 px screen) up to five, to
         8.5 px at the least; past that it keeps wrapping: every line always inside the room) */
      let sf = big ? 12.5 : B.bare ? 13.5 : 11.5, lines = null; const sw = B.bare ? 700 : 600;   /* (a bare cheer's line bolder, like the old one) */
      const run = (lim, min) => { for (;;) { x.font = font(sw, sf); lines = []; subs.forEach(q => wrap(x, q[0], TW).forEach(l => lines.push([l, q[1]]))); if (lines.length <= lim || sf <= min + 0.01) return lines.length <= lim; sf -= 0.5; } };
      if (!run(3, 10)) run(5, 8.5);
      x.font = font(sw, sf);
      lines.forEach(([s, col]) => { const w = x.measureText(s).width; L.rows.push({ t: 's', s, col, fs: sf, wt: sw, y: y + sf * 0.62, w, sx: w > TW ? TW / w : 1 }); y += sf * 1.32; });
    }
    y += big ? 13 : 9; if (B.astral) y += 10;
    L.h = Math.ceil(y);
    let cw = 0; for (const r of L.rows) cw = Math.max(cw, Math.min(TW, r.w * (r.sx || 1)) + (r.t === 'k' ? 52 : 0));
    L.cw = cw; L.pw = big ? W : Math.min(W - 2 * M, Math.ceil(cw + 36));
    return L;
  }
  function paintBanner(L) {
    const B = L.B, W = L.W, k = DPR(), A = rgb(B.col), big = B.big || B.astral, pw = L.pw, h = L.h, AL = B.col2 ? lift(rgb(B.col2)) : lift(A);   /* (AL: the streaks' and the kicker's colour) */
    const cv = document.createElement('canvas'); cv.width = Math.ceil(pw * k); cv.height = Math.ceil(h * k);
    const x = cv.getContext('2d'); x.scale(k, k); const cx = pw / 2;
    if (B.bare) { /* just the text (an outline keeps it readable on any floor) */ }
    else if (B.astral) {   // a band of night sky, no hard edges, two streaks of the accent
      const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(8,5,26,0)'); gr.addColorStop(0.28, 'rgba(8,5,26,.38)'); gr.addColorStop(0.72, 'rgba(8,5,26,.38)'); gr.addColorStop(1, 'rgba(8,5,26,0)'); x.fillStyle = gr; x.fillRect(0, 0, pw, h);
      for (const ly of [12, h - 12]) streak(x, pw, ly, AL, 1);
    } else if (big) {   // a slim plate across the screen, its ends feathered, light streaks along its edges
      const gr = x.createLinearGradient(0, 0, pw, 0); gr.addColorStop(0, 'rgba(10,8,26,0)'); gr.addColorStop(0.16, 'rgba(10,8,26,.8)'); gr.addColorStop(0.84, 'rgba(10,8,26,.8)'); gr.addColorStop(1, 'rgba(10,8,26,0)'); x.fillStyle = gr; x.fillRect(0, 2, pw, h - 4);
      const tg = x.createLinearGradient(0, 2, 0, h - 2); tg.addColorStop(0, css(A, 0.2)); tg.addColorStop(0.45, css(A, 0)); tg.addColorStop(1, css(A, 0.08)); x.globalCompositeOperation = 'source-atop'; x.fillStyle = tg; x.fillRect(0, 2, pw, h - 4); x.globalCompositeOperation = 'source-over';
      streak(x, pw, 2, AL, 1); streak(x, pw, h - 2, AL, 0.55);
    } else {   // a glass pill
      const rr = Math.min(14, h / 2), x0 = 0.5, y0 = 0.5, w0 = pw - 1, h0 = h - 1;
      const path = () => { x.beginPath(); x.moveTo(x0 + rr, y0); x.arcTo(x0 + w0, y0, x0 + w0, y0 + h0, rr); x.arcTo(x0 + w0, y0 + h0, x0, y0 + h0, rr); x.arcTo(x0, y0 + h0, x0, y0, rr); x.arcTo(x0, y0, x0 + w0, y0, rr); x.closePath(); };
      const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(30,25,58,.88)'); gr.addColorStop(1, 'rgba(10,8,24,.88)'); x.fillStyle = gr; path(); x.fill();
      const ig = x.createRadialGradient(cx, h * 1.1, 0, cx, h * 1.1, pw * 0.55); ig.addColorStop(0, css(A, 0.22)); ig.addColorStop(1, css(A, 0)); x.fillStyle = ig; path(); x.fill();
      x.lineWidth = 1; x.strokeStyle = 'rgba(255,255,255,.1)'; path(); x.stroke();
      streak(x, pw, 1.2, AL, 0.9, rr);
    }
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    for (const r of L.rows) {
      x.save(); x.translate(cx, r.y); if (r.sx && r.sx < 1) x.scale(r.sx, r.sx);
      if (r.t === 'k') {   // the kicker: tracked caps in the accent, a short line each side
        x.font = font(700, r.fs); const kc = mix(AL, WH, 0.25); let X = -r.w / 2; x.textAlign = 'left'; x.shadowColor = css(A, 0.6); x.shadowBlur = 6; x.fillStyle = css(kc);
        for (const ch of r.s) { x.fillText(ch, X, 0); X += x.measureText(ch).width + r.tr; }
        x.shadowBlur = 0; for (const sd of [-1, 1]) { const x1 = sd * (r.w / 2 + 8), x2 = sd * (r.w / 2 + 26), lg = x.createLinearGradient(x1, 0, x2, 0); lg.addColorStop(0, css(kc, 0.9)); lg.addColorStop(1, css(kc, 0)); x.fillStyle = lg; x.fillRect(Math.min(x1, x2), -0.75, Math.abs(x2 - x1), 1.5); }
      } else if (r.t === 'T') {   // the title: white into the accent, a crisp ink outline, the accent's glow
        x.font = font(800, r.fs); const g0 = -r.fs * 0.5, gr = x.createLinearGradient(0, g0, 0, -g0);
        const top = big ? WH : mix(AL, WH, 0.55), bot = big ? mix(AL, WH, 0.35) : mix(AL, WH, 0.12); gr.addColorStop(0, css(top)); gr.addColorStop(1, css(bot));
        x.lineWidth = Math.max(2.4, r.fs * 0.17); x.strokeStyle = 'rgba(8,6,22,.9)'; x.shadowColor = css(A, big ? 0.75 : 0.5); x.shadowBlur = r.fs * 0.55; x.strokeText(r.s, 0, 0);
        x.shadowColor = 'transparent'; x.shadowBlur = 0; x.fillStyle = gr; x.fillText(r.s, 0, 0);
      } else {   // a description: the lighter face, soft shadowed
        x.font = font(r.wt || 600, r.fs); x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = 3; x.shadowOffsetY = 0.5; if (B.bare) { x.lineWidth = Math.max(2.4, r.fs * 0.26); x.strokeStyle = 'rgba(8,6,22,.85)'; x.strokeText(r.s, 0, 0); x.shadowColor = 'transparent'; } x.fillStyle = r.col || (B.bare ? '#FFFFFF' : 'rgba(238,234,255,.94)'); x.fillText(r.s, 0, 0);
      }
      x.restore();
    }
    return { cv, w: pw, h, k };
  }
  function streak(x, pw, y, A, a, inset) {
    const i0 = inset || 0, lg = x.createLinearGradient(i0, 0, pw - i0, 0); lg.addColorStop(0, css(A, 0)); lg.addColorStop(0.5, css(A, 0.95 * a)); lg.addColorStop(1, css(A, 0)); x.fillStyle = lg; x.fillRect(i0, y - 0.75, pw - 2 * i0, 1.5);
    const cg = x.createLinearGradient(pw * 0.3, 0, pw * 0.7, 0); cg.addColorStop(0, 'rgba(255,255,255,0)'); cg.addColorStop(0.5, `rgba(255,255,255,${0.75 * a})`); cg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = cg; x.fillRect(pw * 0.3, y - 0.5, pw * 0.4, 1);
    x.save(); x.globalAlpha = 0.35 * a; const gg = x.createLinearGradient(0, y - 5, 0, y + 5); gg.addColorStop(0, css(A, 0)); gg.addColorStop(0.5, css(A, 0.6)); gg.addColorStop(1, css(A, 0)); x.fillStyle = gg; x.fillRect(pw * 0.15, y - 5, pw * 0.7, 10); x.restore();
  }
  function bannerPic(b, W) {
    const k = DPR(), sig = W + '|' + k + '|' + FE + '|' + b.s + '|' + b.sub + '|' + b.color + '|' + (b.kind || '') + (b.subs ? '|' + JSON.stringify(b.subs) + '|' + b.kicker : '');
    if (b._sl && b._sl.sig === sig) return b._sl;
    const L = layout(parts(b), W), p = paintBanner(L); p.sig = sig; p.L = L; b._sl = p; ST.banners++; return p;
  }
  let GLINT = null;
  function glint() { if (GLINT) return GLINT; const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; const x = cv.getContext('2d'), gr = x.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return (GLINT = cv); }
  const easeOut = u => 1 - Math.pow(1 - clamp01(u), 3);
  /* one banner laid down at the centre height y; e its entrance (0..1), xa its exit (1..0) */
  function lay(c, p, W, y, e, xa, t, b) {
    const still = calm(), slide = still ? 0 : (1 - easeOut(e)) * -24 + (1 - xa) * 16, a = Math.min(easeOut(e), xa);
    if (a <= 0.003) return;
    const a0 = c.globalAlpha; c.globalAlpha = a0 * a;
    c.drawImage(p.cv, Math.round(W / 2 - p.w / 2 + slide), Math.round(y - p.h / 2), p.w, p.h); ST.blits++;
    // a glint runs once along the title as it lands (not on the sky's band, not with reduced motion or Fewer effects)
    if (!still && !low() && !b.astral && t > 0.1 && t < 0.62) { const u = (t - 0.1) / 0.52, T = p.L.rows.find(r => r.t === 'T'); if (T) { const tw = Math.min(p.L.TW, T.w * (T.sx || 1)), gx = W / 2 + slide - tw / 2 - 30 + u * (tw + 60), gy = y - p.h / 2 + T.y; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a0 * a * 0.32 * Math.sin(Math.PI * u); c.translate(gx, gy); c.transform(1, 0, -0.35, 1, 0, 0); c.drawImage(glint(), -11, -T.fs * 0.62, 22, T.fs * 1.24); c.restore(); } }
    c.globalAlpha = a0;
  }
  /* ---------------- pop-up notices (v649) ----------------
     The user (2026-12-26): "these giant notifications about monsters and hazards could be summarized and made smaller as a pop up notification on the right side of the
     screen just under the objectives (below the map) and mini boss's hp bar. It will appear and disappear just the same as it does now". So every notice of 20b's banner()
     stands there, small, its words cut short (20b4a); it lives as long, comes and goes as before. Still in the middle: the stage's opening card, an Anima's band of sky, a
     cheer (kind 'pop'), a victory or a fall (BIG), and a puzzle's own instructions (opt.puzzle). opt.at: where the column starts ({ x its right end, y }) */
  const BIG = /CLEAR!?$|DEFEATED!?$|SLAIN!?$|DOWN!?$|FALLS!?$|SEALED!?$|VICTORY|^LEVEL UP|^THE GATE OPENS/;
  const popped = (b, opt) => { if (b.intro || b.astral || b.kind === 'pop') return false; if (b.kind === 'hazard') return true; const m = /^([A-Za-z][A-Za-z '.-]{1,15}):\s/.exec(String(b.s)); if (m && KICKS[m[1].toUpperCase()]) return true; if (opt && opt.puzzle) return false; return !(b.big && BIG.test(String(b.s))); };
  function noteOf(b, W) {
    const k = DPR(), sig = 'n|' + W + '|' + k + '|' + FE + '|' + b.s + '|' + b.sub + '|' + b.color + '|' + (b.kind || ''); if (b._nt && b._nt.sig === sig) return b._nt;
    const P = parts(b), x = MC(), w = Math.round(Math.min(152, Math.max(128, W * 0.385))), PL = 10, PR = 6, TW = w - PL - PR, rows = [], A = rgb(P.col), AL = P.col2 ? lift(rgb(P.col2)) : lift(A); let y = 5.5;
    const sub = typeof NOTE_SHORT !== 'undefined' ? NOTE_SHORT.of(P.title, P.subs.map(q => q && q[0]).filter(Boolean).join(' ')) : P.subs.map(q => q && q[0]).filter(Boolean).join(' ');
    if (P.kicker) { rows.push({ t: 'k', s: P.kicker, fs: 6.5, y: y + 3.6 }); y += 9; }
    let fs = 11.5; x.font = font(800, fs); let L = wrap(x, P.title, TW); while ((L.length > 2 || L.some(l => x.measureText(l).width > TW)) && fs > 8.5) { fs -= 0.5; x.font = font(800, fs); L = wrap(x, P.title, TW); }
    for (const l of L) { rows.push({ t: 'T', s: l, fs, y: y + fs * 0.55 }); y += fs * 1.12; }
    if (sub) { y += 2; let sf = 9.2; x.font = font(600, sf); let S = wrap(x, sub, TW); while (S.length > 3 && sf > 8.2) { sf -= 0.3; x.font = font(600, sf); S = wrap(x, sub, TW); } for (const l of S) { rows.push({ t: 's', s: l, fs: sf, y: y + sf * 0.6 }); y += sf * 1.25; } }
    const h = Math.ceil(y + 4.5), cv = document.createElement('canvas'); cv.width = Math.ceil(w * k); cv.height = Math.ceil(h * k); const c = cv.getContext('2d'); c.scale(k, k);
    const path = () => { const r = 8, x0 = 0.5, y0 = 0.5, w0 = w - 1, h0 = h - 1; c.beginPath(); c.moveTo(x0 + r, y0); c.arcTo(x0 + w0, y0, x0 + w0, y0 + h0, r); c.arcTo(x0 + w0, y0 + h0, x0, y0 + h0, r); c.arcTo(x0, y0 + h0, x0, y0, r); c.arcTo(x0, y0, x0 + w0, y0, r); c.closePath(); };
    const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(22,17,44,.86)'); g.addColorStop(1, 'rgba(12,9,26,.7)'); path(); c.fillStyle = g; c.fill(); const ig = c.createLinearGradient(0, 0, w * 0.6, 0); ig.addColorStop(0, css(A, 0.24)); ig.addColorStop(1, css(A, 0)); path(); c.fillStyle = ig; c.fill(); path(); c.lineWidth = 1; c.strokeStyle = css(A, 0.26); c.stroke();
    c.fillStyle = css(AL, 0.95); c.beginPath(); c.moveTo(4.5, 8); c.lineTo(4.5, h - 8); c.lineWidth = 2.2; c.lineCap = 'round'; c.strokeStyle = css(AL, 0.95); c.shadowColor = css(A, 0.8); c.shadowBlur = 5; c.stroke(); c.shadowBlur = 0; c.shadowColor = 'transparent';
    c.textAlign = 'left'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (const r of rows) { if (r.t === 'k') { c.font = font(700, r.fs); c.fillStyle = css(mix(AL, WH, 0.25)); let X = PL; for (const ch of r.s) { c.fillText(ch, X, r.y); X += c.measureText(ch).width + 1.1; } } else if (r.t === 'T') { c.font = font(800, r.fs); c.lineWidth = 2.6; c.strokeStyle = 'rgba(8,6,22,.85)'; c.strokeText(r.s, PL, r.y); c.fillStyle = css(mix(AL, WH, 0.6)); c.fillText(r.s, PL, r.y); } else { c.font = font(600, r.fs); c.fillStyle = 'rgba(240,236,255,.95)'; c.fillText(r.s, PL, r.y); } }
    ST.banners++; return (b._nt = { cv, w, h, k, sig, rows, TW, sub }); }
  /* the column of them: the newest under the older ones, three at most (the oldest give way), clear of the buttons below */
  function notes(c, list, W, H, at) { let y = at.y; const room = Math.max(at.y + 60, H - 330), L = list.slice(-3); for (const b of L) { const life = b.life || 1.6, t = b.t || 0, xa = clamp01((life - t) / (life * 0.2)), e = clamp01(t / 0.22), a = Math.min(easeOut(e), xa); if (a <= 0.003) continue;
      const p = noteOf(b, W); if (y + p.h > room && y > at.y) break; const sl = calm() ? 0 : (1 - easeOut(e)) * 24 + (1 - xa) * 16, a0 = c.globalAlpha; c.globalAlpha = a0 * a; c.drawImage(p.cv, Math.round((at.x - p.w + sl) * p.k) / p.k, Math.round(y * p.k) / p.k, p.w, p.h); ST.blits++; c.globalAlpha = a0; b._ny = [at.x - p.w, y, p.w, p.h]; y += (p.h + 5) * Math.min(1, xa * 1.5); } }
  /* every banner up: big ones high, astral ones just above the middle, small ones stacked below the middle (by their heights) */
  function banners(c, list, W, H, gt, opt) {
    if (opt && opt.at) { const N = [], R = []; for (const b of list) (popped(b, opt) ? N : R).push(b); if (N.length) { let y = opt.at.y; for (const b of R) if (b.big && !b.astral && (b.t || 0) < (b.life || 1.6)) y = Math.max(y, H * 0.3 + bannerPic(b, W).h / 2 + 6); if (opt.card) y = Math.max(y, H * 0.22 + 24 + (IN.b && IN.b._sl ? IN.b._sl.h / 2 : 50) + 6); notes(c, N, W, H, { x: opt.at.x, y }); } list = R; if (!R.length) return; }   /* v649: the pop-up notices, at the right */
    // (the small ones' stack: its first centred at 60% of the height as before, lifted (never above 46%) so a tall stack (long
    // descriptions wrapped) stays clear of the combat buttons)
    let ys = H * 0.6, first = true;
    { let tot = 0, h0 = 0; for (const b of list) if (!b.big && (b.t || 0) < (b.life || 1.6)) { const p = bannerPic(b, W); if (!h0) h0 = p.h; tot += p.h + 6; } if (tot) ys = Math.max(H * 0.46 + h0 / 2, Math.min(ys, H - 296 /* v490 JB: clear of the Jump button too (it sits 72 px over Dodge) */ - tot + h0 / 2 + 6)); }
    for (const b of list) {
      const ast = b.big && b.astral, life = b.life || 1.6, t = b.t || 0;
      const xa = ast ? clamp01((life - t) / 0.35) : clamp01((life - t) / (life * 0.2)), e = clamp01(t / (ast ? 0.16 : 0.22));
      if (Math.min(e, xa) <= 0) continue;
      const p = bannerPic(b, W);
      let y;
      if (ast) y = Math.max(H * 0.3, Math.min(H * 0.45, H - 342));
      else if (b.big) y = H * 0.3;
      else { y = first ? ys : ys + p.h / 2; ys = y + p.h / 2 + 6; first = false; }
      y = Math.max(p.h / 2 + 6, Math.min(H - p.h / 2 - 6, y));
      lay(c, p, W, y, e, xa, t, b);
      if (ast && !calm()) {   // the sky's stars, twinkling
        const n = low() ? 4 : 9; c.save(); c.globalCompositeOperation = 'lighter';
        for (let i = 0; i < n; i++) { const sx2 = (i * 97 + 31) % W, sy2 = y + ((i * 53) % Math.max(20, p.h - 30)) - (p.h - 30) / 2, tw = 0.4 + 0.6 * Math.abs(Math.sin(gt * 3 + i * 1.7)), s2 = 4 + (i % 3) * 2.5; c.globalAlpha = tw * Math.min(e, xa) * 0.8; c.drawImage(spark(b.color), sx2 - s2, sy2 - s2, s2 * 2, s2 * 2); }
        c.restore();
      }
    }
  }
  const SPARK = new Map();
  function spark(col) { let cv = SPARK.get(col); if (cv) return cv; cv = document.createElement('canvas'); cv.width = cv.height = 32; const x = cv.getContext('2d'), A = lift(rgb(col)), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, css(A, 0.8)); gr.addColorStop(1, css(A, 0)); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); if (SPARK.size > 24) SPARK.clear(); SPARK.set(col, cv); return cv; }
  /* the stage's opening card: spec { kicker, title, subs: [[text, colour]], color }, a its fade (g.intro's) */
  const IN = { b: null, t0: 0, last: 0 };
  function intro(c, W, H, spec, a) {
    const t = now(); if (!IN.b || t - IN.last > 600 || IN.b.s !== spec.title) { IN.b = { s: spec.title, sub: '', subs: spec.subs, kicker: spec.kicker, color: spec.color, big: true, intro: true }; IN.t0 = t; }
    IN.last = t; const b = IN.b; b.subs = spec.subs; b.kicker = spec.kicker;
    const p = bannerPic(b, W), e = clamp01((t - IN.t0) / 260), y = Math.max(p.h / 2 + 6, H * 0.22 + 24);
    lay(c, p, W, y, e, clamp01(a), (t - IN.t0) / 1000, b);
  }
  function release() { SLOTS.forEach(S => S.pics.forEach(p => { p.cv.width = p.cv.height = 1; })); SLOTS.clear(); LABELS.clear(); }
  return { FT, font, rgb, btn, gauge, label, stick, chip, icon, ownSVG, press, pressed, banners, notes, noteOf, popped, intro, layout, parts, release, blit, glReady,
    get stats() { return Object.assign({ glOn: !!gl && !!prog && !gLost && !gFail }, ST); }, get fontEpoch() { return FE; } };
})();
try { if (typeof self !== 'undefined') self.SLEEK = SLEEK; } catch (e) {}   /* (v483 UB: reachable from the page, as TRAP_ART and the moves' painters are, for the readout and the tests) */
