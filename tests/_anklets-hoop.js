// (v607 AK) hit 8's fire hoop reads as ONE continuous ring (the user, v606 on an iPhone: "the big fire ring isn't continuous, there are
// gaps there"). The game's own runtime (DunWeapon + ANKLETS_RT, no dungeon) is driven through the eight-hit chain on a black canvas, and the
// hoop is drawn the way the battle draws it: its rear half (drawEnt, under the pet), a stand-in pet (an opaque disc), then the front half
// (fxGPU on the FGFX painter, or fx2D). At several moments (the merge's end, the hold, just before and just after the crossing, the
// break-up), on the GPU and in 2D, for a level and a diagonal flight, the band is sampled along its own ellipse (360 angles; at each the
// brightest pixel across the band's middle third): no angular sector may fall dark (the smoothed profile's minimum >= 0.55 of its median),
// except the rear half where the pet covers it; the front half must show OVER the pet before the crossing.
// (v609 AK) and the pet clear of the band (the user, v608 on an iPhone: "the pet is currently overlapping the ring sometimes"): real pets
// (a dragon-winged and an angel-winged six-star Legendary, a winged pet, a small chibi, a pet in the tallest crown) drawn by the game's own
// drawPetFull (the GPU rig and the 2D rig, wing beats and the attack pose's arms laid over one another: the union of what it paints) where
// the battle draws it (its step back, squash and lean included), for flights in five directions with the pet facing either way: through
// the merge, at the ignition, at its end, in the hold and on the frame before the launch, no lit part of the band (0.6 of its half-width
// about its centre line) may touch a painted pixel of the pet, and before the launch no part of the hoop is drawn under the pet.
// usage: HTML=test.html [OUT=/abs/prefix] node tests/_anklets-hoop.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } }); page.setDefaultTimeout(600000);
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (/Anklets GL|Nidhogg GFX/i.test(m.text())) errors.push(m.text().slice(0, 300)); });
  await page.addInitScript(() => { window.__WP_GL = 1; window.__NG_GL = 1; window.__AK_GL = 1; });
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + path.resolve(process.env.HTML || 'test.html')); await page.waitForFunction(() => window.__pp, null, { timeout: 600000 });
  const out = await page.evaluate(async () => {
    const P = window.__pp; P.quickStart('Bot'); const st = P.st, W = window.WEAPONS, R = [], ok = (n, c, i) => R.push([c ? 'PASS' : 'FAIL', n, i === undefined ? '' : JSON.stringify(i)]);
    const FG = self.NIDHOGG_MOVES.FGFX, gpu = FG.usable(); ok('the FGFX painter is usable (the GPU path is tested)', gpu);
    const CW = 520, CH = 400, TZ = 80, CE = 0.835, shots = {};
    const mk = (tgt) => { const me = { x: 0, y: 0, ax: 1, ay: 0, dead: false, r: 0.3, face: 1, z: 0 }, g = { t: 0, won: false }, mons = [{ x: tgt[0], y: tgt[1], r: 0.38, hp: 1e9, maxhp: 1e9, i: 0 }];
      const H = { me, g, mons, pet: () => st, los: () => true, solidAt: () => false, clear: () => true, hazardAt: () => false, part() {}, ring() {}, sparks() {}, text() {}, shake() {}, sfx: { note() {}, hiss() {}, chime() {}, whoosh() {} }, vehOn: () => false, fd: () => null, shotSpeed: () => 11, elCol: () => '#FFFFFF',
        hitMon: (m, d) => d, sx: x => x * TZ + 150, sy: y => y * TZ + 190, Tz: () => TZ, size: () => 0.8 };
      const w = W.newW(W.BY_ID.AN10, 'test'); w.k = 10; H.wep = () => w; const D = window.DunWeapon.create(H); D.update(0); return { H, D, me, g, mons }; };
    // the chain to hit 8's commit
    const toHoop = (h) => { let n = 0, next = 0; for (let f = 0; f < 2400 && !h.D.AK.A.hoop; f++) { if (n < 8 && h.g.t >= next) { h.D.onNormal({ id: ++n, Sa: 100, T: 0.5, A: { t: h.mons[0], a: 0 }, el: 'spark' }); next = h.g.t + 0.5; } h.g.t += 1 / 240; h.D.update(1 / 240); } return h.D.AK.A.hoop; };
    const stepTo = (h, t) => { while (h.g.t < t - 1e-9) { const dt = Math.min(1 / 240, t - h.g.t); h.g.t += dt; h.D.update(dt); } };
    // the band's centre line on screen (hoopPt, as the runtime draws it), the pet's disc
    const rim = (h, th) => { const Hh = h.D.AK.A.hoop, a = Math.sin(th) * Hh.R, b = Math.cos(th) * Hh.Rb, U = Hh.ma[0] * a + Hh.mb[0] * b, V = Hh.ma[1] * a + Hh.mb[1] * b;
      return { X: h.H.sx(Hh.cx + U), Y: h.H.sy(Hh.cy + V * 0.02) - (Hh.cz - V / CE) * TZ * CE, d: V }; };
    const petDisc = h => ({ X: h.H.sx(h.me.x), Y: h.H.sy(h.me.y) - 0.8 * 0.5 * TZ * CE, r: 0.8 * 0.42 * TZ });
    function render(h, mode) {
      const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH; const c = cv.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, CW, CH);
      window.__DUN_GL = mode === 'gpu' ? 1 : 0; const AK = h.D.AK, A = AK.A;
      // the battle's order: the depth-sorted entities (the rear half among them, before the pet), the pet, then the effects layer (the front half)
      const ents = AK.ents([]).filter(e => e[1].hoopRear); for (const e of ents) AK.drawEnt(c, e[1]);
      const pd = petDisc(h); c.fillStyle = '#3A3550'; c.beginPath(); c.arc(pd.X, pd.Y, pd.r, 0, Math.PI * 2); c.fill();
      if (mode === 'gpu') { const Q = FG.begin(c, null); AK.fxGPU(c, Q); FG.flush(c); } else AK.fx2D(c);
      window.__DUN_GL = 1; return { cv, c, pd };
    }
    // the angular profile: at each of 360 angles, the brightest pixel across the band's middle (+-0.3 of its width) along the normal
    function profile(h, cv, pd) {
      const px = cv.getContext('2d').getImageData(0, 0, CW, CH).data, Hh = h.D.AK.A.hoop, hw = Hh.tw * TZ * 1.35, N = 360, prof = [], side = [], inPet = [];
      for (let i = 0; i < N; i++) { const th = i / N * Math.PI * 2, p = rim(h, th), p1 = rim(h, th + 1e-3), tx = p1.X - p.X, ty = p1.Y - p.Y, tl = Math.hypot(tx, ty) || 1, nx = -ty / tl, ny = tx / tl; let best = 0;
        for (let s = -0.3; s <= 0.3001; s += 0.05) { const x = Math.round(p.X + nx * hw * s), y = Math.round(p.Y + ny * hw * s); if (x < 0 || y < 0 || x >= CW || y >= CH) continue; const o = (y * CW + x) * 4, L = 0.3 * px[o] + 0.59 * px[o + 1] + 0.11 * px[o + 2]; if (L > best) best = L; }
        prof.push(best); side.push(p.d >= 0 ? 1 : 0); inPet.push(Math.hypot(p.X - pd.X, p.Y - pd.Y) < pd.r + hw * 0.9 ? 1 : 0); }
      return { prof, side, inPet };
    }
    // the check: smoothed over +-3 degrees; the darkest sector against the median; the rear under the pet is skipped (and, once crossed, all of it)
    function judge(P2, crossed) {
      const N = P2.prof.length, sm = P2.prof.map((_, i) => { let s = 0; for (let k = -3; k <= 3; k++) s += P2.prof[(i + k + N) % N]; return s / 7; });
      const keep = sm.map((_, i) => !(P2.inPet[i] && (crossed || !P2.side[i]))), vals = sm.filter((_, i) => keep[i]).slice().sort((a, b) => a - b), med = vals[vals.length >> 1] || 0;
      let mi = 1e9, at = -1; sm.forEach((v, i) => { if (keep[i] && v < mi) { mi = v; at = i; } });
      // the front half over the pet (before the crossing): bright there too
      let overPet = null; if (!crossed) { const fp = sm.filter((_, i) => P2.inPet[i] && P2.side[i]); if (fp.length) overPet = Math.min(...fp) / (med || 1); }
      return { med: +med.toFixed(1), min: +mi.toFixed(1), ratio: +(mi / (med || 1)).toFixed(2), at, overPet: overPet == null ? null : +overPet.toFixed(2) };
    }
    const cases = [['level', [2.6, 0]], ['diagonal', [1.9, 1.5]]];
    for (const [nm, tgt] of cases) {
      const h = mk(tgt); const Hh0 = toHoop(h); if (!Hh0) { ok(nm + ': the hoop appears on hit 8', false); continue; }
      const t0 = Hh0.t0, tm = Hh0.tm, tl = Hh0.tl, tb0 = Hh0.tb0, tb1 = Hh0.tb1;
      // the moments: the merge three quarters done, its end, the hold, the flight just before the crossing (the pet inside the hoop), just after, the break-up
      const plan = [['merge', t0 + 0.85 * (tm - t0)], ['merged', tm + 0.002], ['hold', (tm + tl) / 2], ['precross', null], ['crossed', null], ['breakup', tb0 + 0.25 * (tb1 - tb0)]];
      for (const [mom, tt] of plan) {
        if (mom === 'precross') { stepTo(h, tl + 0.002); let guard = 0; const A = h.D.AK.A; while (A.hoop && !A.hoop.crossed && guard++ < 400) { const sv = { t: h.g.t }; const Hh = A.hoop, fl = A.fl; if (fl && ((h.me.x - Hh.cx) * fl.P.ux + (h.me.y - Hh.cy) * fl.P.uy) > -0.12) break; h.g.t += 1 / 480; h.D.update(1 / 480); } }
        else if (mom === 'crossed') { let guard = 0; const A = h.D.AK.A; while (A.hoop && !A.hoop.crossed && guard++ < 800) { h.g.t += 1 / 480; h.D.update(1 / 480); } h.g.t += 1 / 60; h.D.update(1 / 60); }
        else stepTo(h, tt);
        const A = h.D.AK.A; if (!A.hoop) { ok(`${nm} ${mom}: the hoop is there`, false); continue; }
        if (mom === 'precross' || mom === 'crossed') ok(`${nm} ${mom}: the pet is flying through`, !!A.fl && A.hoop.crossed === (mom === 'crossed'), { fl: !!A.fl, crossed: A.hoop.crossed });
        for (const mode of gpu ? ['gpu', '2d'] : ['2d']) {
          const { cv, pd } = render(h, mode), P2 = profile(h, cv, pd), J = judge(P2, A.hoop.crossed);
          ok(`${mode} ${nm} ${mom}: the ring is continuous (no dark sector: min/median >= 0.55)`, J.med > 25 && J.ratio >= 0.55, J);
          if (J.overPet != null) ok(`${mode} ${nm} ${mom}: the front half shows over the pet`, J.overPet >= 0.5, J.overPet);
          shots[`${mode}-${nm}-${mom}`] = cv.toDataURL('image/png');
        }
      }
    }
    return { R, shots };
  });
  /* ---- part 2 (v609): the real pets clear of the band ---- */
  const out2 = await page.evaluate(async () => {
    const P = window.__pp, st = P.st, W = window.WEAPONS, R = [], ok = (n, c, i) => R.push([c ? 'PASS' : 'FAIL', n, i === undefined ? '' : JSON.stringify(i)]), shots = {}, M = {};
    const CW = 640, CH = 560, TZ = 70, CE = 0.835, OX = 320, OY = 300;
    // the pets: found by seed (six-star Legendaries with dragon and angel wings; a winged five-star; a small baby); one in the tallest crown
    const want = { dragon: null, angel: null, winged: null, chibi: null };
    for (let sd = 1; sd < 40000 && (!want.dragon || !want.angel); sd++) { const Rr = P.mulberry32(sd * 7919 + 13), gn = P.summonGenome(6, Rr), line = P.evolveLine(gn.form, 7, Rr), f = line[6], L = f && f.x && f.x.leg; if (!L) continue;
      if (!want.dragon && L.w === 'dragon') want.dragon = f; else if (!want.angel && L.w === 'angel') want.angel = f; }
    for (let sd = 1; sd < 40000 && (!want.winged || !want.chibi); sd++) for (const n of [3, 5]) { const Rr = P.mulberry32(sd * 7919 + 13), gn = P.summonGenome(3, Rr), line = P.evolveLine(gn.form, n, Rr), f = line[n - 1], X = f && f.x || {};
      if (!f || X.leg) continue; if (!want.winged && n === 5 && X.wings && X.wings.t) want.winged = f; else if (!want.chibi && n === 3 && !(X.wings && X.wings.t)) want.chibi = f; }
    const HG = self.HEADGEAR; await new Promise(r => { try { HG.ATLAS.onReady(r); } catch (e) { r(); } setTimeout(r, 15000); });
    const crowned = P.evolveLine(P.summonGenome(3, P.mulberry32(4242)).form, 5, P.mulberry32(4242))[4];
    let hgBest = null, hgTop = 0; for (const D of HG.ITEMS) { try { HG.preview(crowned, D.id); const tp = HG.topOf(crowned, 1); if (tp != null && -tp > hgTop) { hgTop = -tp; hgBest = D.id; } } catch (e) {} } HG.preview(crowned, hgBest);
    const pets = [['dragon', want.dragon, 1.0], ['angel', want.angel, 1.0], ['winged', want.winged, 0.8], ['chibi', want.chibi, 0.7], ['crowned', crowned, 0.8]].filter(x => x[1]);
    ok('five test pets found (dragon / angel Legendaries, winged, chibi, crowned: ' + hgBest + ')', pets.length === 5 && !!hgBest, pets.map(x => x[0]));
    const SP = {}; for (const [nm, f] of pets) { const sp = await P.loadSprites(f); sp.rig = await P.loadRig(f); SP[nm] = sp; }
    const mk = (tgt, size) => { const me = { x: 0, y: 0, ax: 1, ay: 0, dead: false, r: 0.3, face: 1, z: 0 }, g = { t: 0, won: false }, mons = [{ x: tgt[0], y: tgt[1], r: 0.38, hp: 1e9, maxhp: 1e9, i: 0 }];
      const H = { me, g, mons, pet: () => st, los: () => true, solidAt: () => false, clear: () => true, hazardAt: () => false, part() {}, ring() {}, sparks() {}, text() {}, shake() {}, sfx: { note() {}, hiss() {}, chime() {}, whoosh() {} }, vehOn: () => false, fd: () => null, shotSpeed: () => 11, elCol: () => '#FFFFFF',
        hitMon: (m, d) => d, sx: x => (x - me.cx) * TZ + OX, sy: y => (y - me.cy) * TZ + OY, Tz: () => TZ, size: () => size };
      me.cx = 0; me.cy = 0; const w = W.newW(W.BY_ID.AN10, 'test'); w.k = 10; H.wep = () => w; const D = window.DunWeapon.create(H); D.update(0); return { H, D, me, g, mons }; };
    const toHoop = (h) => { let n = 0, next = 0; for (let f = 0; f < 2400 && !h.D.AK.A.hoop; f++) { if (n < 8 && h.g.t >= next) { h.D.onNormal({ id: ++n, Sa: 100, T: 0.32, A: { t: h.mons[0], a: Math.atan2(h.mons[0].y, h.mons[0].x) }, el: 'spark' }); next = h.g.t + 0.32; } h.g.t += 1 / 240; h.D.update(1 / 240); } return h.D.AK.A.hoop; };
    const stepTo = (h, t) => { while (h.g.t < t - 1e-9) { const dt = Math.min(1 / 240, t - h.g.t); h.g.t += dt; h.D.update(dt); } };
    const rim = (h, th) => { const Hh = h.D.AK.A.hoop, a = Math.sin(th) * Hh.R, b = Math.cos(th) * Hh.Rb, U = Hh.ma[0] * a + Hh.mb[0] * b, V = Hh.ma[1] * a + Hh.mb[1] * b;
      return { X: h.H.sx(Hh.cx + U), Y: h.H.sy(Hh.cy + V * 0.02) - (Hh.cz - V / CE) * TZ * CE }; };
    const lit = (Hh, t, th) => { const u = Math.min(1, Math.max(0, (t - Hh.t0) / (Hh.tm - Hh.t0))); if (u < 0.66) return 0; const k = Math.min(1, Math.max(0, (u - 0.66) / (0.95 - 0.66))), gr = k * k * (3 - 2 * k); if (gr >= 1) return 1;
      const q = th - Math.PI / 4, d = Math.abs(q - Math.round(q / (Math.PI / 2)) * (Math.PI / 2)), hs = gr * Math.PI / 4 + 0.05, e = Math.min(1, Math.max(0, (hs - d) / 0.14 + 0.5)); return e * e * (3 - 2 * e); };
    // the pet as the battle draws it (20b drawPet: the feet 0.18 tiles below its point, 1.02 x size tall; its drawn step back, squash and lean), the union over wing beats and arm poses
    const petCv = document.createElement('canvas'); petCv.width = CW; petCv.height = CH; const pc = petCv.getContext('2d');
    function drawPet(h, nm, f, size, gl, face, c, union) {
      window.__forcePetGL = gl ? 1 : 0; if (gl) delete window.__noPetGL; else window.__noPetGL = 1;
      const me = h.me, X = h.H.sx(me.x + (me.akDX || 0)), Yb = h.H.sy(me.y + (me.akDY || 0)) + TZ * 0.18, hh = TZ * 1.02 * size, sq = me.hopSq || 0;
      const poses = union ? [[0.6, 0, 0, 0], [2.2, 0, 0, 0], [3.9, 0, 0, 0], [5.4, 0, 0, 0], [0.6, 1, 95, -35], [3.9, 1, -40, 100], [2.2, 1, 130, 130], [5.4, 1, 150, 150], [0.6, 1, 140, -26], [3.9, 1, -26, 140]] : [[1.2, 0, 0, 0]];
      for (const [wp, aw, al, ar] of poses) P.drawPetFull(c, X, Yb, hh, { sprites: SP[nm], form: f, t: 1.3, unit: TZ * size, tile: TZ, float: true, z: 0, moving: false, flip: face < 0, face: aw ? 'attack' : 'normal', sx: 1 + sq * 0.3, sy: 1 - sq * 0.3, rot: me.hopLean || 0, rig: true,
        circle: false, shadow: false, lights: false, glow: false, aurora: 0, pose: { walk: 0, moving: false, t: 1.3, cast: 0, wingPh: wp, wingAmp: 11, atkW: aw, atkL: al, atkR: ar, faceWarm: aw ? 'attack' : undefined } });
    }
    const dirs = [['right', [2.6, 0]], ['left', [-2.6, 0]], ['down-right', [1.9, 1.5]], ['up', [0.3, -2.6]], ['down-left', [-1.4, 2.2]]];
    let worst = { clear: 1e9 }, nChecks = 0, nBad = 0;
    for (const [nm, f, size] of pets) { P.arc.sprites = SP[nm];
      for (const [dn, tgt] of dirs) for (const face of [1, -1]) {
        const h = mk(tgt, size); const Hh0 = toHoop(h); if (!Hh0) { ok(`${nm} ${dn}: the hoop appears`, false); continue; }
        const t0 = Hh0.t0, tm = Hh0.tm, tl = Hh0.tl, moments = [['arrive', t0 + 0.7 * (tm - t0)], ['ignite', t0 + 0.95 * (tm - t0)], ['merged', tm], ['hold', (tm + tl) / 2], ['prelaunch', tl - 0.003]];
        for (const [mom, tt] of moments) { stepTo(h, tt); h.me.face = face; const A = h.D.AK.A, Hh = A.hoop; if (!Hh) continue;
          const under = h.D.AK.ents([]).filter(e => e[1].hoopRear).length; if (under) { nBad++; ok(`${nm} ${dn} ${mom}: nothing of the hoop under the pet before the launch`, false); }
          for (const gl of [true, false]) {
            pc.setTransform(1, 0, 0, 1, 0, 0); pc.clearRect(0, 0, CW, CH); drawPet(h, nm, f, size, gl, face, pc, true);
            const px = pc.getImageData(0, 0, CW, CH).data, rb = 0.6 * 1.35 * Hh.tw * TZ, win = Math.ceil(rb * 2.2); let clear = 1e9, at = null;
            for (let i = 0; i < 360; i++) { const th = i / 360 * Math.PI * 2; if (lit(Hh, h.g.t, th) < 0.3) continue; const p = rim(h, th), cx = Math.round(p.X), cy = Math.round(p.Y);
              for (let y = Math.max(0, cy - win); y <= Math.min(CH - 1, cy + win); y++) for (let x = Math.max(0, cx - win); x <= Math.min(CW - 1, cx + win); x++) if (px[(y * CW + x) * 4 + 3] > 40) { const d = Math.hypot(x - p.X, y - p.Y) - rb; if (d < clear) { clear = d; at = i; } } }
            nChecks++; const pass = clear > 0; if (!pass) nBad++;
            if (clear < worst.clear) worst = { clear: +clear.toFixed(1), nm, dn, face, mom, gl, at, R: +(Hh.R / Math.max(0.5, size)).toFixed(2), q: +(Hh.Rb / Hh.R).toFixed(2) };
            if (!pass) ok(`${gl ? 'gpu' : '2d'} ${nm} ${dn} face ${face} ${mom}: the pet clear of the band`, false, { clear: +clear.toFixed(1), at, rb: +rb.toFixed(1) });
          }
          // a picture: the battle's order (the hoop's rear under the pet if any, the pet, the effects layer), at the hold, facing the flight
          if (mom === 'hold' && face === (tgt[0] >= 0 ? 1 : -1) && (dn === 'right' || dn === 'down-right' || dn === 'up')) for (const mode of ['gpu', '2d']) {
            const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH; const c = cv.getContext('2d'); c.fillStyle = '#20182c'; c.fillRect(0, 0, CW, CH);
            window.__DUN_GL = mode === 'gpu' ? 1 : 0; const AK = h.D.AK; for (const e of AK.ents([])) if (e[1].hoopRear) AK.drawEnt(c, e[1]);
            drawPet(h, nm, f, size, mode === 'gpu', face, c, false);
            const FG = self.NIDHOGG_MOVES.FGFX; if (mode === 'gpu' && FG.usable()) { const Q = FG.begin(c, null); AK.fxGPU(c, Q); FG.flush(c); } else AK.fx2D(c); window.__DUN_GL = 1;
            shots[`pet-${mode}-${nm}-${dn}`] = cv.toDataURL('image/png'); }
        }
        if (!M[nm]) M[nm] = { R_over_L: +(Hh0.R / Math.max(0.5, size)).toFixed(2), q: +(Hh0.Rb / Hh0.R).toFixed(2) };
      } }
    ok(`the pets clear of the lit band at every checked moment (${nChecks} renders: five pets x five flights x both facings x five moments x GPU/2D)`, nBad === 0 && nChecks >= 400, { bad: nBad, worst });
    delete window.__forcePetGL; delete window.__noPetGL;
    return { R, shots, M, worst };
  });
  /* ---- part 3 (v609): reduced motion and Fewer effects: the whole of hit 8 drawn frame by frame on the GPU and in 2D, no exception, the hoop lit ---- */
  const page3 = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }); page3.on('pageerror', e => errors.push(e.message));
  await page3.addInitScript(() => { window.__WP_GL = 1; window.__NG_GL = 1; window.__AK_GL = 1; }); await page3.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page3.goto('file://' + path.resolve(process.env.HTML || 'test.html')); await page3.waitForFunction(() => window.__pp, null, { timeout: 600000 });
  const out3 = await page3.evaluate(() => {
    const P = window.__pp; P.quickStart('Bot'); const st = P.st, W = window.WEAPONS, R = [], ok = (n, c, i) => R.push([c ? 'PASS' : 'FAIL', n, i === undefined ? '' : JSON.stringify(i)]); st.lowFx = true;
    const rmOn = matchMedia('(prefers-reduced-motion: reduce)').matches; ok('reduced motion is on in this page', rmOn);
    const me = { x: 0, y: 0, ax: 1, ay: 0, dead: false, r: 0.3, face: 1, z: 0 }, g = { t: 0, won: false }, mons = [{ x: 1.9, y: 1.5, r: 0.38, hp: 1e9, maxhp: 1e9, i: 0 }];
    const H = { me, g, mons, pet: () => st, los: () => true, solidAt: () => false, clear: () => true, hazardAt: () => false, part() {}, ring() {}, sparks() {}, text() {}, shake() {}, sfx: { note() {}, hiss() {}, chime() {}, whoosh() {} }, vehOn: () => false, fd: () => null, shotSpeed: () => 11, elCol: () => '#FFFFFF', hitMon: (m, d) => d, sx: x => x * 60 + 200, sy: y => y * 60 + 200, Tz: () => 60, size: () => 0.8 };
    const w = W.newW(W.BY_ID.AN10, 'test'); w.k = 10; H.wep = () => w; const D = window.DunWeapon.create(H); D.update(0);
    let n = 0, next = 0, err = null, lit = { gpu: 0, '2d': 0 }, frames = 0; const FG = self.NIDHOGG_MOVES.FGFX, cv = document.createElement('canvas'); cv.width = 480; cv.height = 420; const c = cv.getContext('2d');
    for (let f = 0; f < 900 && !err; f++) { if (n < 8 && g.t >= next) { D.onNormal({ id: ++n, Sa: 100, T: 0.32, A: { t: mons[0], a: 0.67 }, el: 'spark' }); next = g.t + 0.32; } g.t += 1 / 120; D.update(1 / 120);
      if (!D.AK.A.hoop) continue; frames++;
      for (const mode of ['gpu', '2d']) { try { c.fillStyle = '#000'; c.fillRect(0, 0, 480, 420); window.__DUN_GL = mode === 'gpu' ? 1 : 0; for (const e of D.AK.ents([])) if (e[1].hoopRear) D.AK.drawEnt(c, e[1]);
          if (mode === 'gpu' && FG.usable()) { const Q = FG.begin(c, null); D.AK.fxGPU(c, Q); FG.flush(c); } else D.AK.fx2D(c);
          if (f % 6 === 0) { const d = c.getImageData(0, 0, 480, 420).data; let b = 0; for (let i = 0; i < d.length; i += 16) if (d[i] > 180) b++; lit[mode] = Math.max(lit[mode], b); } } catch (e) { err = mode + ': ' + e.message; } }
      window.__DUN_GL = 1; }
    ok('reduced motion + Fewer effects: hit 8 drawn frame by frame on the GPU and in 2D without an exception, the hoop lit in both', !err && frames > 20 && lit.gpu > 200 && lit['2d'] > 200, { err, frames, lit });
    return { R };
  });
  out.R.push(...out3.R);
  out.R.push(...out2.R); Object.assign(out.shots, out2.shots); console.log('hoop sizes (R / size, Rb / R) at the first flight', JSON.stringify(out2.M), 'tightest', JSON.stringify(out2.worst));
  if (process.env.OUT) { for (const [k, v] of Object.entries(out.shots)) fs.writeFileSync(`${process.env.OUT}-${k}.png`, Buffer.from(v.split(',')[1], 'base64')); console.log('shots', process.env.OUT + '-*.png', Object.keys(out.shots).length); }
  for (const r of out.R) console.log(r.join(' ')); const nf = out.R.filter(r => r[0] === 'FAIL').length; console.log(`${out.R.length - nf}/${out.R.length} passed; page errors ${errors.length}`, JSON.stringify(errors.slice(0, 4)));
  await browser.close(); process.exit(nf || errors.length ? 1 : 0);
})();
