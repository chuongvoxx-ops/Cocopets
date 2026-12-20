/* ---------- (v606 AK) ANK_GL: the Anklets' four rings on the GPU ----------
   The ring art (03d2 ANK_ART's packed atlas, one cell a design) drawn as a textured, tilted 2.5D disc: each ring is one quad of
   its cell under the ring's own transform (orbit tilt, banking on its strikes, its spin about its centre), with
     · a thickness layer under it (the same silhouette, darkened, nudged along the tilt: the band's edge as it leans),
     · bevel light from the art's own alpha (the edges facing the light brighter, the far ones darker), a rim light in the set's light,
       a specular band sweeping across the metal, and an emissive glow when the rings charge or the finisher is ready,
     · a soft halo of the set's light round the silhouette (blurred alpha, tinted).
   One small program on its own canvas; a group of rings (those behind the pet, or those in front of it) is laid in ONE draw call
   and put on the scene with one drawImage, so the rings sort behind and in front of the pet as they orbit (20b5b ents). The atlas is
   uploaded once (a 1024 x 512 power-of-two copy, mip-mapped). Vertex data lives in one preallocated array: nothing is allocated a
   frame. Used where the weapons' 3D models are (real-GPU WebGL); a software rasteriser keeps the 2D picture unless
   window.__AK_GL = 1 (or __WP_GL / __NG_GL = 1, as the tests run the GPU); __AK_GL = 0 turns it off. A lost context falls back to
   2D and is rebuilt a moment later. ---------- */
const ANK_GL = (() => {
  const TAU = Math.PI * 2, FL = 17, NV = 6 * 3 * 4, CAP = 512;
  let cv = null, gl = null, pr = null, buf = null, tex = null, texSrc = null, ok = null, soft = false, why = '', lostAt = 0, L = null;
  const V = new Float32Array(NV * FL * 2);
  const stats = { draws: 0, frames: 0, ms: 0 };
  const flag = k => { try { return typeof window !== 'undefined' ? window[k] : null; } catch (e) { return null; } };
  const VS = `attribute vec2 a_p, a_uv; attribute vec4 a_m; attribute vec3 a_c; attribute vec4 a_r; attribute vec2 a_q;
varying vec2 v_uv, v_q; varying vec4 v_m, v_r; varying vec3 v_c;
void main(){ gl_Position = vec4(a_p, 0.0, 1.0); v_uv = a_uv; v_m = a_m; v_c = a_c; v_r = a_r; v_q = a_q; }`;
  const FS = `precision mediump float;
uniform sampler2D u_tex; uniform vec2 u_tx; uniform float u_t;
varying vec2 v_uv, v_q; varying vec4 v_m, v_r; varying vec3 v_c;
float inCell(vec2 p){ return step(v_r.x, p.x) * step(p.x, v_r.z) * step(v_r.y, p.y) * step(p.y, v_r.w); }
float A(vec2 p){ return texture2D(u_tex, clamp(p, v_r.xy, v_r.zw)).a * inCell(p); }
void main(){
  float mode = v_m.x, glow = v_m.y, lit = fract(v_m.z), lang = floor(v_m.z) * 0.0174533, al = v_m.w;
  if (mode < 0.5) {   /* the face */
    vec4 s = texture2D(u_tex, clamp(v_uv, v_r.xy, v_r.zw)) * inCell(v_uv); if (s.a < 0.004) discard;
    vec2 d = u_tx * 2.5; float gx = A(v_uv + vec2(d.x, 0.0)) - A(v_uv - vec2(d.x, 0.0)), gy = A(v_uv + vec2(0.0, d.y)) - A(v_uv - vec2(0.0, d.y));
    vec2 ld = vec2(cos(lang), sin(lang)); float bev = dot(-vec2(gx, gy), ld), edge = clamp(length(vec2(gx, gy)) * 1.4, 0.0, 1.0);
    vec3 c = s.rgb * (0.9 + 0.45 * bev * lit) * (0.82 + 0.18 * lit);
    c += v_c * edge * (0.25 + 0.75 * glow) * 0.8 * s.a + vec3(1.0, 0.97, 0.9) * max(0.0, bev) * edge * 0.45 * lit * s.a;   /* the rim light */
    float sw = v_q.x * 0.7 + v_q.y * 0.71 - (fract(u_t * 0.35 + v_m.y * 0.0) * 3.2 - 1.6);
    c += vec3(1.0, 0.98, 0.92) * exp(-sw * sw / 0.018) * 0.32 * lit * s.a;   /* a specular band sweeping across */
    c += v_c * glow * 0.5 * s.a;   /* emissive: charged, ready */
    gl_FragColor = vec4(min(c, vec3(s.a)), s.a) * al; return; }
  if (mode < 1.5) {   /* the thickness under it: the silhouette, darkened */
    float a = A(v_uv); if (a < 0.004) discard; vec4 s = texture2D(u_tex, clamp(v_uv, v_r.xy, v_r.zw));
    gl_FragColor = vec4(s.rgb * 0.32 + vec3(0.03, 0.02, 0.05) * a, a) * al * 0.95; return; }
  /* the halo: the silhouette blurred, tinted with the set's light, kept off the ring itself */
  float a0 = A(v_uv), h = 0.0; vec2 R = u_tx * 9.0;
  for (int i = 0; i < 10; i++) { float an = float(i) * 0.6283; h += A(v_uv + vec2(cos(an), sin(an)) * R) + A(v_uv + vec2(cos(an + 0.31), sin(an + 0.31)) * R * 0.5); }
  h = h / 20.0 * (1.0 - a0 * 0.85); if (h < 0.003) discard;
  float k = h * (0.35 + 0.65 * glow); gl_FragColor = vec4(v_c * k, k * 0.55) * al; }`;
  function sh(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader'); return s; }
  function build() {
    if (typeof document === 'undefined') return false;
    cv = document.createElement('canvas'); cv.width = cv.height = 256;
    gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: true, depth: false, stencil: false, preserveDrawingBuffer: false }); if (!gl) throw new Error('no webgl');
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); ok = false; why = 'context lost'; lostAt = (typeof performance !== 'undefined' ? performance.now() : Date.now()); }, false);
    try { const dbg = gl.getExtension('WEBGL_debug_renderer_info'), r = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : ''; soft = /swiftshader|llvmpipe|software|basic render/i.test(r); } catch (e) { soft = false; }
    pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr) || 'link');
    buf = gl.createBuffer(); L = { p: gl.getAttribLocation(pr, 'a_p'), uv: gl.getAttribLocation(pr, 'a_uv'), m: gl.getAttribLocation(pr, 'a_m'), c: gl.getAttribLocation(pr, 'a_c'), r: gl.getAttribLocation(pr, 'a_r'), q: gl.getAttribLocation(pr, 'a_q'), tex: gl.getUniformLocation(pr, 'u_tex'), tx: gl.getUniformLocation(pr, 'u_tx'), t: gl.getUniformLocation(pr, 'u_t') };
    tex = null; texSrc = null; return true;
  }
  function usable() {
    const f = flag('__AK_GL'); if (f === 0) return false;
    if (ok === false && why === 'context lost' && (typeof performance !== 'undefined' ? performance.now() : Date.now()) - lostAt > 1500) { ok = null; cv = gl = pr = buf = tex = null; texSrc = null; why = ''; }
    if (ok === null) { try { ok = build(); } catch (e) { ok = false; why = String(e && e.message || e); try { console.warn('Anklets GL: ' + why); } catch (e2) {} } }
    if (!ok) return false; if (soft && !(f === 1 || flag('__WP_GL') === 1 || flag('__NG_GL') === 1)) return false; return true;
  }
  /* the atlas, once: a power-of-two copy (mip-mapped), premultiplied */
  function upload(img) {
    if (tex && texSrc === img) return true;
    const pc = document.createElement('canvas'); pc.width = 1024; pc.height = 512; const c2 = pc.getContext('2d'); c2.imageSmoothingQuality = 'high'; c2.drawImage(img, 0, 0, 1024, 512);
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pc); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    texSrc = img; return true;
  }
  /* rings: [{ X, Y (screen px of its centre, the canvas's own units), D (outer diameter px), sq (squash 0..1), bank, spin (rad),
     vis, glow (0..1), lit (0..1) }] in a group; art: { cell, img } (ANK_ART cell, the atlas image); col: the set's light (hex).
     Returns false when it cannot (the caller draws 2D). */
  const RGBC = new Map(); const rgb = h => { let v = RGBC.get(h); if (!v) { const n = parseInt(String(h || '#FFFFFF').slice(1), 16); v = [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; RGBC.set(h, v); } return v; };
  const CO = new Float32Array(24), PP = [0, 0], ORD = [0, 1, 2, 2, 1, 3], RC = [0, 0, 0, 0];
  function draw(c, rings, n, art, col, t) {
    if (!n || !art || !art.cell || !art.img || !usable()) return false;
    try {
      const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
      upload(art.img);
      const m = c.getTransform(), dev = Math.min(2, Math.max(0.5, Math.hypot(m.a, m.b))) * (soft && !flag('__AK_GLHQ') ? 0.75 : 1);
      const cell = art.cell, [cx, cy, cw, ch] = cell.r, AW = ANK_ART.W, AH = ANK_ART.H, u0 = cx / AW, v0 = cy / AH, du = cw / AW, dv = ch / AH, rc = RC, C = rgb(col); RC[0] = u0; RC[1] = v0; RC[2] = u0 + du; RC[3] = v0 + dv;
      // the screen box round the group
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (let i = 0; i < n; i++) { const R = rings[i], e = R.D * 0.8 + 4; if (R.X - e < x0) x0 = R.X - e; if (R.X + e > x1) x1 = R.X + e; if (R.Y - e < y0) y0 = R.Y - e; if (R.Y + e > y1) y1 = R.Y + e; }
      const bw = x1 - x0, bh = y1 - y0; if (!(bw > 2 && bh > 2)) return true;
      let W = Math.ceil(bw * dev), H = Math.ceil(bh * dev); const sc = Math.min(1, CAP / Math.max(W, H)); W = Math.max(2, Math.ceil(W * sc)); H = Math.max(2, Math.ceil(H * sc));
      if (cv.width < W || cv.height < H) { cv.width = Math.max(cv.width, Math.min(CAP, Math.ceil(W / 64) * 64)); cv.height = Math.max(cv.height, Math.min(CAP, Math.ceil(H / 64) * 64)); }
      const kx = 2 / bw * (W / cv.width), ky = 2 / bh * (H / cv.height);   // (screen px -> clip, drawn into the canvas's top-left W x H)
      let o = 0;
      const put = (px, py, u, v, mode, glow, lit, a, qx, qy) => { V[o++] = (px - x0) * kx - 1; V[o++] = 1 - (py - y0) * ky; V[o++] = u; V[o++] = v; V[o++] = mode; V[o++] = glow; V[o++] = lit; V[o++] = a; V[o++] = C[0]; V[o++] = C[1]; V[o++] = C[2]; V[o++] = rc[0]; V[o++] = rc[1]; V[o++] = rc[2]; V[o++] = rc[3]; V[o++] = qx; V[o++] = qy; };
      for (let i = 0; i < n; i++) {
        const R = rings[i], s = R.D / (Math.max(cell.sz[0], cell.sz[1]) * cw), cb = Math.cos(R.bank), sb = Math.sin(R.bank), cs = Math.cos(R.spin), ss = Math.sin(R.spin), q = R.sq;
        // local cell px (from the pivot) -> screen: rotate by spin, squash, rotate by bank
        const tf = (lx, ly, ox, oy, out) => { const ax = lx * cs - ly * ss, ay = (lx * ss + ly * cs) * q; out[0] = R.X + ox + ax * cb - ay * sb; out[1] = R.Y + oy + ax * sb + ay * cb; };
        const lightDeg = Math.round(((-2.2 - R.spin) % TAU + TAU) % TAU * 57.2958), litK = Math.min(0.999, Math.max(0, R.lit));   // (the light's direction in the art's own frame: fixed in the scene as it spins)
        const quad = (ex, ox, oy, mode, a) => { const pl = cell.pv[0], pt = cell.pv[1], g = R.glow, lt = lightDeg + litK;
          const fx0 = pl - pl * ex, fy0 = pt - pt * ex, fx1 = pl + (1 - pl) * ex, fy1 = pt + (1 - pt) * ex;   // (the quad in cell fractions, grown by ex round the pivot)
          for (let k = 0; k < 4; k++) { const fx = k & 1 ? fx1 : fx0, fy = k & 2 ? fy1 : fy0; tf((fx - pl) * cw * s, (fy - pt) * ch * s, ox, oy, PP); const j = k * 6; CO[j] = PP[0]; CO[j + 1] = PP[1]; CO[j + 2] = u0 + fx * du; CO[j + 3] = v0 + fy * dv; CO[j + 4] = (fx - 0.5) * 2; CO[j + 5] = (fy - 0.5) * 2; }
          for (let z = 0; z < 6; z++) { const j = ORD[z] * 6; put(CO[j], CO[j + 1], CO[j + 2], CO[j + 3], mode, g, lt, a, CO[j + 4], CO[j + 5]); } };
        const th = R.D * (0.03 + 0.07 * (1 - q)) + 0.8;
        quad(1.14, 0, 0, 2, R.vis);                              // halo
        quad(1.0, -sb * th, cb * th, 1, R.vis);                 // thickness
        quad(1.0, 0, 0, 0, R.vis);                              // face
      }
      gl.viewport(0, 0, cv.width, cv.height); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, V.subarray(0, o), gl.DYNAMIC_DRAW);
      const S = 17 * 4; const at = (loc, n2, off) => { if (loc < 0) return; gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n2, gl.FLOAT, false, S, off * 4); };
      at(L.p, 2, 0); at(L.uv, 2, 2); at(L.m, 4, 4); at(L.c, 3, 8); at(L.r, 4, 11); at(L.q, 2, 15);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(L.tex, 0); gl.uniform2f(L.tx, 1 / 1024, 1 / 512); gl.uniform1f(L.t, (t || 0) % 1000);
      gl.drawArrays(gl.TRIANGLES, 0, o / 17);
      c.drawImage(cv, 0, 0, W, H, x0, y0, bw, bh);
      stats.draws++; stats.ms = stats.ms * 0.9 + ((typeof performance !== 'undefined' ? performance.now() : 0) - t0) * 0.1;
      return true;
    } catch (e) { ok = false; why = String(e && e.message || e); try { console.warn('Anklets GL: ' + why); } catch (e2) {} return false; }
  }
  return { usable, draw, stats, get soft() { return soft; }, get why() { return why; } };
})();
if (typeof self !== 'undefined') self.ANK_GL = ANK_GL;
