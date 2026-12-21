// (v618 AK) the Anklets' shooting-star trail has soft edges (the user, v616 on an iPhone: "the edge of the trail when the pet shoots
// through the giant ring at the end of the anklet combo is sharp and cropped off"). The game's own runtime (DunWeapon + ANKLETS_RT, no
// dungeon) is driven through the eight-hit chain to hit 8's flight at 60 frames a second; at moments through the flight and after it (the
// wake outliving the dash), for flights in four directions (level, diagonal, down, up-left), on the GPU (FGFX) and in 2D, the trail alone is
// drawn on a black canvas (the hoop, the rings, the blasts held back) and every lit pixel is checked: no cliff, i.e. no pixel of brightness
// >= 48 (64 with all effects: the painter's own embers and flames flicker by the clock) whose neighbour 2 px away in any of 16 directions is <= 6 while the pixel 2 px the other way keeps >= 0.6 of it (the edge of a lit
// area, not a thin filament: a quad or strip cut through its own glow, a square end cap at the head or the tail, a stroked edge). And across
// the body's middle the light falls from 0.8 of its peak to 0.05 over >= 4 px on both sides. Every element with Fewer effects (the comet
// itself: its wake, head, dark core, Nezha's silk) and, with all effects, the elements whose bits are glows (thunder's forks, fire's flames;
// hearts, shards, leaves, chips, feathers and bubbles are crisp sprites by design); reduced motion too.
// usage: HTML=test.html [OUT=/abs/prefix] node tests/_anklets-trail.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } }); page.setDefaultTimeout(900000);
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (/Anklets GL|Nidhogg GFX/i.test(m.text())) errors.push(m.text().slice(0, 300)); });
  await page.addInitScript(() => { window.__WP_GL = 1; window.__NG_GL = 1; window.__AK_GL = 1; });
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + path.resolve(process.env.HTML || 'test.html')); await page.waitForFunction(() => window.__pp, null, { timeout: 900000 });
  const out = await page.evaluate(async (want) => {
    const P = window.__pp; P.quickStart('Bot'); const st = P.st, W = window.WEAPONS, R = [], ok = (n, c, i) => R.push([c ? 'PASS' : 'FAIL', n, i === undefined ? '' : JSON.stringify(i)]);
    const FG = self.NIDHOGG_MOVES.FGFX, gpu = FG.usable(); ok('the FGFX painter is usable (the GPU path is tested)', gpu);
    const CW = 760, CH = 620, TZ = 80, shots = {};
    const mk = (tgt) => { const me = { x: 0, y: 0, ax: 1, ay: 0, dead: false, r: 0.3, face: 1, z: 0 }, g = { t: 0, won: false }, mons = [{ x: tgt[0], y: tgt[1], r: 0.38, hp: 1e9, maxhp: 1e9, i: 0 }];
      const H = { me, g, mons, pet: () => st, los: () => true, solidAt: () => false, clear: () => true, hazardAt: () => false, part() {}, ring() {}, sparks() {}, text() {}, shake() {}, sfx: { note() {}, hiss() {}, chime() {}, whoosh() {} }, vehOn: () => false, fd: () => null, shotSpeed: () => 11, elCol: () => '#FFC21A',
        hitMon: (m, d) => d, sx: x => x * TZ + CW / 2 - tgt[0] * TZ * 0.45, sy: y => y * TZ + CH / 2 - tgt[1] * TZ * 0.45, Tz: () => TZ, size: () => 0.8 };
      const w = W.newW(W.BY_ID.AN10, 'test'); w.k = 10; H.wep = () => w; const D = window.DunWeapon.create(H); D.update(0); return { H, D, me, g, mons }; };
    const toFlight = (h) => { let n = 0, next = 0; for (let f = 0; f < 4800 && !h.D.AK.A.fl; f++) { if (n < 8 && h.g.t >= next) { h.D.onNormal({ id: ++n, Sa: 100, T: 0.5, A: { t: h.mons[0], a: 0 }, el: 'spark' }); next = h.g.t + 0.5; } h.g.t += 1 / 240; h.D.update(1 / 240); } return h.D.AK.A.fl; };
    const stepTo = (h, t) => { while (h.g.t < t - 1e-9) { const dt = Math.min(1 / 60, t - h.g.t);   // (60 frames a second: the wake keeps its last 24 stations, as in the game)
      h.g.t += dt; h.D.update(dt); } };
    // the trail alone: everything else the effects layer draws held back for the frame
    function render(h, mode) {
      const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH; const c = cv.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, CW, CH);
      const AK = h.D.AK, A = AK.A, keep = { hoop: A.hoop, cracks: A.cracks, beams: A.beams, astro: A.astro, slam: A.slam, vis: A.rings.map(B => B.vis) };
      A.hoop = null; A.cracks = []; A.beams = null; A.astro = null; A.slam = null; A.rings.forEach(B => { B.vis = 0; });
      window.__DUN_GL = mode === 'gpu' ? 1 : 0;
      try { if (mode === 'gpu') { const Q = FG.begin(c, null); AK.fxGPU(c, Q); FG.flush(c); } else AK.fx2D(c); }
      finally { window.__DUN_GL = 1; A.hoop = keep.hoop; A.cracks = keep.cracks; A.beams = keep.beams; A.astro = keep.astro; A.slam = keep.slam; A.rings.forEach((B, i) => { B.vis = keep.vis[i]; }); }
      return cv;
    }
    // brightness (the brightest channel), bilinear
    const lum = cv => { const d = cv.getContext('2d').getImageData(0, 0, CW, CH).data, L = new Float32Array(CW * CH); for (let i = 0; i < CW * CH; i++) L[i] = Math.max(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]); return L; };
    const at = (L, x, y) => { if (x < 0 || y < 0 || x > CW - 1.001 || y > CH - 1.001) return 0; const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, o = y0 * CW + x0; return (L[o] * (1 - fx) + L[o + 1] * fx) * (1 - fy) + (L[o + CW] * (1 - fx) + L[o + CW + 1] * fx) * fy; };
    const DIRS = []; for (let k = 0; k < 16; k++) DIRS.push([Math.cos(k / 16 * Math.PI * 2) * 2, Math.sin(k / 16 * Math.PI * 2) * 2]);
    function cliffs(L, B0) { let n = 0, lit = 0, ex = null; const pts = []; for (let y = 2; y < CH - 2; y++) for (let x = 2; x < CW - 2; x++) { const v = L[y * CW + x]; if (v < B0) continue; lit++;
      for (const [dx, dy] of DIRS) if (at(L, x + dx, y + dy) <= 6 && at(L, x - dx, y - dy) >= 0.6 * v) { n++; if (!ex) ex = [x, y, Math.round(v)]; if (pts.length < 400) pts.push([x, y]); break; } } return { n, lit, ex, pts }; }
    // the trail's axis on screen: tail and head (the live wake ends 0.75 of the body behind the pet), for the ends' and the width's checks
    function axis(h) { const A = h.D.AK.A, tr = A.fl ? A.fl.trail : A.trail && A.trail.trail; if (!tr || tr.length < 2) return null; const a = tr[0], b = tr[tr.length - 1], yo = 0.8 * 0.5 * TZ * 0.835;   // (bodyLen: size 0.8)
      const X0 = h.H.sx(a.x), Y0 = h.H.sy(a.y) - yo, X1 = h.H.sx(b.x), Y1 = h.H.sy(b.y) - yo, d = Math.hypot(X1 - X0, Y1 - Y0); return d < 1 ? null : { X0, Y0, X1, Y1, ux: (X1 - X0) / d, uy: (Y1 - Y0) / d, d }; }
    // across the body at its middle: the falloff from 0.8 of the profile's peak to 0.05 of it (on each side) must span >= 4 px
    function across(L, ax) { if (!ax || ax.d < 40) return null; const mx = ax.X0 + (ax.X1 - ax.X0) * 0.55, my = ax.Y0 + (ax.Y1 - ax.Y0) * 0.55, nx = -ax.uy, ny = ax.ux; let pk = 0; for (let s = -TZ; s <= TZ; s += 0.5) pk = Math.max(pk, at(L, mx + nx * s, my + ny * s)); if (pk < 30) return null;
      let worst = 1e9; for (const sg of [-1, 1]) { let s80 = null, s05 = null; for (let s = 0; s <= TZ * 1.2; s += 0.25) { const v = at(L, mx + nx * s * sg, my + ny * s * sg); if (v >= 0.8 * pk) s80 = s; } if (s80 == null) s80 = 0; for (let s = s80; s <= TZ * 1.2; s += 0.25) { const v = at(L, mx + nx * s * sg, my + ny * s * sg); if (v <= 0.05 * pk) { s05 = s; break; } } worst = Math.min(worst, s05 == null ? 99 : s05 - s80); }
      return { pk: Math.round(pk), span: +worst.toFixed(2) }; }
    const STAR = window.ANKLETS_RT.STAR, ELS = ['thunder', 'fire', 'water', 'ice', 'wind', 'earth', 'light', 'dark'], SOFTBITS = ['thunder', 'fire'];
    const DIRN = { level: [3.4, 0], diagonal: [2.5, 2.3], down: [0.3, 3.2], upleft: [-2.9, -1.6] }, fails = [], spans = [], stats = { frames: 0, renders: 0 };
    for (const dn of Object.keys(DIRN)) {
      const h = mk(DIRN[dn]); const fl = toFlight(h); if (!fl) { ok(`${dn}: hit 8's flight starts`, false); continue; }
      const t0 = h.g.t, dur = fl.dur, moments = [['launch', t0 + dur * 0.15], ['mid', t0 + dur * 0.5], ['late', t0 + dur * 0.85], ['after', t0 + dur + 0.08], ['fading', t0 + dur + 0.35]];
      for (const [mn, tm] of moments) { stepTo(h, tm); const A = h.D.AK.A, ax = axis(h); stats.frames++;
        for (const el of ELS) { const S2 = STAR[el]; if (!S2.e) S2.e = el; if (A.fl) A.fl.star = S2; if (A.trail) A.trail.star = S2;
          for (const low of [true, false]) { if (!low && !SOFTBITS.includes(el)) continue; if (!low && el !== 'thunder' && mn !== 'mid' && mn !== 'after') continue;
            for (const rmo of (el === 'thunder' && low ? [false, true] : [false])) { st.lowFx = low; try { reduceMotion = rmo; } catch (e) {}
              for (const mode of gpu ? ['gpu', '2d'] : ['2d']) { const cv = render(h, mode), L = lum(cv), C = cliffs(L, low ? 48 : 64), tag = `${dn}/${mn}/${el}/${low ? 'fewer' : 'all'}${rmo ? '/rm' : ''}/${mode}`; stats.renders++;
                if (C.n > 0) { fails.push([tag, C.n, C.lit, C.ex]); if (want && fails.length <= 24) { const c = cv.getContext('2d'); c.strokeStyle = '#F00'; c.lineWidth = 1; for (const q of C.pts) c.strokeRect(q[0] - 1.5, q[1] - 1.5, 3, 3); shots['FAIL-' + tag.replace(/\//g, '-')] = cv.toDataURL('image/png'); } }
                if (low && C.lit > 0) { const sp = across(L, ax); if (sp) spans.push([tag, sp.span, sp.pk]); }
                if (want && (el === 'thunder' || el === 'light') && low === (el !== 'thunder') && !rmo && (mn === 'mid' || mn === 'after' || mn === 'launch') && (dn === 'level' || dn === 'diagonal')) shots[`${dn}-${mn}-${el}-${mode}`] = cv.toDataURL('image/png'); } } } } }
      st.lowFx = false; try { reduceMotion = false; } catch (e) {}
    }
    ok('frames rendered (4 directions x 5 moments; 8 elements; GPU and 2D)', stats.renders > 100, stats);
    ok('no cliff anywhere in the trail: nothing >= 48 (64 with its bits) drops to <= 6 within 2 px (no cut edge, no square end, no stroked edge)', fails.length === 0, { n: fails.length, first: fails.slice(0, 8) });
    const thin = spans.filter(s => s[1] < 4); ok('across the body the light falls off over >= 4 px on both sides', spans.length > 20 && thin.length === 0, { n: spans.length, thin: thin.slice(0, 6), sample: spans.slice(0, 4) });
    return { R, shots };
  }, !!process.env.OUT);
  if (process.env.OUT) { for (const [k, u] of Object.entries(out.shots)) fs.writeFileSync(`${process.env.OUT}-${k}.png`, Buffer.from(u.split(',')[1], 'base64')); console.log('shots', Object.keys(out.shots).length, process.env.OUT + '-*.png'); }
  for (const r of out.R) console.log(r.join(' ')); const nf = out.R.filter(r => r[0] === 'FAIL').length; console.log(`${out.R.length - nf}/${out.R.length} passed; page errors ${errors.length}`, JSON.stringify(errors.slice(0, 4)));
  await browser.close(); process.exit(nf || errors.length ? 1 : 0);
})();
