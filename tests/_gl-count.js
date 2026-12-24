// What the game itself allocates (not what this machine's software graphics adds): bytes of WebGL textures, buffers and
// render buffers, programs, and the pixels of live 2D canvases, per stage. A phone pays about the same.
//   HTML=test.html node tests/_gl-count.js <belfry stage> [seconds] [old]
const { open } = require('./_bw-lib');
const INIT = () => { window.__AF_GL = 1; window.__LOAD_CAP = 1500; const C = window.__cnt = { gls: [], cv: [] };
  const BPP = { 6408: 4, 32856: 4, 35907: 4, 34842: 8, 34836: 16, 33190: 4, 33189: 2, 36012: 4, 35056: 4, 33321: 1, 33323: 2, 34843: 6, 6407: 3, 6403: 1, 35898: 4, 33326: 4, 33325: 2, 33327: 4, 33328: 8, 36013: 8, 33056: 4 };
  const mk = Document.prototype.createElement; Document.prototype.createElement = function (t) { const e = mk.apply(this, arguments); if (String(t).toLowerCase() === 'canvas') C.cv.push(new WeakRef(e)); return e; };
  const OC = window.OffscreenCanvas; if (OC) window.OffscreenCanvas = function (w, h) { const e = new OC(w, h); C.cv.push(new WeakRef(e)); return e; };
  for (const K of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) { if (!K) continue; const P = K.prototype, st = new WeakMap();
    const S = g => { let s = st.get(g); if (!s) { s = { T: new Map(), B: new Map(), R: new Map(), prog: 0, bt: {}, unit: 0, bb: {}, rb: null, peak: 0, c: new WeakRef(g) }; st.set(g, s); C.gls.push(s); } return s; };
    const w = (n, f) => { const o = P[n]; if (!o) return; P[n] = function () { const r = o.apply(this, arguments); try { f(S(this), arguments, r); } catch (e) {} return r; }; };
    const sum = s => { let b = 0; for (const M of [s.T, s.B, s.R]) for (const v of M.values()) b += typeof v === 'number' ? v : Object.values(v).reduce((a, q) => a + q, 0); s.now = b; if (b > s.peak) s.peak = b; };
    const cubeOf = t => t >= 34069 && t <= 34074 ? 34067 : t;
    w('activeTexture', (s, a) => { s.unit = a[0]; }); w('bindTexture', (s, a) => { s.bt[s.unit + ':' + a[0]] = a[1]; });
    const cur = (s, t) => s.bt[s.unit + ':' + cubeOf(t)], put = (s, t, k, b) => { const x = cur(s, t); if (!x) return; let o = s.T.get(x); if (!o) s.T.set(x, o = {}); o[k] = b; sum(s); };
    w('texImage2D', (s, a) => { let W, H, f = a[2]; if (a.length >= 9) { W = a[3]; H = a[4]; } else { const e = a[5]; W = e.width || e.videoWidth || 0; H = e.height || 0; } put(s, a[0], a[0] + ':' + a[1], W * H * (BPP[f] || 4)); });
    w('texStorage2D', (s, a) => { let b = 0, W = a[3], H = a[4]; for (let i = 0; i < a[1]; i++) { b += W * H * (BPP[a[2]] || 4); W = Math.max(1, W >> 1); H = Math.max(1, H >> 1); } put(s, a[0], 'st', b * (a[0] === 34067 ? 6 : 1)); });
    w('texImage3D', (s, a) => put(s, a[0], a[1], a[3] * a[4] * a[5] * (BPP[a[2]] || 4))); w('texStorage3D', (s, a) => put(s, a[0], 'st', a[3] * a[4] * a[5] * (BPP[a[2]] || 4) * (a[1] > 1 ? 1.33 : 1)));
    w('generateMipmap', (s, a) => { const x = cur(s, a[0]), o = x && s.T.get(x); if (o) { const k = Object.keys(o).find(k => k.endsWith(':0')); if (k) { o.mip = o[k] / 3; sum(s); } } });
    w('deleteTexture', (s, a) => { s.T.delete(a[0]); sum(s); });
    w('bindBuffer', (s, a) => { s.bb[a[0]] = a[1]; }); w('bufferData', (s, a) => { const x = s.bb[a[0]]; if (x) { s.B.set(x, typeof a[1] === 'number' ? a[1] : a[1].byteLength); sum(s); } }); w('deleteBuffer', (s, a) => { s.B.delete(a[0]); sum(s); });
    w('bindRenderbuffer', (s, a) => { s.rb = a[1]; }); w('renderbufferStorage', (s, a) => { if (s.rb) { s.R.set(s.rb, a[2] * a[3] * (BPP[a[1]] || 4)); sum(s); } }); w('renderbufferStorageMultisample', (s, a) => { if (s.rb) { s.R.set(s.rb, a[1] * a[3] * a[4] * (BPP[a[2]] || 4)); sum(s); } }); w('deleteRenderbuffer', (s, a) => { s.R.delete(a[0]); sum(s); });
    w('createProgram', s => { s.prog++; }); w('deleteProgram', s => { s.prog--; }); }
  window.__count = () => { const mb = b => +(b / 1048576).toFixed(1); const cv = C.cv.map(r => r.deref()).filter(Boolean); return { gl: C.gls.map(s => { const c = s.c.deref(), k = c && c.canvas; return { mb: mb(s.now || 0), peak: mb(s.peak), tex: s.T.size, buf: s.B.size, rb: s.R.size, prog: s.prog, cv: k && k.width + 'x' + k.height, lost: c ? c.isContextLost() : 'gone' }; }), canvases: cv.length, canvasMB: mb(cv.reduce((a, c) => a + c.width * c.height * 4, 0)), big: cv.map(c => c.width + 'x' + c.height).sort((a, b) => b.split('x').reduce((x, y) => x * y) - a.split('x').reduce((x, y) => x * y)).slice(0, 8).join(' '), js: performance.memory && mb(performance.memory.usedJSHeapSize), kit: window.HD && HD.mem && HD.mem() && mb(HD.mem().total) }; }; };
module.exports = { INIT };
if (require.main === module) (async () => { const old = process.argv.includes('old'), T = await open({ lvl: 30, dpr: +process.env.DPR || 3, init: '(' + INIT + ')();' + (old ? 'window.__HD=0;' : '') }), s = +process.argv[2] || 0, D = () => T.page.evaluate(() => JSON.stringify(window.__count()));
  console.log('menu', await D()); await T.start(s); console.log('stage', s, old ? 'old' : 'new', await D()); await T.runG(+process.argv[3] || 5); console.log('after', await D(), 'errors', T.errors.length); await T.browser.close(); })().catch(e => { console.error(String(e).slice(0, 300)); process.exit(2); });
