/* ---------- HD (v647) · THE EARTH SKILLS' NEW PICTURES, the shared part (docs/EARTH-HD.md) ----------
   The user: "remaking the 3 earth skills to match with the graphical fidelity of the dungeon. No blur or reducing the resolution." God's Hand (32b), Mercury's
   Hammer (32c), Crystal Coronation (32d). Their old files (20k2nh, 20k2r, 20k2f) keep every rule, timing, sound, hit and particle list; where EARTH_HD.use(f, key) says yes
   the new file draws instead of them, else the old pictures stand. Always at the canvas's full sharpness: SURGE (09c) never touches this layer.
   What makes it cheap: solid things (stone, crystal, steel, the broken floor) are the art kit's: baked once behind the loading screen as pictures, or one live body; soft
   things (dust, light) are the PEN's, whose noise is READ from one small texture made once (NT) instead of worked out for every pixel.
     skill(key, { range, pics(E) -> [() => pic], free() })   a skill's own: its material range and every picture it needs, each made by one short call
     want(keys, X) / jobs(keys, X)     made ahead: in slices during play / as jobs behind the loading screen;  letGo(): the stage is over, everything given back
     use(f, key)     true: draw the new picture for this cast (settled at the cast's first drawn frame; false at once if the context is lost)
     pic(key, src, o)   AF_ART.bake with this layer's camera, light and sharpness (o.big: how much larger than its game size it is ever drawn)
     pen(name, { kind: glsl })   -> { quad, box, ribbon, flush, K }   below;   E: { SE, CE, PITCH, FY, px(), low() } ---------- */
var EARTH_HD = (() => {
  if (typeof AF_ART === 'undefined' || !AF_ART) return null;
  const W1 = typeof window !== 'undefined' ? window : {}, SE = 0.55, CE = Math.sqrt(1 - SE * SE), PITCH = Math.asin(SE) * 180 / Math.PI, min = Math.min, max = Math.max, TAU = Math.PI * 2, now = () => performance.now();
  const low = () => { try { return !!(typeof st !== 'undefined' && st && st.lowFx); } catch (e) { return false; } };
  const stats = { sh: 0, flush: 0, count: 0, ms: 0, fails: 0 }; let why = '', PX = 70;
  /* one warm key from the upper left like the stages' own, a cool sky, amber thrown back from the ground */
  const LIGHT = { l: [-0.55, 0.42, 0.74], key: [1.62, 1.46, 1.20], sky: [0.20, 0.235, 0.31], gnd: [0.20, 0.135, 0.07], rim: [0.62, 0.50, 0.34], shade: [0.10, 0.085, 0.10], ink: [0.055, 0.036, 0.026] };

  /* ================= who has what ================= */
  const DEF = new Map(), ST = new Map();   /* key -> { def, pics: [pic], q: [fn], ok } */
  const flag = () => W1.__EARTH_HD !== 0;
  const HOLDER = 'earth'; let held = false, lost = 0;
  function skill(key, def) { DEF.set(key, def); }
  const strip = k => String(k || '').replace(/^e[xy]_/, '');
  function hold() { const R = [...ST.keys()].map(k => DEF.get(k).range), own = R.slice(); held = AF_ART.hold(HOLDER, { own, ranges: R, cap: 16e6 }); if (!held) why = AF_ART.S.why || 'no kit'; return held; }
  function begin(keys, X) { if (!flag()) return []; const L = []; try { const a = typeof arc !== 'undefined' ? arc : null, T = X && X.Tz ? X.Tz() : X && X.TS ? X.TS() : 47; PX = max(36, min(120, T * ((a && a.dpr) || 1.5))); } catch (e) {}
    for (const k0 of keys) { const k = strip(k0); if (DEF.has(k) && !ST.has(k)) { ST.set(k, { q: null, pics: [], ok: false, gen: -1 }); L.push(k); } } if (L.length && !hold()) { for (const k of L) ST.delete(k); return []; } return L; }
  function queue(k) { const s = ST.get(k); if (s.gen !== AF_ART.gen) { s.gen = AF_ART.gen; s.ok = false; s.pics = []; s.q = null; } if (!s.q) s.q = DEF.get(k).pics(E).slice(); return s; }
  /* one step for skill k; full: finish what it asks for (a loading screen). true when all of it is there */
  function step(k, full) { const s = queue(k), d = DEF.get(k); if (s.ok) return true; try { if (s.q.length) { const p = s.q.shift()(); if (p && p.n) { s.pics.push(p); if (full) AF_ART.finish(p); } return false; }
      if (!AF_ART.ready(d.range, !!full)) return false; for (const p of s.pics) if (!p.ready) { if (full) AF_ART.finish(p); if (!p.ready) return false; } if (!NTready()) return false; if (d.pens) for (const P of d.pens) if (!P.ready(!!full)) return false; s.ok = true; return true; } catch (e) { stats.fails++; why = String(e && e.message || e); try { console.warn('Earth HD ' + k + ': ' + why); } catch (q) {} ST.set(k, { q: [], pics: [], ok: false, gen: AF_ART.gen, bad: true }); return true; } }
  const jobs = (keys, X) => { const L = [() => begin(keys, X)]; for (const k0 of keys) { const k = strip(k0); if (!DEF.has(k)) continue; for (let i = 0; i < 60; i++) L.push(() => { if (ST.has(k)) step(k, true); }); L.push(() => { for (let i = 0; i < 400 && ST.has(k) && !step(k, true); i++); }); } L.push(() => { try { if (held) AF_ART.sheet(arcCanvas.width || 600); } catch (e) {} });   /* vNEXT: the sheet made ahead */ return L; };
  const want = (keys, X) => { begin(keys, X); };
  /* once a drawn frame: whatever is still wanted a few ms at a time, and the kit's own queue where no stage of its own pumps it */
  /* v648: is the phone behind? two frames in a row later than 21 ms, and for 0.7 s after: what moves is then sampled once a pixel instead of 1.44 times (its size and sharpness on the screen stay) */
  const LT = { p: 0, n: 0, till: 0 }, late = () => (W1.__EARTH_LATE != null ? !!W1.__EARTH_LATE : now() < LT.till || ease() < 0.75 /* vNEXT */);
  function frame() { if (!held || !flag()) return; const t0 = now(), gap = t0 - LT.p; LT.p = t0; if (gap > 21 && gap < 250) { if (++LT.n > 1) LT.till = t0 + 700; } else LT.n = 0; let busy = 0; ST.forEach((s, k) => { if (!s.ok && !s.bad && now() - t0 < 2) { busy = 1; step(k, false); } }); if ((busy || AF_ART.queued) && !AF_ART.staged) AF_ART.pump(2); }
  function letGo() { if (!held) return; ST.forEach((s, k) => { try { const d = DEF.get(k); if (d.free) d.free(); } catch (e) {} }); ST.clear(); held = false; AF_ART.release(HOLDER); }
  const on = key => { if (!flag() || !AF_ART.gl || AF_ART.gl.isContextLost()) return false; if (key == null) return true; const s = ST.get(key); return !!(s && s.ok && s.gen === AF_ART.gen); };
  function use(f, key) { if (f.hd === undefined) f.hd = on(key); return f.hd && on(key); }
  /* (tests) everything now */
  function finish(keys, evo, X) { for (const j of jobs(keys, X)) j(); return keys.map(k => on(strip(k))); }

  const pic = (key, src, o) => { o = Object.assign({ pitch: PITCH, light: LIGHT, shadow: 0, ink: 0.55, keep: 1, stay: 1, pri: 3 }, o); const big = o.big || 1; delete o.big; if (!o.px) o.px = PX * big; return AF_ART.bake(key, src, o); };

  /* ================= the noise, made once: 256 x 256, it repeats. r: clouds (fbm), g: distance to a broken-stone edge (0 on the crack), b: fine grain (fbm), a: a tone a stone ================= */
  let NT = null, NG = -1, ND = null;
  function noiseData() { if (ND) return ND; const N = 256, D = new Uint8Array(N * N * 4), h = (x, y, s) => AF_ART.hsh(x, y, s), f = t => t * t * (3 - 2 * t);
    const oct = (P, s) => { const G = new Float32Array(P * P); for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) G[y * P + x] = h(x, y, s); const A = new Float32Array(N * N), X0 = new Int16Array(N), X1 = new Int16Array(N), F = new Float32Array(N); for (let i = 0; i < N; i++) { const u = i / N * P, k = Math.floor(u); X0[i] = k % P; X1[i] = (k + 1) % P; F[i] = f(u - k); } for (let y = 0; y < N; y++) { const a = X0[y] * P, b = X1[y] * P, v = F[y]; for (let x = 0; x < N; x++) { const u = F[x], p = G[a + X0[x]], q = G[a + X1[x]], r = G[b + X0[x]], t = G[b + X1[x]]; A[y * N + x] = (p + (q - p) * u) * (1 - v) + (r + (t - r) * u) * v; } } return A; };
    const sum = (P0, n, s) => { const A = new Float32Array(N * N); let k = 0.5, w = 0; for (let i = 0; i < n; i++) { const O = oct(P0 << i, s + i); for (let j = 0; j < A.length; j++) A[j] += O[j] * k; w += k; k *= 0.52; } let lo = 9, hi = -9; for (const v of A) { if (v < lo) lo = v; if (v > hi) hi = v; } for (let j = 0; j < A.length; j++) A[j] = (A[j] - lo) / (hi - lo); return A; };
    const R = sum(4, 5, 11), B = sum(16, 4, 51), WX = sum(5, 3, 71), WY = sum(5, 3, 91), C = 7; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const j = y * N + x, px = x / N * C + (WX[j] - 0.5) * 0.9, py = y / N * C + (WY[j] - 0.5) * 0.9, ix = Math.floor(px), iy = Math.floor(py); let a = 9, b = 9, ax = 0, ay = 0, bx = 0, by = 0, id = 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const cx = ((ix + u) % C + C) % C, cy = ((iy + v) % C + C) % C, qx = ix + u + 0.1 + 0.8 * h(cx, cy, 7) - px, qy = iy + v + 0.1 + 0.8 * h(cx, cy, 8) - py, d = qx * qx + qy * qy; if (d < a) { b = a; bx = ax; by = ay; a = d; ax = qx; ay = qy; id = h(cx, cy, 9); } else if (d < b) { b = d; bx = qx; by = qy; } } const mx = bx - ax, my = by - ay, ml = Math.hypot(mx, my) || 1, e = ((ax + bx) / 2 * mx + (ay + by) / 2 * my) / ml; D[j * 4] = R[j] * 255; D[j * 4 + 1] = min(255, max(0, e * 2) * 255); D[j * 4 + 2] = B[j] * 255; D[j * 4 + 3] = id * 255; }
    return (ND = D); }
  function NTready() { const gl = AF_ART.gl; if (!gl) return false; if (NT && NG === AF_ART.gen) return true; const D = noiseData(); NT = gl.createTexture(); NG = AF_ART.gen; gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, NT); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, D); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.activeTexture(gl.TEXTURE0); return true; }

  /* ================= the pen =================
     Quads and ribbons, laid on the canvas in one picture a flush. A kind is a line or two of GLSL that writes c (premultiplied) from:
       u (-1..1 over the quad, y UP; on a ribbon x runs 0..1 along it), r = length(u), an, dr (its direction), Q (four numbers of the caller's), C (rgb 0..1) and Ch (a fifth number), T (seconds)
       tn(p) the noise texture (vec4, repeats every 1), sm(a, b, x), sq, sat, h2(vec2) hash, lit(vec3 colour, float strength): light laid over (it brightens, hardly covers)
     Everyone has the base kinds (below): glow, star, dust, dring, shock, spark, rays, fiss, grain, strand. */
  const VS = `#version 300 es
precision highp float; layout(location=0) in vec4 a; layout(location=1) in vec4 b; layout(location=2) in vec4 q; layout(location=3) in vec4 e; uniform vec4 uV; out vec2 u; flat out float k; out float al; flat out vec4 Q; flat out vec3 C; flat out float Ch; void main(){ u=a.zw; k=b.x; al=b.y; Ch=b.z; Q=q; C=e.rgb; gl_Position=vec4(a.x*uV.x+uV.z,a.y*uV.y+uV.w,0.,1.); }`;
  const HEAD = `#version 300 es
precision highp float; in vec2 u; flat in float k; in float al; flat in vec4 Q; flat in vec3 C; flat in float Ch; out vec4 o; uniform float T; uniform sampler2D N;
vec4 tn(vec2 p){return texture(N,p);} float sm(float a,float b,float x){return smoothstep(a,b,x);} float sq(float x){return x*x;} float sat(float x){return clamp(x,0.,1.);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec4 lit(vec3 c,float f){vec3 x=c*f+max(0.,f-1.)*.55*vec3(1.,.92,.74);return vec4(x,min(.55,max(x.r,max(x.g,x.b))*.30));}
void main(){ float r=length(u),an=atan(u.y,u.x); vec2 dr=u/max(r,1e-4); vec4 c=vec4(0.);
`;
  const BASE = {
    /* soft light: Q0 how tight (1 soft .. 6) */
    glow: `float g=exp(-r*r*(3.2+Q.x*2.))*sm(1.,.55,r); c=lit(C,g);`,
    /* a glint: Q0 rays, Q1 turn, Q2 sharpness 1 */
    star: `float a=an+Q.y,ra=pow(abs(cos(a*Q.x*.5)),26.*Q.z)*exp(-r*3.4)+pow(abs(cos(a*2.)),120.)*exp(-r*2.2)*.7; c=lit(C,(exp(-sq(r*8.))*1.7+exp(-r*8.)*.5+ra)*sm(1.,.7,r));`,
    /* a rolling puff of dust, lit from the upper left like a body: Q0 seed, Q1 age 0..1, Q2 light from below 0..1 (Ch: how amber), Q3 density. C its colour in the light */
    dust: `vec2 s=vec2(Q.x*.173,Q.x*.317); vec4 n=tn(u*.17+s+vec2(0.,-Q.y*.05)); vec2 w=u+(n.ra-.5)*.55; vec4 m=tn(w*.34+s.yx+n.r*.05); float R=length(w),H=sm(1.02,.18,R+(.5-m.r)*.75+(.5-m.b)*.18); vec4 m2=tn((w+vec2(.10,-.13))*.34+s.yx+n.r*.05); float l=sat(.52+(m.r-m2.r)*2.7+(m.b-m2.b)*.6+dot(w,vec2(-.34,.46))); float er=sm(Q.y*1.05-.22,Q.y*1.05+.26,m.r*.62+m.b*.18+H*.42); float d=H*er*sm(1.,.80,r)*Q.w; vec3 col=mix(C*vec3(.44,.40,.43),C*1.10,l*l*(3.-2.*l)); col+=Q.z*mix(vec3(1.,.80,.52),vec3(1.,.50,.12),Ch)*sat(.55-w.y*.8)*(.35+.65*m.b)*.9; c=vec4(col*d,d);`,
    /* a wall of dust rolling outwards on the floor (a disc): Q0 its front 0..1, Q1 seed, Q2 age 0..1, Q3 thickness */
    dring: `float a=an*.15915; vec4 n=tn(vec2(a*3.,r*.55-Q.x*.45)+Q.y*.31),m=tn(vec2(a*8.,r*1.5-Q.x*1.2)+Q.y*.17); float h=(r-Q.x+(n.r-.5)*.16)/Q.w,H=step(h,0.)*exp(h*1.5)+step(0.,h)*exp(-sq(h*3.4)); H*=sm(.12+Q.z*.55,.62+Q.z*.38,n.r*.55+m.r*.5+.22); vec4 m2=tn(vec2(a*8.-.012,r*1.5-Q.x*1.2+.03)+Q.y*.17); float l=sat(.5+(m.r-m2.r)*3.2+dot(dr,vec2(-.30,.34))*sm(-.6,.6,h)); float d=H*(1.-Q.z)*sm(1.,.92,r)*sm(.02,.12,r); c=vec4(mix(C*vec3(.46,.42,.44),C*1.10,l)*d,d);`,
    /* a thin front of light on the floor (a disc): Q0 its radius, Q1 seed, Q2 width, Q3 torn 0..1 */
    shock: `float a=an*.15915; float n=tn(vec2(a*6.,Q.y*.21+Q.x*.3)).r,h=r-Q.x+(n-.5)*Q.w*.10; float f=exp(-sq(h/Q.z))*1.2+step(h,0.)*exp(h/(Q.z*5.))*.34*(.4+n); f*=mix(1.,sm(.28,.62,n),Q.w)*sm(1.,.94,r); c=lit(C,f);`,
    /* a streak: x its flight, the head at +x */
    spark: `float x=u.x*.5+.5; c=lit(C,(exp(-sq(u.y*2.8))*sm(0.,.85,x)*sm(1.,.88,x)*1.1+exp(-sq(u.y*8.))*pow(x,4.)*sm(1.,.9,x)*1.3));`,
    /* light bursting up out of a place (y 0 its foot): Q0 age, Q1 seed, Q2 reach */
    rays: `float a=atan(u.x,max(u.y,-.02)+.02),n=tn(vec2(a*.42+Q.y*.1,.31)).r,m=tn(vec2(a*1.7+Q.y*.1,.77)).b; float f=(pow(n,2.4)*1.5*sm(Q.z*(.4+.8*n),0.,r)+pow(m,4.)*.8*sm(1.,.15,r))*sm(-.02,.10,u.y)*(1.-Q.x)*sm(1.,.7,r); c=lit(C,f);`,
    /* molten light in a broken floor (a disc): Q0 how far it has run, Q1 seed, Q2 heat 0..1, Q3 width of the cracks (.05 thin .. .2). The same cells as a slab made with the noise's g */
    fiss: `vec4 n=tn(u*.34+Q.y*.137); float e=n.g,w=Q.w*(1.25-r),rv=sm(Q.x,Q.x-.14,r+.16*(n.r-.5)); float cr=sm(w,w*.2,e),g=exp(-e*e/(w*w*7.)); vec4 f=tn(u*.9+vec2(T*.02,-T*.03)); float ht=sat(Q.z*(1.25-r*.85)*(.6+.8*f.r)); vec3 col=mix(vec3(.50,.10,.015),mix(vec3(1.,.50,.09),vec3(1.,.92,.66),sat(ht*1.7-.8)),sat(ht*1.6)); c=vec4(col*(cr*1.15+g*.40)*ht,cr*.55*ht)*rv*sm(1.,.72,r);`,
    /* fine grit and glitter hanging in a volume: Q0 seed, Q1 age, Q2 size of a grain (cells), Q3 how many 0..1 */
    grain: `vec2 p=u*Q.z+vec2(0.,-Q.y*1.4),i=floor(p); float a=h2(i+Q.x),b=h2(i+Q.x+7.3); vec2 f=fract(p)-vec2(.25+.5*a,.25+.5*b); float tw=.5+.5*sin(T*(5.+7.*a)+b*40.); c=lit(C,step(1.-Q.w,h2(i+Q.x+3.1))*exp(-dot(f,f)*90.)*(.5+tw)*sm(1.,.5,r)*(1.-Q.y)*1.6);`,
    /* a ribbon of light: Q0 seed, Q1 waves along it, Q2 speed, Q3 how whole; bright at its head (x 1) */
    strand: `float x=u.x,n=tn(vec2(x*Q.y*.12-T*Q.z*.12,Q.x*.13+u.y*.06)).r,w1=.22*sin(x*Q.y*.9+Q.x)*(1.-x*.6),e=sm(0.,.30,x)*sm(1.,.965,x)*(.35+.65*x); float br=sm(.62-Q.w,.82-Q.w*.7,n+.16*x); c=lit(C,(exp(-sq((u.y-w1)*6.))*1.35*br+exp(-sq(u.y*2.2))*.30*(.35+.65*br))*e);` };
  const NF = 16, MAXQ = 1400;
  /* v648: ONE COPY FOR ALL. A phone pays for every copy of the GL canvas onto the game's own; three skills at once made six a frame. Between batch(c) and batchEnd(c) (20k1's loop over the
     effects) the pens' flushes are kept and laid together at the end, in one picture; after(fn): what must lie over that light (the far crystals) is drawn then */
  const BT = { c: null, L: [], M: null, F: [] };
  const ease = () => (typeof GQ !== 'undefined' && GQ.ease ? GQ.ease() : 1);   /* vNEXT */
  /* vNEXT: name: its place in the kit's sheet (30a2): the light of all layers comes over in the frame's one copy, a frame late */
  function run(c, L, M, name) { M = M || BT.M || c.getTransform(); const t0 = now(), gl = AF_ART.gl, d = max(0.25, Math.hypot(M.a, M.b)) * (0.4 + 0.6 * ease()) /* vNEXT */, cv0 = c.canvas, straight = Math.abs(M.b) < 1e-4 && Math.abs(M.c) < 1e-4; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const q of L) { const b = q.A.bb; x0 = min(x0, b[0]); y0 = min(y0, b[1]); x1 = max(x1, b[2]); y1 = max(y1, b[3]); } const done = () => { for (const q of L) q.open(); if (L === BT.L) L.length = 0; };
    if (straight) { x0 = max(x0, -M.e / M.a); y0 = max(y0, -M.f / M.d); x1 = min(x1, (cv0.width - M.e) / M.a); y1 = min(y1, (cv0.height - M.f) / M.d); x0 = (Math.floor(x0 * M.a + M.e) - M.e) / M.a; y0 = (Math.floor(y0 * M.d + M.f) - M.f) / M.d; } if (!(x1 > x0 + 1 && y1 > y0 + 1)) { done(); return false; }
    const W = min(2048, Math.ceil((x1 - x0) * d)), H = min(2048, Math.ceil((y1 - y0) * d)), w = W / d, h = H / d; if (stats.count) { for (const q of L) stats.sh += q.sh(x0, y0, x1, y1) * d * d; stats.flush++; }
    const paint = () => { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, NT);
    for (const q of L) { const p = q.prog(false), A = q.A; if (!p) continue; gl.useProgram(p.P.p); gl.uniform1i(p.L.N, 5); gl.bindVertexArray(p.vao); gl.bindBuffer(gl.ARRAY_BUFFER, p.vb); gl.bufferData(gl.ARRAY_BUFFER, A.v.subarray(0, A.n * NF), gl.DYNAMIC_DRAW); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, A.i.subarray(0, A.m), gl.DYNAMIC_DRAW); gl.uniform4f(p.L.uV, 2 / w, -2 / h, -1 - 2 * x0 / w, 1 + 2 * y0 / h); gl.uniform1f(p.L.T, q.t % 300); gl.drawElements(gl.TRIANGLES, A.m, gl.UNSIGNED_SHORT, 0); }
    gl.bindVertexArray(null); gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE0); };
    c.save(); c.setTransform(M); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; AF_ART.lay(c, straight ? name : null, W, H, x0, y0, w, h, paint); c.restore(); stats.ms = stats.ms * 0.9 + (now() - t0) * 0.1; done(); return true; }
  const batch = (c, tag) => { if (held && ST.size && W1.__EARTH_BATCH !== 0) { BT.c = c; BT.n = 'earth ' + (tag || 'over'); /* vNEXT */ BT.L.length = 0; BT.F.length = 0; } };
  function batchEnd(c) { if (BT.c !== c) return; BT.c = null; try { if (BT.L.length) run(c, BT.L, null, BT.n); for (const f of BT.F) { c.save(); f(); c.restore(); } } finally { BT.L.length = 0; BT.F.length = 0; BT.M = null; } }
  const after = (c, f) => { if (BT.c === c && BT.L.length) BT.F.push(f); else f(); };
  function pen(name, kinds) {
    const all = Object.assign({}, BASE, kinds), K = {}; let body = '', i = 0; for (const n in all) { K[n] = i; body += (i ? ' else ' : ' ') + 'if(k<' + i + '.5){ ' + all[n] + ' }\n'; i++; }
    const FS = HEAD + body + ' o=c*al; }'; let PR = null, gen = -1, bad = 0; const A = { v: new Float32Array(MAXQ * 4 * NF), n: 0, i: new Uint16Array(MAXQ * 6), m: 0, bb: [0, 0, 0, 0] }, HX = new Map();
    const col = h => { if (typeof h !== 'string') return h; let v = HX.get(h); if (!v) HX.set(h, v = AF_ART.hx(h)); return v; };
    function compile() { const gl = AF_ART.gl; if (!gl || bad > 2) return null; if (PR && gen === AF_ART.gen) return PR; gen = AF_ART.gen; PR = { P: AF_ART._link(VS, FS, name), ok: false }; return PR; }
    function prog(wait) { const p = compile(); if (!p) return null; if (p.ok) return p; const gl = AF_ART.gl; if (!wait) { const x = gl.getExtension('KHR_parallel_shader_compile'); if (x && !gl.getProgramParameter(p.P.p, x.COMPLETION_STATUS_KHR)) return null; } if (p.dead) return null; if (!AF_ART._fin(p.P)) { p.dead = true; bad++; why = AF_ART.S.why; return null; }
      p.L = { uV: gl.getUniformLocation(p.P.p, 'uV'), T: gl.getUniformLocation(p.P.p, 'T'), N: gl.getUniformLocation(p.P.p, 'N') }; p.vao = gl.createVertexArray(); p.vb = gl.createBuffer(); p.ib = gl.createBuffer(); gl.bindVertexArray(p.vao); gl.bindBuffer(gl.ARRAY_BUFFER, p.vb); for (let j = 0; j < 4; j++) { gl.enableVertexAttribArray(j); gl.vertexAttribPointer(j, 4, gl.FLOAT, false, NF * 4, j * 16); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, p.ib); gl.bindVertexArray(null); p.ok = true; return p; }
    const open = () => { A.n = A.m = 0; const b = A.bb; b[0] = b[1] = 1e9; b[2] = b[3] = -1e9; }; open();
    const vert = (x, y, u, v, k, a, C, q0, q1, q2, q3, ch) => { const t = A.v; let i = A.n * NF; t[i++] = x; t[i++] = y; t[i++] = u; t[i++] = v; t[i++] = k; t[i++] = a; t[i++] = ch; t[i++] = 0; t[i++] = q0; t[i++] = q1; t[i++] = q2; t[i++] = q3; t[i++] = C[0]; t[i++] = C[1]; t[i++] = C[2]; const b = A.bb; if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; return A.n++; };
    const face = (a, b, c, d) => { const I = A.i; let m = A.m; I[m++] = a; I[m++] = b; I[m++] = c; I[m++] = a; I[m++] = c; I[m++] = d; A.m = m; };
    /* a quad: kind, its middle (screen), its half width along (ux, uy), its half height along (vx, vy) (that way is y up inside), opacity, colour, Q0..Q3, Ch */
    function quad(kind, x, y, ux, uy, vx, vy, a, color, q0, q1, q2, q3, ch) { const k = K[kind]; if (k == null || !(a > 0.004) || A.n + 4 > MAXQ * 4 || A.m + 6 > MAXQ * 6) return; const C = col(color); q0 = q0 || 0; q1 = q1 || 0; q2 = q2 || 0; q3 = q3 || 0; ch = ch || 0; a = min(1, a); const i = vert(x - ux - vx, y - uy - vy, -1, -1, k, a, C, q0, q1, q2, q3, ch); vert(x + ux - vx, y + uy - vy, 1, -1, k, a, C, q0, q1, q2, q3, ch); vert(x + ux + vx, y + uy + vy, 1, 1, k, a, C, q0, q1, q2, q3, ch); vert(x - ux + vx, y - uy + vy, -1, 1, k, a, C, q0, q1, q2, q3, ch); face(i, i + 1, i + 2, i + 3); }
    /* upright, w and h its half sizes; floor(): a disc of radius R lying on the ground */
    const box = (kind, x, y, w, h, a, color, q0, q1, q2, q3, ch) => quad(kind, x, y, w, 0, 0, -h, a, color, q0, q1, q2, q3, ch), floor = (kind, x, y, R, a, color, q0, q1, q2, q3, ch) => quad(kind, x, y, R, 0, 0, -R * SE, a, color, q0, q1, q2, q3, ch);
    /* along points [[x, y], ...]: half width w or w(u); its head is the last point */
    function ribbon(kind, P, w, a, color, q0, q1, q2, q3, ch) { const k = K[kind], n = P.length - 1; if (k == null || n < 1 || !(a > 0.004) || A.n + n * 2 + 2 > MAXQ * 4 || A.m + n * 6 > MAXQ * 6) return; const C = col(color); let pr = -1; for (let i = 0; i <= n; i++) { const p = P[i], b = P[min(n, i + 1)], c = P[max(0, i - 1)], dx = b[0] - c[0], dy = b[1] - c[1], L = Math.hypot(dx, dy) || 1, v = typeof w === 'function' ? w(i / n) : w, nx = -dy / L * v, ny = dx / L * v, j = vert(p[0] - nx, p[1] - ny, i / n, -1, k, a, C, q0 || 0, q1 || 0, q2 || 0, q3 || 0, ch || 0); vert(p[0] + nx, p[1] + ny, i / n, 1, k, a, C, q0 || 0, q1 || 0, q2 || 0, q3 || 0, ch || 0); if (pr >= 0) face(pr, pr + 1, j + 1, j); pr = j; } }
    const KA = stats.kinds || (stats.kinds = {}), names = Object.keys(all);
    function shaded(x0, y0, x1, y1) { let s = 0; const v = A.v, I = A.i; for (let i = 0; i < A.m; i += 3) { const p = I[i] * NF, q = I[i + 1] * NF, r = I[i + 2] * NF, bx0 = min(v[p], v[q], v[r]), bx1 = max(v[p], v[q], v[r]), by0 = min(v[p + 1], v[q + 1], v[r + 1]), by1 = max(v[p + 1], v[q + 1], v[r + 1]), full = (bx1 - bx0) * (by1 - by0); if (full > 0) { const e = Math.abs((v[q] - v[p]) * (v[r + 1] - v[p + 1]) - (v[r] - v[p]) * (v[q + 1] - v[p + 1])) / 2 * max(0, min(bx1, x1) - max(bx0, x0)) * max(0, min(by1, y1) - max(by0, y0)) / full; s += e; const n = name + ':' + names[v[p + 4]]; KA[n] = (KA[n] || 0) + e; } } return s; }
    /* lay it all on the canvas c, at its own sharpness; t the seconds the noise drifts by. Nothing asked for: nothing done. Inside a batch (below) it only waits its turn */
    const me = { A, name, prog, open, sh: (a, b, c, d) => shaded(a, b, c, d) };
    function flush(c, t) { if (!A.m || !prog(false) || !NTready()) { open(); return false; } const M = c.getTransform(); me.t = t; if (BT.c === c) { if (BT.L.includes(me)) run(c, BT.L, null, BT.n); if (!BT.L.length) BT.M = M; const N = BT.M; if (N.a === M.a && N.d === M.d && Math.abs(N.e - M.e) < 0.01 && Math.abs(N.f - M.f) < 0.01 && N.b === M.b && N.c === M.c) { BT.L.push(me); return true; } } return run(c, [me], M, 'pen ' + name); }
    return { K, quad, box, floor, ribbon, flush, open, ready: wait => !!prog(wait), get n() { return A.m / 6; } }; }

  const E = { SE, CE, PITCH, FY: SE, TAU, LIGHT, low, late, pic, get px() { return PX; }, cl: AF_ART.cl, lerp: AF_ART.lerp, sst: AF_ART.sst, h: AF_ART.hsh };
  return { kit: AF_ART, ease /* vNEXT */, skill, want, jobs, letGo, frame, use, on, finish, pic, pen, batch, batchEnd, after, late, E, LIGHT, SE, CE, PITCH, stats, noiseData, has: k => DEF.has(strip(k)), get why() { return why; }, get held() { return held; }, state: () => [...ST].map(([k, s]) => [k, s.ok, s.q ? s.q.length : -1, s.pics.filter(p => p.ready).length + '/' + s.pics.length, !!s.bad]) };
})();
if (typeof self !== 'undefined') self.EARTH_HD = EARTH_HD;
