/* ---------- (v479 TP) HubGPU: Pocket Town's frame budget on the GPU ----------
   The town is rebuilt on the GPU the way the rifts were: almost everything is a model rendered ONCE into a picture (per zoom) and
   blitted, so a frame costs what the 2D town cost. This file owns the per-frame structure and the shared services the three kits
   (the ground and water, the buildings, the props/plants/townsfolk/air) go through:
   THE ONE PASS. At most one FGFX pass a frame: the GROUND pass, laid by the core (24a) right after the ground chunks and before the
     depth-sorted entities. Kits register painters (ground(id, fn)); each is handed FGFX's queue and the view, queues its quads (in
     hubC's CSS pixels, the same numbers as its 2D path), and the pass is flushed once; nothing queued, no pass. One pass can only
     be laid at one depth and water must lie under the pets, so there is no over pass: what glows or moves ABOVE the ground is drawn
     from pictures made once (glow(): a cached feathered glow laid 'lighter'; the air layer's sprites, 24h) in the entities' own
     draws. Without FGFX (no WebGL, a software rasteriser) or under Fewer effects, passOn() is false and the kits keep their 2D paths.
   BAKES. bake(key, fn, o) queues a picture to make; frame() runs the queue in a time budget, nearest the camera first: generous
     while the town is warming (entry, the start-up loading screen: preload()), a few ms a frame in play; until a picture is ready
     its kit draws its 2D art (never a stall on first view). stats.bakes / playBakes count them (0 in play after warm-up is the aim).
   MEMORY. pic(key, canvas, drop) accounts every picture kept (w x h x 4 bytes); beyond the cap the least recently drawn are let go
     (drop() is called; the kit bakes it again when next needed). When the town has not been drawn for RELEASE_S (the house, a
     rift, the Tower), every onRelease() callback runs: the kits drop their pictures and free their meshes' GPU buffers; the next
     entry warms again from the queue.
   Switches: window.__HUB_GL = 0 the 2D town everywhere; 1 the GPU town on a software rasteriser (tests); window.__HUB_NOBUDGET = 1
   every queued bake at once (tests). Stats (load-independent counters for the perf report) in HubGPU.stats. */
globalThis.HubGPU = (() => {   /* (a global property, not a const: files loaded before this one may test typeof HubGPU safely) */
  'use strict';
  const RELEASE_S = 20, RELEASE_IDLE_S = 180, CAP_MB = 96, WARM_MS = 24, PLAY_MS = 4, WARM_FOR = 2.5;
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const win = k => { try { return typeof window !== 'undefined' ? window[k] : undefined; } catch (e) { return undefined; } };
  const lowFx = () => typeof st !== 'undefined' && st && !!st.lowFx;
  const FG = () => { try { const NM = self.NIDHOGG_MOVES; return NM && NM.FGFX ? NM.FGFX : null; } catch (e) { return null; } };
  const stats = { covers: 0, coverAt: 0, coverMs: 0, frames: 0, passes: 0, quads: 0, skipped: 0, bakes: 0, playBakes: 0, warmBakes: 0, bakeMs: 0, maxBakeMs: 0, pics: 0, picMB: 0, peakMB: 0, evicted: 0, releases: 0, warms: 0, painters: 0, passMs: 0 };
  /* ---- may the town use the GPU at all? (GLM for the bakes: real WebGL, not a software rasteriser unless forced) ---- */
  /* NO STALL ON FIRST ENTRY. GLM's shader is large (seconds to compile on a phone); compiling it inside a frame would freeze the
     town. So the town never asks GLM.ok() before the program exists: probe() learns from a throwaway context whether this is a real
     GPU and whether KHR_parallel_shader_compile is there; with it GLM.ready() compiles in the background (2D until it is done, under
     the "Building the town" cover for a new player); without it the one synchronous compile happens only behind a cover (the start-up
     loading screen's step for a returning player, cover() for a new one), never in a drawn town frame. */
  let PROBE = null;
  function probe() { if (PROBE) return PROBE; PROBE = { gl: false, soft: true, par: false }; try { if (typeof document === 'undefined') return PROBE; const cv = document.createElement('canvas'); cv.width = cv.height = 4;
      const gl = cv.getContext('webgl2') || cv.getContext('webgl'); if (!gl) return PROBE; const di = gl.getExtension('WEBGL_debug_renderer_info'), rn = String(di ? gl.getParameter(di.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
      PROBE = { gl: true, soft: /swiftshader|llvmpipe|software|softpipe/i.test(rn), par: (gl.getSupportedExtensions() || []).indexOf('KHR_parallel_shader_compile') >= 0 && win('__HUB_NOPAR') !== 1 };
      const lx = gl.getExtension('WEBGL_lose_context'); if (lx) lx.loseContext(); } catch (e) {} return PROBE; }
  /* may the town use the GPU now? (false while the shader is still compiling: the 2D art meanwhile) */
  let glState = null, glAt = 0, covered = false, held = false;
  function on() {
    const f = win('__HUB_GL'); if (f === 0 || typeof GLM === 'undefined') return false;
    if (glState && now() - glAt < 2000) return true;
    const P = probe(); if (!P.gl || (P.soft && f !== 1)) return (glState = false);
    let ok = false;
    try { if (GLM.compiled || typeof GLM.ready !== 'function') ok = GLM.ok(); else if (P.par) ok = GLM.ready(); else ok = false; if (ok) { unhold(); if (held) { held = false; try { if (globalThis.HubLand && typeof HubLand._reset === 'function') HubLand._reset(); } catch (e) {} } } ok = ok && (!GLM.soft || f === 1); } catch (e) { ok = false; }
    glState = ok; glAt = now(); return ok; }
  const unhold = () => { try { if (typeof GLM.hold === 'function') GLM.hold(false); } catch (e) {} };
  /* compile behind a cover, then bake what the view needs (ms): the start-up loading screen's step, and cover() */
  const fr = () => new Promise(r => requestAnimationFrame(() => r()));
  async function compileNow(maxMs) { const P = probe(), f = win('__HUB_GL'); if (f === 0 || !P.gl || (P.soft && f !== 1) || typeof GLM === 'undefined') return false; const t0 = now();
    if (typeof GLM.ready === 'function' && P.par) { while (!GLM.ready() && now() - t0 < (maxMs || 6000)) await fr(); if (GLM.compiled) unhold(); } else { unhold(); try { GLM.ok(); } catch (e) {} }
    glState = null; const ok = on();
    if (ok && held) { held = false; try { if (globalThis.HubLand && typeof HubLand._reset === 'function') HubLand._reset(); } catch (e) {} }   // (ground chunks painted in 2D while GLM was held: painted again)
    if (ok) warm(); return ok; }   // (the town's pictures queued as soon as the program exists)
  async function boot(ms) { if (await compileNow(6000)) { await preload(ms || 2500); } return jobs.size; }
  /* a new player's first entry (no start-up loading screen): a short "Building the town" cover over the compile and the first bakes */
  function coverEl(label) { const el = document.createElement('div'); el.className = 'stage-load boot-load';
    el.innerHTML = '<div class="sl-pic"></div><div class="sl-shade"></div><div class="sl-foot"><div class="sl-bar"><i></i></div><small class="sl-lbl"></small><p class="sl-tip"></p></div>';
    el.querySelector('.sl-lbl').textContent = label; el.querySelector('.sl-tip').textContent = 'Welcome to Cocopets Town'; document.body.appendChild(el);
    try { if (typeof LOAD_PICS !== 'undefined') LOAD_PICS.load('meadow').then(u => { const pic = el.querySelector('.sl-pic'); if (u) { pic.style.backgroundImage = `url("${u}")`; void pic.offsetWidth; pic.classList.add('in'); } else el.classList.add('noimg'); }); } catch (e) {} return el; }
  async function cover() { if (covered) return; covered = true; stats.covers++;
    const quiet = (() => { try { return !!navigator.webdriver && win('__HUB_COVER') !== 1; } catch (e) { return false; } })();
    if (quiet) { await compileNow(); return; }
    const el = coverEl('Building the town'), bar = el.querySelector('.sl-bar i'), set = u => { bar.style.transform = `scaleX(${Math.max(0, Math.min(1, u)).toFixed(3)})`; };
    stats.coverAt = now(); set(0.1); await fr(); await fr();   // (painted before anything heavy runs)
    await compileNow(6000); set(0.45);
    // the ground round the view painted now (on the GPU if the ground kit uses it), under the cover
    try { if (globalThis.HubLand && typeof HubLand.prewarm === 'function' && typeof hub !== 'undefined' && hub && typeof hubC !== 'undefined') { hubC.setTransform(hub.dpr, 0, 0, hub.dpr, 0, 0); HubLand.prewarm(hubC, hub.cam, hub.k, hub.W, hub.H); } } catch (e) {}
    set(0.5); await fr(); const n0 = Math.max(1, jobs.size); await preload(1500, n => set(0.5 + 0.5 * (1 - n / n0)));
    set(1); await fr(); el.classList.add('out'); stats.coverMs = now() - stats.coverAt; setTimeout(() => el.remove(), 450); }
  function needCover() { if (covered || win('__HUB_GL') === 0 || typeof GLM === 'undefined' || GLM.compiled) return; const P = probe(); if (!P.gl || (P.soft && win('__HUB_GL') !== 1)) return;
    try { if (typeof GLM.hold === 'function') { GLM.hold(true); held = true; } } catch (e) {}   // (no town kit compiles GLM inside a frame now: 2D until the cover's compile, or BootLoad's)
    setTimeout(() => { if (covered || GLM.compiled) return; try { if (typeof BootLoad !== 'undefined' && BootLoad.el && document.body.contains(BootLoad.el)) return; } catch (e) {} cover(); }, 0); }
  /* the live pass: FGFX usable (its own rule: real GPU, or forced) and not Fewer effects */
  function passOn() { if (win('__HUB_GL') === 0 || lowFx()) return false; const F = FG(); try { return !!(F && F.usable()); } catch (e) { return false; } }
  /* ---- the ground pass ---- */
  const painters = new Map();
  function ground(id, fn) { if (typeof fn === 'function') painters.set(String(id), fn); else painters.delete(String(id)); stats.painters = painters.size; }
  const V = { cam: null, k: 1, W: 0, H: 0, t: 0, dpr: 1, x0: 0, y0: 0, x1: 0, y1: 0,
    lift: lv => (globalThis.HubLand && typeof HubLand.lift === 'function') ? HubLand.lift(lv) : (lv || 0) * 70,
    inView(x0, y0, x1, y1) { return x1 > this.x0 && x0 < this.x1 && y1 > this.y0 && y0 < this.y1; },
    sx(x) { return (x - this.cam.x) * this.k + this.W / 2; }, sy(y) { return (y - this.cam.y) * this.k + this.H / 2; } };
  function view(cam, k, W, H, t, dpr) { V.cam = cam; V.k = k; V.W = W; V.H = H; V.t = t; V.dpr = dpr || 1; V.x0 = cam.x - W / 2 / k; V.x1 = cam.x + W / 2 / k; V.y0 = cam.y - H / 2 / k; V.y1 = cam.y + H / 2 / k; return V; }
  function groundPass(c, cam, k, W, H, t, dpr) {
    if (!painters.size) return false;
    if (!passOn()) { stats.skipped++; return false; }
    const F = FG(); const t0 = now(); view(cam, k, W, H, t, dpr);
    let Q = null; try { Q = F.begin(c, null); } catch (e) { return false; }
    if (!Q) return false;
    for (const [id, fn] of painters) { try { fn(Q, V); } catch (e) { if (!fn._err) { fn._err = 1; try { console.warn('HubGPU ground painter ' + id, e); } catch (e2) {} } } }
    const nq = ((Q.nl || 0) + (Q.ns || 0) + (Q.nwl || 0) + (Q.nws || 0)) / 6;
    if (!nq) { stats.skipped++; return false; }
    try { F.flush(c); } catch (e) { return false; }
    stats.passes++; stats.quads += nq; stats.passMs = stats.passMs * 0.9 + (now() - t0) * 0.1; return true;
  }
  /* ---- glows above the ground: one cached feathered disc per colour, laid 'lighter' (no GL per frame) ---- */
  const GLOWS = new Map();
  function glowPic(col) { let s = GLOWS.get(col); if (s) return s; if (typeof document === 'undefined') return null; s = document.createElement('canvas'); s.width = s.height = 64;
    const g = s.getContext('2d'), n = parseInt(String(col).slice(1, 7), 16) || 0, r = (n >> 16) & 255, gg = (n >> 8) & 255, b = n & 255, gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [u, a] of [[0, 1], [0.18, 0.78], [0.4, 0.38], [0.65, 0.12], [0.85, 0.03], [1, 0]]) gr.addColorStop(u, `rgba(${r},${gg},${b},${a})`);
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); GLOWS.set(col, s); return s; }
  function glow(c, X, Y, r, col, a, sy) { if (!(a > 0.004) || !(r > 0.5)) return; const s = glowPic(col || '#FFE9B0'); if (!s) return; const ry = r * (sy == null ? 1 : sy), ga = c.globalAlpha, op = c.globalCompositeOperation;
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, a) * ga; c.drawImage(s, X - r, Y - ry, r * 2, ry * 2); c.globalAlpha = ga; c.globalCompositeOperation = op; }
  /* ---- bakes ---- */
  const jobs = new Map(); let warmUntil = 0, lastFrame = 0, released = true;
  function bake(key, fn, o) { if (jobs.has(key) || typeof fn !== 'function') return; jobs.set(key, { key, fn, x: o && o.x, y: o && o.y, pri: (o && o.pri) || 0, t: now(), n: 0 }); }
  const queued = key => jobs.has(key);
  function pickJob(cam) { let best = null, bs = 1e18; for (const J of jobs.values()) { const d = J.x != null && cam ? Math.hypot(J.x - cam.x, J.y - cam.y) : 4000; const s = J.pri * 1e6 + d; if (s < bs) { bs = s; best = J; } } return best; }
  function runJobs(cam, budget) { const t0 = now(); let n = 0;
    while (jobs.size && (now() - t0 < budget || n === 0)) { const J = pickJob(cam); if (!J) break; const b0 = now(); let done = true;
      try { done = J.fn() !== false; } catch (e) { done = true; try { console.warn('HubGPU bake ' + J.key, e); } catch (e2) {} }
      const ms = now() - b0; stats.bakeMs += ms; if (ms > stats.maxBakeMs) stats.maxBakeMs = ms; J.n++;
      if (done || J.n > 40) { jobs.delete(J.key); stats.bakes++; if (warming()) stats.warmBakes++; else stats.playBakes++; }
      n++; if (n > 64) break; }
    return n; }
  const warming = () => now() < warmUntil;
  const warmFns = [];
  function onWarm(fn) { if (typeof fn === 'function' && !warmFns.includes(fn)) warmFns.push(fn); }   // (a kit queues what the town needs first)
  function warm(s) { warmUntil = Math.max(warmUntil, now() + (s || WARM_FOR) * 1000); stats.warms++; released = false; if (typeof HUB !== 'undefined' && HUB.pt) return; /* v721 PT: the new town has its own cover (25a3) and none of the old one's figures */ needCover(); if (!on()) return; const cam = (typeof hub !== "undefined" && hub) ? hub.cam : null; for (const fn of warmFns) { try { fn(cam); } catch (e) {} } }
  /* the core calls this at the top of every drawn town frame */
  function frame(cam) { stats.frames++; lastFrame = now(); released = false;
    if (!jobs.size || !on()) return;
    const budget = win('__HUB_NOBUDGET') === 1 ? 1e9 : warming() ? WARM_MS : PLAY_MS;
    runJobs(cam, budget); }
  /* the start-up loading screen (12b) and tests: run the queue for up to ms behind a cover; resolves with the jobs left */
  async function preload(ms, onStep) { warm((ms || 2500) / 1000 + 0.5); const t0 = now(), cam = (typeof hub !== "undefined" && hub) ? hub.cam : null, fr = () => new Promise(r => requestAnimationFrame(() => r()));
    let guard = 0; while (jobs.size && now() - t0 < (ms || 2500) && guard++ < 400) { runJobs(cam, 12); if (onStep) try { onStep(jobs.size); } catch (e) {} await fr(); }
    return jobs.size; }
  /* ---- pictures and memory ---- */
  const pics = new Map(); let bytes = 0, tick = 0;
  function pic(key, cv, drop) { const old = pics.get(key); if (old) { bytes -= old.b; pics.delete(key); }
    if (!cv) { stats.pics = pics.size; stats.picMB = bytes / 1048576; return null; }
    const b = (cv.width || 0) * (cv.height || 0) * 4; pics.set(key, { cv, b, drop, t: ++tick }); bytes += b; stats.pics = pics.size; stats.picMB = bytes / 1048576; if (stats.picMB > stats.peakMB) stats.peakMB = stats.picMB;
    if (bytes > CAP_MB * 1048576) evict(); return cv; }
  const dropFns = [];
  function onDrop(fn) { if (typeof fn === 'function' && !dropFns.includes(fn)) dropFns.push(fn); }   // (a kit told of every key let go: fn(key))
  const dropped = k => { for (const fn of dropFns) { try { fn(k); } catch (e) {} } };
  function unpic(key) { const p = pics.get(key); if (!p) return; pics.delete(key); bytes -= p.b; stats.pics = pics.size; stats.picMB = bytes / 1048576; }   // (a kit let a picture go itself)
  function touch(key) { const p = pics.get(key); if (p) p.t = ++tick; }
  function evict() { const L = [...pics.entries()].filter(([, p]) => typeof p.drop === 'function' || dropFns.length).sort((a, b) => a[1].t - b[1].t);
    for (const [k, p] of L) { if (bytes <= CAP_MB * 0.85 * 1048576) break; pics.delete(k); bytes -= p.b; stats.evicted++; if (typeof p.drop === 'function') try { p.drop(); } catch (e) {} dropped(k); }
    stats.pics = pics.size; stats.picMB = bytes / 1048576; }
  const ready = key => pics.has(key);
  /* ---- release when the town is left ---- */
  const relFns = [];
  function onRelease(fn) { if (typeof fn === 'function' && !relFns.includes(fn)) relFns.push(fn); }
  function release(why) { jobs.clear(); for (const fn of relFns) { try { fn(why); } catch (e) {} } for (const [k, p] of pics) { if (typeof p.drop === 'function') try { p.drop(); } catch (e) {} dropped(k); } pics.clear(); bytes = 0; stats.pics = 0; stats.picMB = 0; stats.releases++; released = true; warmUntil = 0; }
  /* (a stage running — a rift, the Tower, a mini-game — wants the memory: let go after RELEASE_S; the house or a menu only after
     RELEASE_IDLE_S, so a quick visit indoors does not cost a re-warm) */
  const stageOn = () => { try { return typeof arc !== 'undefined' && !!arc.game; } catch (e) { return false; } };
  if (typeof setInterval !== 'undefined') setInterval(() => { if (released || !lastFrame) return; const away = (now() - lastFrame) / 1000; if (away > RELEASE_IDLE_S || (away > RELEASE_S && stageOn()) || win('__HUB_RELEASE_NOW') === 1) release('away'); }, 5000);
  return { on, passOn, onWarm, boot, cover, probe, onDrop, unpic, ground, groundPass, glow, glowPic, bake, queued, frame, warm, preload, pic, touch, ready, onRelease, release, view: () => V, stats, get warming() { return warming(); }, get jobs() { return jobs.size; }, get released() { return released; } };
})();
