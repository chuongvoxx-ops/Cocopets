/* ---------- HD: the Ancient Forest's art kit (AF_ART, 30a2) at work in the rifts (v639 HD; docs/HD-RIFTS.md is the guide) ----------
   The user: "upgrade the graphics of rift 0 to 12 up to the standard of the ancient forest while still keeping the core design and the art
   direction in each dungeon the same, including the transitional mechanics / machines". Only what is SEEN changes: no rule, map, hit area, timing or
   number is touched from here.
     HD.rift(id, { light: (X, self) => name, cap })      a rift that is drawn this way; light: a name of AF_ART.LIGHTS (HD.light adds one) for the stage now made
     (o.when(X, self) -> false: this stage stays as it was; o.solo: the rift's old loading jobs are left out)
     HD.light(name, { l, key, sky, gnd, rim, shade, ink })   a light of its own (30a2 LIGHTS says what each is)
     HD.use(id, name, o)     a part of a rift's picture. All optional; ctx = { X, self, H, S (the stage's spec), F, land (its biome), stage (index or 'gate'), low, C (the Belfry's own context: BEL.ctx) }:
         jobs(ctx) -> [fn]        run one by one behind the loading screen (AF_ART is open)          start(ctx)     the stage is made
         update(dt, ctx)          play only (not in a pause or a cinematic)                          under(c, ctx)  first of the ground pass, each frame
         ground(c, ctx)           last of the ground pass (over the stage's own ground art)          over(c, ctx)   over everything that stands (weather, haze)
         leave(ctx)               the stage has ended: let go of everything
     HD.chunk(id, fn)        fn(c, M, cx, cy, T, k, ctx) paints one ground picture whole (8 x 8 tiles: floors, drops, walls; 20e's chunk, whose clip and scale are set:
                              c is in px, T a tile) -> true; false or an error: the engine's own painter, as ever
     HD.on(id?)              is the stage now running drawn this way (id: and is it this rift)?      HD.gpu() can the kit draw?      HD.ctx() the running stage's
     HD.pic(key, src, o)     AF_ART.bake under the owner 'hd' (`${id}:${key}`)                       HD.draw(c, pic, wx, wy, frame, alpha) at a world place, at the camera's zoom
   window.__HD = 0 is the old look everywhere (tests, comparisons). No WebGL2 or a software rasteriser (unless __AF_GL = 1): the old look too, whole. ---------- */
var HD = (() => {
  const W1 = typeof window !== 'undefined' ? window : {}, RIFTS = new Map(), PARTS = new Map(), CHUNK = new Map(), have = typeof AF_ART !== 'undefined';
  let GONE = 0, CTX = null, bad = new Set();
  const low = () => { try { return !!(typeof st !== 'undefined' && st && st.lowFx); } catch (e) { return false; } };
  const gpu = () => have && W1.__HD !== 0 && AF_ART.usable();
  const say = (n, e) => { const k = n + '|' + (e && e.message); if (bad.has(k)) return; bad.add(k); try { console.error('HD ' + n, e); } catch (q) {} };
  const parts = id => PARTS.get(id) || [], each = (f, ...a) => { if (!CTX) return; for (const p of parts(CTX.id)) if (p[f]) { try { p[f](...a, CTX); } catch (e) { say(p.name + '.' + f, e); } } };
  /* v655: a phone that runs out of memory closes the whole page, and says nothing. So: a note is left while an HD stage loads and taken away once it stands (or the page is left in the ordinary way); found at the next start, the page was closed in the middle of it, and that stage opens LIGHTER from then on: its pictures at 0.75 of their sharpness (a little over half the memory) */
  const LK = 'cocopets_hd_loading', LL = 'cocopets_hd_lite2' /* v656: (what v655 wrote down is forgotten: the lobby is cleared first now, so a stage gets its full sharpness again) */, get = k => { try { return W1.localStorage ? localStorage.getItem(k) : null; } catch (e) { return null; } }, put = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} };
  let LITES = {}, NOTE = 0, LEFT = 0, CLOSED = null, KEY = ''; try { LITES = JSON.parse(get(LL) || '{}') || {}; } catch (e) { LITES = {}; } { const k = get(LK); if (k) { put(LK, null); const [q, at] = k.split('#'), out = /^left/.test(at || ''); if (!out) { LITES[q] = Math.min(3, (LITES[q] || 0) + 1); put(LL, JSON.stringify(LITES)); } CLOSED = { q, at: at || '', n: LITES[q] || 0 }; } }
  /* v656: the note also says how far the loading was (12b: mark), each time it goes on; the next loading screen shows it in small print, so that a photograph of it tells where a phone gave up. Closed a second time: half the sharpness; a third time: the jobs round that place are left out (they are made in play, if at all) */
  const lite = () => { try { return W1.__HD_LITE != null ? +W1.__HD_LITE : (CTX && LITES[CTX.id + '|' + CTX.stage]) || 0; } catch (e) { return 0; } }, note = k => { NOTE = k ? 1 : 0; put(LK, k || null); };
  if (W1.addEventListener) W1.addEventListener('pagehide', () => { if (NOTE) note(null); });
  const res = X => { const T = X.TS ? X.TS() : 47; return T * Math.max(1, Math.round(T * Math.min(X.SK ? X.SK() : 1, 1.5) * DRAWK.world /* v680 */)) / T * (low() ? 0.6 : lite() > 1 ? 0.55 : lite() ? 0.75 : 1); };
  /* v665 LY (the user: "sometimes their attacks are behind environmental layers"): the parts that are LAND: what they paint in the ground pass (hedges, rims, borders, bridges, undergrowth) is ground, however late in the pass
     it was painted. While an Anima is there 20b has it painted first (land(c)), under the Anima's fire and ice; the warnings, the monsters' and the machines' own ground (every other part) stay where they were, over it */
  const LANDS = new Set(['ground', 'void', 'sky', 'sea', 'props', 'props1', 'props2']); let LAID = null;
  const eachOf = (f, land, c) => { if (!CTX) return; for (const p of parts(CTX.id)) if (p[f] && LANDS.has(p.name) === land) { try { p[f](c, CTX); } catch (e) { say(p.name + '.' + f, e); } } };
  function land(c) { if (!CTX || !gpu() || LAID) return false; LAID = CTX; AF_ART.setRes(res(CTX.X)); AF_ART.pump(3); eachOf('under', true, c); eachOf('ground', true, c); return true; }
  function end() { const was = CTX; if (!was) return; note(was.id + '|' + was.stage + '#left'); { const my = ++LEFT; setTimeout(() => { if (my === LEFT && NOTE) note(null); }, 9000); } /* v656: (the way out counts too: nothing gets lighter by it, only told) */ each('leave'); GONE = Date.now(); CTX = null; if (have) AF_ART.leave(); }
  function begin(id, X, self, H) {
    end(); const R = RIFTS.get(id); if (!R || !have || W1.__HD === 0 || !X || !X.F) return null; if (R.when && !R.when(X, self)) return null; /* v650 HD: (a rift of which only some stages are drawn this way yet: Rift 8's gate, 35e3) */ const S = (self && self.S) || {};
    const c = { id, X, self, H, S, F: X.F, land: S.biome || X.F.biome, stage: X.F.rift ? X.F.rift.stage : 0, low: low(), C: null }; try { c.C = typeof BEL !== 'undefined' && id === 'belfry' ? BEL.ctx(X) : null; } catch (e) {}
    let light = 'lower'; try { light = (typeof R.light === 'function' ? R.light(X, self) : R.light) || light; } catch (e) { say('light', e); }
    CTX = c; const rs = res(X); CTX = null; LEFT++; note(KEY = id + '|' + c.stage);
    AF_ART.enter({ cap: low() ? 9e6 : R.cap || 22e6, light, res: rs, ranges: typeof R.ranges === 'function' ? R.ranges(c) : R.ranges }); if (!AF_ART.usable()) { AF_ART.leave(); note(null); return null; }
    c.light = light; CTX = c; each('start'); return c;
  }
  /* the rift's own stage hook (20m: Rf.everyStage) and its loading jobs (Rf.preload), wrapped once */
  function wrap(id) { const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID[id]; if (!Rf || Rf.__hd) return; Rf.__hd = 1; const es = Rf.everyStage, pl = Rf.preload;
    Rf.everyStage = function (X, self, H) { const a = (es && es.apply(this, arguments)) || {}, c = begin(id, X, self, H); if (!c) return a; const mine = () => CTX === c;
      return Object.assign({}, a, {
        update(dt) { if (a.update) a.update(dt); if (mine()) each('update', dt); },
        drawGround(cv) { const early = LAID === c; LAID = null; /* v665 LY */ if (mine()) { if (early) eachOf('under', false, cv); else { AF_ART.setRes(res(X)); AF_ART.pump(3); each('under', cv); } } if (a.drawGround) a.drawGround(cv); if (mine()) { if (early) eachOf('ground', false, cv); else each('ground', cv); } },
        drawOver(cv) { if (a.drawOver) a.drawOver(cv); if (mine()) each('over', cv); } }); };
    Rf.preload = function (P) { let L = []; const R0 = RIFTS.get(id), solo = CTX && CTX.id === id && R0 && R0.solo; /* v650 HD: (solo: nothing of the old look is made at all) */ try { L = (!solo && pl && pl.apply(this, arguments)) || []; } catch (e) {} if (!CTX || CTX.id !== id) return L; AF_ART.setRes(res(CTX.X)); /* (the stage was made before the screen was laid out) */ const J = []; for (const p of (parts(id)).slice().sort((a, b) => (b.early ? 1 : 0) - (a.early ? 1 : 0)) /* v650 HD: (a part with `early`: what must be whole before anything else, a guard's body: on a slow device the loading screen ends at its cap with the last of the list undone) */) if (p.jobs) { try { for (const j of p.jobs(CTX, P) || []) { j.part = p.name; J.push(j); } } catch (e) { say(p.name + '.jobs', e); } }
      return J.concat(L, [() => { AF_ART.jobs().forEach(j => { try { j(); } catch (e) {} }); }]); }; }
  const S = {
    __parts: parts, gpu, mem: () => (have ? Object.assign(AF_ART.mem(), { why: AF_ART.S.why }) : null), on: id => !!CTX && gpu() && (!id || CTX.id === id), ctx: () => CTX, end, low, lite, /* v656: how long (ms) the chart of the world should still wait: a phone gives a stage's 200 MB back a moment after they are let go, and the chart takes 60 to 120 of its own */ rest() { return Math.max(0, 900 - (Date.now() - GONE)); }, mark(t) { if (NOTE && CTX) put(LK, KEY + '#' + t); }, told() { const c = CLOSED; if (!c) return ''; return `Last time this closed at: ${c.q.replace('|', ' ')} ${c.at || 'start'}${c.n ? ' · now lighter ' + c.n : ''}`; }, skip(j, n) { const c = CLOSED; if (lite() < 3 || !c || c.q !== KEY) return false; const m = c.at.match(/^(\d+) of (\d+)/); return !!m && +m[2] === n && j >= +m[1] - 3 && j < +m[1] + 14; },
    loaded() { if (CTX && (CTX.id === 'library' || (CTX.id === 'moon' || CTX.id === 'basilica') && !(CTX.F.rift && CTX.F.rift.gate)) && have && AF_ART.rest) AF_ART.rest(); /* v723 */ if (NOTE) S.mark('play'); if (NOTE) setTimeout(() => { if (NOTE && !S.loading()) note(null); }, 4000); } /* (12b: the stage stands; the first seconds of play count as loading too) */,
    rift(id, o) { RIFTS.set(id, o || {}); wrap(id); }, light(name, d) { if (have) AF_ART.LIGHTS[name] = d; return name; },
    use(id, name, o) { const L = PARTS.get(id) || []; if (!PARTS.has(id)) PARTS.set(id, L); const i = L.findIndex(p => p.name === name); o.name = name; if (i >= 0) L[i] = o; else L.push(o); return o; },
    chunk(id, fn, o) { fn.quick = o && o.quick; fn.open = o && o.open; fn.lay = o && o.lay; fn.lays = o && o.lays; fn.box = o && o.box; CHUNK.set(id, fn); },
    /* v654 HD: a rift whose ground was painted whole behind the loading screen and is kept by its own part (381): lay(c) puts this frame's ground down and says true (the engine then makes and keeps no ground pictures of its own); lays() -> will it? */
    lays() { const f = CTX && gpu() && CHUNK.get(CTX.id); try { return !!(f && f.lays && f.lays()); } catch (e) { say('lays', e); return false; } }, lay(c) { const f = CTX && gpu() && CHUNK.get(CTX.id); if (!f || !f.lay) return false; c.save(); let ok = false; try { ok = f.lay(c, CTX) === true; } catch (e) { say('lay', e); } c.restore(); return ok; }, open() { const f = CTX && CHUNK.get(CTX.id); return !!(f && f.open && f.open()); },   /* (o.open() -> true: its pictures leave the backdrop showing behind the walls) */ quick() { const f = CTX && CHUNK.get(CTX.id); return !!(f && f.quick && f.quick()); },   /* (o.quick() -> true: in play fn gives a stand-in at once and paints the picture over the next frames, so the engine may ask for all it sees) */
    /* v654: o.box(M, cx, cy, P, ctx) -> what is painted of a ground picture of P x P pixels: [x0, y0, x1, y1] (whole pixels), [] nothing, null all of it. Its canvas is made that large only (20e), the bare void costs neither memory nor paint */
    box(M, cx, cy, P) { const f = CTX && gpu() && CHUNK.get(CTX.id); if (!f || !f.box) return null; try { return f.box(M, cx, cy, P, CTX) || null; } catch (e) { say('box', e); return null; } },
    /* behind the loading screen? (a draw of the loading screen's own list used to end it for the grounds: every picture after that was painted in the first seconds of play) */ loading() { try { return arc.state === 'loading'; } catch (e) { return false; } },
    /* how many ground pictures the stage may keep: all of them if they come to no more than 40 MB (a stage of islands does: nothing is painted in play), else as many as fit; 0: nobody knows (20b's own number) */
    room(M, P) { const f = CTX && gpu() && CHUNK.get(CTX.id); if (!f || !f.box || !M || !M.G) return 0; if (CTX.room && CTX.room.M === M && CTX.room.P === P) return CTX.room.n; let b = 0, n = 0; for (let y = 0; y * 8 < M.MH; y++) for (let x = 0; x * 8 < M.MW; x++) { const q = S.box(M, x, y, P); if (q && !q.length) continue; n++; b += q ? (q[2] - q[0]) * (q[3] - q[1]) * 4 : P * P * 4; } const cap = low() || lite() ? 24e6 : 40e6; CTX.room = { M, P, mb: b / 1e6, n: b <= cap ? 999 : Math.floor(n * cap / b) }; return CTX.room.n; },
    /* (20e chunk asks) */
    paint(c, M, cx, cy, T, k) { if (!CTX || !gpu()) return false; const f = CHUNK.get(CTX.id); if (!f) return false; c.save(); let ok = false; try { ok = f(c, M, cx, cy, T, k, CTX) === true; } catch (e) { say('chunk', e); } c.restore(); return ok; },
    /* (20m ents asks) a part's ents(out, ctx): out.push([foot's y, { x, y, draw(c, Xs, Ys, T) }]) */
    ents(out) { if (CTX && gpu()) for (const p of parts(CTX.id)) if (p.ents) { const n = out.length; try { p.ents(out, CTX); } catch (e) { say(p.name + '.ents', e); } if (!LANDS.has(p.name)) for (let i = n; i < out.length; i++) if (out[i][1]) out[i][1].hdOwn = 1; /* v665 LY: (a boss's own pieces: never laid back) */ } },
    land /* v665 LY */,
    pic: (key, src, o) => AF_ART.bake('hd:' + key, src, o),
    draw(c, pic, wx, wy, frame, alpha) { const X = CTX && CTX.X; return !!X && AF_ART.draw(c, pic, X.sx(wx), X.sy(wy), X.Tz(), frame || 0, alpha); },
  };
  /* a new game of any kind ends the last stage's pictures (20n's releaseStale does the same for its own) */
  try { const G = typeof GAMES !== 'undefined' && GAMES.dungeon; if (G && G.create && !G.__hd) { const c0 = G.create; G.__hd = 1; G.create = function () { end(); const g = c0.apply(this, arguments); if (g && !g.__hd) { const d = g.destroy; g.__hd = 1; g.destroy = function () { if (CTX) end(); return d && d.apply(this, arguments); }; } return g; }; } } catch (e) {}
  return S;
})();
if (typeof window !== 'undefined') window.HD = HD;

/* ---------- the Drowned Belfry (Rift 1): its lights and its programs. Its parts are the files 31b*: ---------- */
/* the sea's cold light down through broken vaults; the foundry's furnace glow against the dark water; the storm's pale sky; the hall's moon through its oculus */
HD.light('belchurch', { l: [-0.60, -0.14, 0.79], key: [1.18, 1.36, 1.30], sky: [0.30, 0.46, 0.52], gnd: [0.12, 0.26, 0.28], rim: [0.45, 0.95, 0.92], shade: [0.07, 0.18, 0.24], ink: [0.03, 0.07, 0.09] });
HD.light('belfoundry', { l: [-0.60, -0.14, 0.79], key: [1.52, 1.10, 0.74], sky: [0.26, 0.32, 0.40], gnd: [0.40, 0.20, 0.09], rim: [1.0, 0.62, 0.30], shade: [0.10, 0.10, 0.17], ink: [0.05, 0.04, 0.06] });
HD.light('belstorm', { l: [-0.60, -0.14, 0.79], key: [1.16, 1.26, 1.46], sky: [0.40, 0.50, 0.66], gnd: [0.16, 0.20, 0.30], rim: [0.72, 0.86, 1.05], shade: [0.11, 0.15, 0.28], ink: [0.05, 0.06, 0.11] });
HD.light('belhall', { l: [-0.60, -0.14, 0.79], key: [1.42, 1.44, 1.30], sky: [0.40, 0.54, 0.62], gnd: [0.20, 0.34, 0.34], rim: [0.55, 0.98, 0.95], shade: [0.12, 0.22, 0.32], ink: [0.05, 0.08, 0.11] });
if (typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.belfry) {
  HD.rift('belfry', { cap: 24e6, /* (a stage's own programs only: Varkul and Kharrox in 1 and 2, Nhalu and Uldroth in 5 and 7, a gate's beast in 0, 3 and 6: 31b10) */
    ranges: c => ['core', 'belworld', 'belprops', 'belmech', 'belmons'].concat(c.stage === 1 || c.stage === 2 ? 'belboss1' : c.stage === 5 || c.stage === 7 ? 'belboss2' : [], typeof BEL_GUARDS !== 'undefined' && BEL_GUARDS ? BEL_GUARDS.ranges(c.stage) : []),
    light: (X, self) => { const S = (self && self.S) || {}, b = S.biome || X.F.biome; return b === 'belfoundry' ? 'belfoundry' : b === 'belstorm' || b === 'belplat' ? 'belstorm' : b === 'belnave' ? 'belchurch' : b === 'belcistern' ? 'belchurch' : 'belhall'; } });
}
/* ---------- the Garden of Unborn Stars (Rift 2, v649 HD): a forest that grows eggs under three unmoving moons. Its parts are the files 32*: ---------- */
/* the cream moon's key from the upper left, plum night in the shadows, a rose rim from the second moon, jade off the moss; section 2 aquamarine, section 3 sapphire (20p3 LIGHT) */
HD.light('gargrove', { l: [-0.60, -0.14, 0.79], key: [1.46, 1.32, 1.14], sky: [0.44, 0.36, 0.60], gnd: [0.16, 0.30, 0.24], rim: [1.05, 0.52, 0.88], shade: [0.17, 0.10, 0.25], ink: [0.08, 0.04, 0.11] });
HD.light('garjade', { l: [-0.60, -0.14, 0.79], key: [1.36, 1.40, 1.22], sky: [0.28, 0.54, 0.54], gnd: [0.12, 0.34, 0.26], rim: [0.52, 1.05, 0.90], shade: [0.06, 0.20, 0.20], ink: [0.03, 0.08, 0.08] });
HD.light('garsapph', { l: [-0.60, -0.14, 0.79], key: [1.34, 1.34, 1.40], sky: [0.30, 0.40, 0.72], gnd: [0.12, 0.24, 0.34], rim: [0.50, 0.70, 1.25], shade: [0.08, 0.11, 0.30], ink: [0.03, 0.05, 0.13] });
if (typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.garden) {
  HD.rift('garden', { cap: 24e6, /* stages 0, 3, 6 the dungeons (a guard's beast each), 1, 4, 7 the puzzles, 2, 5, 8 the bosses: Orrubel and Ambrel (garboss1), Calyx (garboss2) */
    ranges: c => ['core', 'garworld', 'garprops', 'garmech', 'garmons'].concat(c.stage === 2 || c.stage === 5 ? 'garboss1' : c.stage === 8 ? 'garboss2' : [], typeof GAR_GUARDS !== 'undefined' && GAR_GUARDS ? GAR_GUARDS.ranges(c.stage) : []),
    light: (X, self) => { const S = (self && self.S) || {}, b = S.biome || X.F.biome; return b === 'garden3' ? 'garsapph' : b === 'garden2' ? 'garjade' : 'gargrove'; } });
}
/* ---------- the Mouth Beneath the Dunes (Rift 3, v650 HD): a desert swallowed by a fossil jaw. Its parts are the files 34*: ---------- */
/* section 1: a low amber sun under the jaw, violet shadows, a rose sky; section 2: the white noon sun of the Rust Flats, rust shadows, pink off the crystals; section 3: a cold moon, navy shadows, a green rim from the fireflies (20r2's three lights) */
HD.light('dundusk', { l: [-0.60, -0.14, 0.79], key: [1.66, 1.26, 0.86], sky: [0.46, 0.34, 0.52], gnd: [0.40, 0.26, 0.14], rim: [1.10, 0.62, 0.44], shade: [0.22, 0.11, 0.24], ink: [0.09, 0.05, 0.08] });
HD.light('dunnoon', { l: [-0.52, -0.12, 0.85], key: [1.72, 1.52, 1.24], sky: [0.44, 0.50, 0.62], gnd: [0.46, 0.22, 0.12], rim: [1.12, 0.52, 0.86], shade: [0.26, 0.09, 0.08], ink: [0.10, 0.04, 0.03] });
HD.light('dunnight', { l: [-0.60, -0.14, 0.79], key: [1.10, 1.24, 1.60], sky: [0.26, 0.36, 0.70], gnd: [0.12, 0.20, 0.34], rim: [0.52, 1.10, 0.56], shade: [0.06, 0.09, 0.26], ink: [0.03, 0.04, 0.11] });
if (typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.dunes) {
  HD.rift('dunes', { cap: 24e6, /* stages 0, 3, 6 the dungeons (a guard each), 1 the Sandstorm Flight, 4 the Echo Chamber, 7 the Grub Mounds, 2 Sarrukh and 5 Oneira (dunboss1), 8 Thul-Ammon (dunboss2) */
    ranges: c => ['core', 'dunworld', 'dunprops', 'dunmech', 'dunmons'].concat(c.stage === 2 || c.stage === 5 ? 'dunboss1' : c.stage === 8 ? 'dunboss2' : [], typeof DUN_GUARDS !== 'undefined' && DUN_GUARDS ? DUN_GUARDS.ranges(c.stage) : []),
    light: (X, self) => { const S = (self && self.S) || {}, b = S.biome || X.F.biome; return b === 'nightdune' ? 'dunnight' : b === 'mesa' ? 'dunnoon' : 'dundusk'; } });
}
/* ---------- the Sepulchre of Borrowed Hours (Rift 4, v653 HD): a royal tomb that repeats the same seconds. Its parts are the files 37*: ---------- */
/* the Clockless Halls: a warm key of old gold in a blue-black tomb, violet in the rims; the Hall in Two Ages: a high white sun on ivory and silver; the Drowsing Orrery: aqua moonlight, dream rose in the rims;
   the Borrowed Stairs: a cold violet key out of the void (20s4 LIGHT, 20s5) */
HD.light('sephalls', { l: [-0.60, -0.14, 0.79], key: [1.56, 1.30, 0.92], sky: [0.28, 0.32, 0.52], gnd: [0.24, 0.18, 0.12], rim: [1.02, 0.74, 0.38], shade: [0.09, 0.10, 0.22], ink: [0.03, 0.04, 0.08] });
HD.light('sepages', { l: [-0.54, -0.14, 0.83], key: [1.58, 1.46, 1.26], sky: [0.52, 0.60, 0.76], gnd: [0.42, 0.34, 0.22], rim: [0.94, 0.80, 0.56], shade: [0.24, 0.22, 0.34], ink: [0.12, 0.10, 0.12] });
HD.light('seporrery', { l: [-0.60, -0.14, 0.79], key: [1.18, 1.44, 1.46], sky: [0.26, 0.44, 0.56], gnd: [0.12, 0.26, 0.30], rim: [1.02, 0.60, 0.82], shade: [0.05, 0.15, 0.22], ink: [0.02, 0.06, 0.09] });
HD.light('sepstairs', { l: [-0.60, -0.14, 0.79], key: [1.22, 1.12, 1.56], sky: [0.36, 0.26, 0.64], gnd: [0.18, 0.10, 0.32], rim: [0.92, 0.60, 1.38], shade: [0.11, 0.06, 0.25], ink: [0.04, 0.02, 0.09] });
if (typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.sepulchre) {
  HD.rift('sepulchre', { cap: 24e6, /* stages 0, 4, 7 the dungeons (a guard each), 1 the Hour Court, 2 the Borrowed Beast, 5 the Three Statues, 8 the Rolling Hour, 3 Threnn and 6 Vaul (sepboss1), 9 Khyros (sepboss2) */
    ranges: c => ['core', 'sepworld', 'sepprops', 'sepmech', 'sepmons'].concat(c.stage === 3 || c.stage === 6 ? 'sepboss1' : c.stage === 9 ? 'sepboss2' : [], typeof SEP_GUARDS !== 'undefined' && SEP_GUARDS ? SEP_GUARDS.ranges(c.stage) : []),
    light: (X, self) => { const S = (self && self.S) || {}, b = S.biome || X.F.biome; return b === 'borrowed' ? 'sepstairs' : b === 'orrery' ? 'seporrery' : b === 'twoages' ? 'sepages' : 'sephalls'; } });
}
/* v654 HD: Rift 5, the Pale Aurora: a cold moon over the glacier with the aurora's green in every rim; the ruins right under the lights, green and rose; the summit's white storm with one low amber sun */
HD.light('aurglacier', { l: [-0.60, -0.14, 0.79], key: [1.14, 1.32, 1.60], sky: [0.26, 0.40, 0.66], gnd: [0.12, 0.26, 0.34], rim: [0.42, 1.18, 0.90], shade: [0.05, 0.11, 0.26], ink: [0.02, 0.04, 0.10] });
HD.light('aurobs', { l: [-0.58, -0.14, 0.80], key: [1.10, 1.44, 1.32], sky: [0.26, 0.48, 0.50], gnd: [0.28, 0.20, 0.32], rim: [1.10, 0.62, 0.94], shade: [0.05, 0.13, 0.20], ink: [0.02, 0.06, 0.09] });
HD.light('aursummit', { l: [-0.64, -0.12, 0.76], key: [1.62, 1.36, 1.08], sky: [0.50, 0.58, 0.72], gnd: [0.34, 0.36, 0.44], rim: [1.30, 0.82, 0.40], shade: [0.20, 0.25, 0.42], ink: [0.08, 0.11, 0.20] });
if (typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.aurora) {
  HD.rift('aurora', { cap: 24e6, /* stages 0, 3, 7 the dungeons (a guard each), 1 the Windbreak Crossing, 4 the Avalanche Galleries, 6 Whiteout Ascent, 2 Thul and 5 Nivora (aurboss1), 8 Ahuul (aurboss2) */
    ranges: c => ['core', 'aurworld', 'aurprops', 'aurmech', 'aurmons'].concat(c.stage === 2 || c.stage === 5 ? 'aurboss1' : c.stage === 8 ? 'aurboss2' : [], typeof AUR_GUARDS !== 'undefined' && AUR_GUARDS ? AUR_GUARDS.ranges(c.stage) : []),
    light: (X, self) => { const S = (self && self.S) || {}, b = S.biome || X.F.biome; return b === 'whiteout' ? 'aursummit' : b === 'observatory' ? 'aurobs' : 'aurglacier'; } });
}
/* v719 HD: Rift 6, the Yuggoth Engine: a cold key on the torn hull with the void's violet in every rim; the vaults' white lamps, teal from the coolant below; the core's warm key, red where light goes through flesh, amber rims. Its parts are the files 39*: */
HD.light('yugwreck', { l: [-0.60, -0.14, 0.79], key: [1.30, 1.34, 1.56], sky: [0.30, 0.26, 0.52], gnd: [0.26, 0.12, 0.34], rim: [0.98, 0.52, 1.42], shade: [0.10, 0.06, 0.22], ink: [0.04, 0.02, 0.09] });
HD.light('yugcool', { l: [-0.58, -0.14, 0.80], key: [1.32, 1.52, 1.52], sky: [0.26, 0.42, 0.50], gnd: [0.08, 0.36, 0.34], rim: [0.42, 1.24, 1.12], shade: [0.04, 0.13, 0.17], ink: [0.02, 0.05, 0.07] });
HD.light('yugheart', { l: [-0.60, -0.14, 0.79], key: [1.56, 1.24, 1.12], sky: [0.40, 0.24, 0.42], gnd: [0.44, 0.14, 0.16], rim: [1.38, 0.74, 0.46], shade: [0.20, 0.06, 0.16], ink: [0.08, 0.02, 0.06] });
if (typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.yuggoth) {
  HD.rift('yuggoth', { cap: 24e6, /* stages 0, 3, 7 the dungeons (a guard each), 1 the Conductor Hunt, 4 the Spinning Coil, 6 the Meltdown Run, 2 Kh'aal and 5 Ix-Vorra (yugboss1), 8 Nyar'zhul (yugboss2) */
    ranges: c => ['core', 'yugworld', 'yugprops', 'yugmech', 'yugmons'].concat(c.stage === 2 || c.stage === 5 ? 'yugboss1' : c.stage === 8 ? 'yugboss2' : [], typeof YUG_GUARDS !== 'undefined' && YUG_GUARDS ? YUG_GUARDS.ranges(c.stage) : []),
    light: (X, self) => { const S = (self && self.S) || {}, b = S.biome || X.F.biome; return b === 'engineheart' ? 'yugheart' : b === 'coolant' ? 'yugcool' : 'yugwreck'; } });
}
