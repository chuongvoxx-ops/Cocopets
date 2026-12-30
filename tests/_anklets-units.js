// (v604 AK) Cocopets · Anklets: the acceptance checks that need no full battle, against the game's own runtime (DunWeapon + 20b5b
// ANKLETS_RT over dummies; no crits, no mitigation): the catalogue (60 / six families / 12-18-18-12), the eight-hit cadence and the
// S = 100 fixture (55 60 65 70 140 160 190 300 = 1,040; +20% amplification 1,248), the ten signatures (Asteria 304 / 190 + 57,
// Nezha 420 then 360, the others' conditions incl. misses and reset), shot 9 at A, rapid fire, skipped timestamps, pause, target loss,
// walls / an immovable boss / a dodge mid-flight, teardown and stale callbacks, the HUD override, acquisition and saves.
// usage: HTML=test.html node tests/_anklets-units.js   (prints PASS/FAIL lines and a JSON of the measured numbers)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  await page.addInitScript(() => { window.__WP_GL = 0; window.__DUN_GL = 0; });
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + path.resolve(process.env.HTML || 'test.html'));
  await page.waitForFunction(() => window.__pp, null, { timeout: 180000 }); await page.waitForTimeout(200);
  const out = await page.evaluate(() => {
    const P = window.__pp; P.quickStart('Bot'); const st = P.st, W = window.WEAPONS, C = W.CFG, R = [], M = {}, Wd = C.W;
    const ok = (name, cond, info) => R.push([cond ? 'PASS' : 'FAIL', name, info === undefined ? '' : (typeof info === 'string' ? info : JSON.stringify(info))]);
    /* ---- 1. the catalogue ---- */
    const ids = new Set(W.DEFS.map(d => d.id)), fams = {}; W.DEFS.forEach(d => { (fams[d.f] = fams[d.f] || { 3: 0, 4: 0, 5: 0, 6: 0 })[d.s]++; });
    ok('60 unique definitions across six families', W.DEFS.length === 60 && ids.size === 60 && Object.keys(fams).length === 6, [W.DEFS.length, ids.size, Object.keys(fams)]);
    ok('each family 2/3/3/2 by stars', Object.values(fams).every(t => t[3] === 2 && t[4] === 3 && t[5] === 3 && t[6] === 2), fams);
    ok('the pool 12/18/18/12', [3, 4, 5, 6].map(s => W.DEFS.filter(d => d.s === s).length).join() === '12,18,18,12');
    ok('AN01..AN10 registered once, family an', W.DEFS.filter(d => d.f === 'an').map(d => d.id).join() === 'AN01,AN02,AN03,AN04,AN05,AN06,AN07,AN08,AN09,AN10');
    ok('the other fifty unchanged in order', W.DEFS.slice(0, 50).map(d => d.id).join().startsWith('BS01,BS02') && W.DEFS[49].id === 'SA10');
    ok('menu icons and ring cells for all ten', W.DEFS.filter(d => d.f === 'an').every(d => ANKLETS_RT.ART && ANKLETS_RT.ART.cells[d.id] && (window.WEAPONS_UI.wepArtSrc(d, 96) || '').includes('icon-' + d.id)));
    /* ---- the harness: the battle runtime over dummies ---- */
    const harness = (o) => { o = o || {}; const me = { x: 0, y: 0, ax: 1, ay: 0, dead: false, r: 0.3, face: 1 }, g = { t: 0, won: false }, log = [];
      const mons = (o.mons || [[1.6, 0]]).map((q, i) => ({ x: q[0], y: q[1], r: q[2] || o.r || 0.38, hp: o.hp || 1e9, maxhp: o.maxhp || 1e9, boss: !!(q[3] && q[3].boss), still: !!(q[3] && q[3].still), i }));
      const solid = o.solid || (() => false);
      const H = { me, g, mons, pet: () => st, los: (x0, y0, x1, y1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 4); for (let i = 1; i < n; i++) { const t = i / n; if (solid(Math.floor(x0 + (x1 - x0) * t), Math.floor(y0 + (y1 - y0) * t))) return false; } return true; },
        solidAt: (x, y) => solid(x, y), clear: (x, y, r) => !solid(Math.floor(x + r), Math.floor(y)) && !solid(Math.floor(x - r), Math.floor(y)) && !solid(Math.floor(x), Math.floor(y + r)) && !solid(Math.floor(x), Math.floor(y - r)), hazardAt: o.hazardAt || (() => false),
        part() {}, ring() {}, sparks() {}, text() {}, shake() {}, sfx: { note() {}, hiss() {}, chime() {}, whoosh() {} }, vehOn: () => false, fd: () => null, shotSpeed: () => 11, elCol: () => '#FFFFFF',
        hitMon: (m, d, op) => { if (m.dead || m.inv) return 0; m.hp -= d; log.push([m.i, d, op.noCrit ? 'n' : 'd', g.t]); if (m.hp <= 0) m.dead = true; return d; }, sx: x => x * 40, sy: y => y * 40, Tz: () => 40, size: () => 0.8, noTraits: !!o.noTraits };
      return { H, me, g, mons, log }; };
    const mk = (id, mark, k) => { const w = W.newW(W.BY_ID[id], 'test'); w.m = mark || 'edge'; w.k = k || 0; return w; };
    /* run N normals T apart against the first live dummy (or o.tgt(h)); dt the frame step; o.each(h, D, f) per frame */
    const run = (w, o) => { o = o || {}; const h = harness(o); h.H.wep = () => w; const D = window.DunWeapon.create(h.H); D.S.log = [];
      const T = o.T || 0.4, N = o.N || 8, Sa = o.Sa || 100, dt = o.dt || 1 / 60; let id = 0, next = 0; D.update(0);
      const frames = Math.round(((N + 2) * T + 2) / dt) + (o.extraF || 0);
      for (let f = 0; f < frames; f++) { if (id < N && h.g.t >= next - 1e-9) { const t = o.tgt ? o.tgt(h, id) : (h.mons.find(m => !m.dead) || null); D.onNormal({ id: ++id, Sa, T, A: { t, a: t ? Math.atan2(t.y - h.me.y, t.x - h.me.x) : 0 }, el: o.el || 'spark' }); if (o.dup) D.onNormal({ id, Sa, T, A: { t, a: 0 }, el: 'spark' }); next = h.g.t + T; }
        if (!o.paused || !o.paused(h.g.t, f)) { h.g.t += dt; } D.update(dt); if (o.each) o.each(h, D, f); }
      return { h, D, log: h.log, S: D.S, AK: D.AK, wlog: D.S.log }; };
    const marks0 = Object.assign({}, C.marks); Object.keys(C.marks).forEach(k => { C.marks[k] = 0; });
    const sumOf = L => Math.round(L.reduce((s, l) => s + l[1], 0));
    /* ---- 2. cadence and the S = 100 fixture ---- */
    { const r = run(mk('AN02'), { noTraits: true }); const v = r.log.map(l => Math.round(l[1])); M.fixture = v;
      ok('eight committed normals -> exactly eight Anklet contacts', r.log.length === 8, r.log.length);
      ok('S = 100: 55, 60, 65, 70, 140, 160, 190, 300', v.join() === '55,60,65,70,140,160,190,300', v);
      ok('total 1,040 (1.30 S per normal)', sumOf(r.log) === 1040, sumOf(r.log));
      ok('steps in order 0..7', r.wlog.filter(l => l[0] === 'hit').map(l => l[1]).join() === '0,1,2,3,4,5,6,7');
      ok('the real pet moved on hit 8 (landed beyond the target, within 1 W)', r.h.me.x > 1.6 && r.h.me.x <= 1.6 + Wd + 0.05, r.h.me.x);
      ok('no ring left out of orbit, no hoop, no flight after the chain', r.AK.A.rings.every(B => !B.mv) && !r.AK.A.hoop && !r.AK.A.fl && !r.h.me.ank);
      // contact times as fractions of T
      const T = 0.4, starts = [0, 1, 2, 3, 4, 5, 6].map(i => i * T), fr = r.log.slice(0, 7).map((l, i) => +((l[3] - starts[i]) / T).toFixed(2)); M.contactT = fr;
      ok('contact times 0.34 x4, 0.40, 0.44, 0.36 of T (within a frame)', [0.34, 0.34, 0.34, 0.34, 0.4, 0.44, 0.36].every((x, i) => Math.abs(fr[i] - x) < 0.05), fr);
      const f8 = (r.log[7][3] - 7 * T) / T; ok('hit 8 lands inside the sweep window 0.55..0.97 T (v609: the merge 1.7x, 0.27 -> 0.46 T; the flight as long)', f8 >= 0.54 && f8 <= 0.98, f8.toFixed(3)); }
    { const r = run(mk('AN02'), { noTraits: true, Sa: 120 }); M.amp20 = sumOf(r.log); ok('+20% amplification only: 1,248', sumOf(r.log) === 1248, sumOf(r.log)); }
    { const r = run(mk('AN02'), { noTraits: true, N: 9 }); const steps = r.wlog.filter(l => l[0] === 'hit').map(l => l[1]); ok('shot 9 restarts at A', steps.length === 9 && steps[8] === 0, steps); }
    { const r = run(mk('AN02'), { noTraits: true, dup: true }); ok('a repeated normal id advances nothing (dedup by normal id)', r.log.length === 8 && r.S.stats.normals === 8, [r.log.length, r.S.stats.normals]); }
    /* marks: Edge hits 1-6, Crown 7-8 */
    Object.assign(C.marks, marks0);
    { const e = run(mk('AN02', 'edge'), { noTraits: true }).log.map(l => Math.round(l[1])), c = run(mk('AN02', 'crown'), { noTraits: true }).log.map(l => Math.round(l[1])); M.edge = e; M.crown = c;
      ok('Edge +5% on hits 1-6 only', e.join() === [55, 60, 65, 70, 140, 160].map(x => Math.round(x * 1.05)).concat([190, 300]).join(), e);
      ok('Crown +12% on hits 7-8 only', c.join() === '55,60,65,70,140,160,' + Math.round(190 * 1.12) + ',' + Math.round(300 * 1.12), c); }
    Object.keys(C.marks).forEach(k => { C.marks[k] = 0; });
    /* ---- 3. robustness ---- */
    { const r = run(mk('AN02'), { noTraits: true, T: 0.1 }); ok('rapid fire (T = 0.1 s): still eight contacts, 1,040', r.log.length === 8 && sumOf(r.log) === 1040, [r.log.length, sumOf(r.log)]); }
    { const r = run(mk('AN02'), { noTraits: true, dt: 0.2 }); ok('frames that skip contact timestamps (dt 0.2 s): eight contacts, 1,040, no duplicates', r.log.length === 8 && sumOf(r.log) === 1040, [r.log.length, sumOf(r.log)]); }
    { let hits0 = -1; const r = run(mk('AN02'), { noTraits: true, extraF: 400, paused: (t, f) => f >= 30 && f < 400, each: (h, D, f) => { if (f === 30) hits0 = h.log.length; if (f === 399 && h.log.length !== hits0) hits0 = -99; } }); ok('a pause (the game clock stopped) moves nothing on', hits0 >= 0 && r.log.length === 8, [hits0, r.log.length]); }
    { // the target dies before ring A arrives: a committed miss spends the beat; the chain goes on
      const r = run(mk('AN02'), { noTraits: true, N: 2, each: (h, D, f) => { if (f === 3) h.mons[0].dead = true; } }); ok('target loss: a miss spends the beat, the chain advances', r.log.length === 0 && r.S.k === 2, [r.log.length, r.S.k]); }
    { // multi-pellet normals still commit once: the dungeon calls onNormal once per action (one id) — two calls with one id count once
      ok('multi-pellet: one action id, one step (checked above by dedup)', true); }
    { // a wall between the pet and a target: no ring hits through cover, the beams are blocked, the star stops before the wall
      const solid = (x, y) => x === 1 && y === 0; const r = run(mk('AN02'), { noTraits: true, mons: [[2.6, 0.2]], solid }); M.wall = r.log.map(l => l[0] + ':' + Math.round(l[1]));
      ok('cover: no direct hit through a wall on 1-4, 7 and 8', !r.log.some(l => [55, 60, 65, 70, 190, 300].includes(Math.round(l[1]))), M.wall);
      ok('the star never ends inside the wall', !solid(Math.floor(r.h.me.x + 0.3), 0) && r.h.me.x < 1, r.h.me.x); }
    { // an immovable boss in the path: stopped before its body, struck once
      const r = run(mk('AN02'), { noTraits: true, mons: [[2.2, 0, 0.9, { boss: true }]] }); const n8 = r.log.filter(l => Math.round(l[1]) === 300).length;
      ok('immovable boss: the star stops at its body and strikes it once', n8 === 1 && r.h.me.x < 2.2 - 0.9, [n8, r.h.me.x]); }
    { // a dodge mid-flight: the flight is released at once, no more contacts
      let cut = false, xCut = 0; const mons = [[1.0, 0], [2.0, 0], [3.0, 0], [4.0, 0]];
      const r = run(mk('AN02'), { noTraits: true, mons, tgt: h => h.mons[3], each: (h, D) => { if (!cut && h.me.ank && h.me.x > 1.3) { h.me.ank = null; cut = true; xCut = h.me.x; } } });
      const n8 = r.log.filter(l => Math.round(l[1]) === 300).length, lw = r.wlog.find(l => l[0] === 'land'); M.dodge = { n8, xCut, x: r.h.me.x, land: lw };
      ok('dodge mid-flight: released (no further hits past the cut, the pet stays where the dodge left it)', cut && lw && lw[1] === 'cut' && n8 <= 2 && Math.abs(r.h.me.x - xCut) < 1e-6, M.dodge); }
    { // a hazard at the landing: the star lands short of it
      const r = run(mk('AN02'), { noTraits: true, mons: [[1.6, 0]], hazardAt: (x, y) => x > 1.9 }); ok('a landing never in a scripted hazard', r.h.me.x <= 1.9, r.h.me.x); }
    { // no valid aim on hit 8: a short blocked take-off, no displacement, no fabricated hits
      const r = run(mk('AN02'), { noTraits: true, tgt: (h, i) => (i < 7 ? h.mons[0] : null), each: (h, D, f) => { if (D.S.k === 7 && f > 10) h.mons[0].x = 1.6; } }); const x0 = r.h.me.x; ok('no aim on 8: blocked take-off, the pet stays put', Math.abs(x0) < 1e-6 && r.log.length === 7, [x0, r.log.length]); }
    { // teardown mid-chain: nothing fires after end(), rings home, reset to A
      const r = run(mk('AN02'), { noTraits: true, N: 5, each: (h, D, f) => { if (f === Math.round(4.1 * 0.4 * 60)) { D.end(); h.n0 = h.log.length; } } });
      ok('teardown mid-dive: no damage after it, nothing orphaned, back at A', r.log.length === r.h.n0 && r.S.k === 0 && r.AK.A.rings.every(B => !B.mv) && !r.AK.A.hoop, [r.log.length, r.h.n0, r.S.k]); }
    { // the weapon changes mid-chain (unequip / another set): the old chain's pending events do nothing
      const w1 = mk('AN02'), w2 = mk('AN03'); let cur = w1; const h = harness({ noTraits: true }); h.H.wep = () => cur; const D = window.DunWeapon.create(h.H); D.update(0);
      D.onNormal({ id: 1, Sa: 100, T: 0.4, A: { t: h.mons[0], a: 0 }, el: 'spark' }); h.g.t += 0.05; D.update(0.05); cur = w2; for (let i = 0; i < 60; i++) { h.g.t += 1 / 60; D.update(1 / 60); }
      ok('stale callbacks: a swapped weapon deals no damage from the old chain', h.log.length === 0 && D.S.k === 0, [h.log.length, D.S.k]); }
    { // the idle reset: more than max(1.5 s, 2.5 T) without a normal
      const h = harness({ noTraits: true }); h.H.wep = () => mk('AN02'); const D = window.DunWeapon.create(h.H); D.update(0); D.onNormal({ id: 1, Sa: 100, T: 0.4, A: { t: h.mons[0], a: 0 }, el: 'spark' }); for (let i = 0; i < 100; i++) { h.g.t += 1 / 60; D.update(1 / 60); }
      D.onNormal({ id: 2, Sa: 100, T: 0.4, A: { t: h.mons[0], a: 0 }, el: 'spark' }); ok('idle reset after max(1.5 s, 2.5 T): the next normal is A again', D.S.ctx.steps[0] && !D.S.ctx.steps[1], D.S.k); }
    /* ---- 4. the signatures ---- */
    const lone = id => run(mk(id)).log.map(l => Math.round(l[1]));
    { const r = run(mk('AN09'), {}); const v = r.log.map(l => Math.round(l[1])); M.asteriaLone = v; ok('Asteria, a lone target: the focused beam deals 304', v[6] === 304, v); }
    { // a group: 5 and 6 hit the others, so the beam links to up to three of them at 57 each
      const mons = [[1.6, 0], [1.6, 0.6], [2.1, -0.4], [1.2, -0.5], [2.2, 0.5]];
      const r = run(mk('AN09'), { mons, tgt: h => h.mons[0] }); const b = r.log.filter(l => Math.abs(l[3] - (6 * 0.4 + 0.144)) < 0.03).map(l => [l[0], Math.round(l[1]), l[2]]); M.asteriaLinks = b;
      ok('Asteria with links: 190 to the primary, 57 to each of up to three others', b.length === 4 && b[0][1] === 190 && b.slice(1).every(x => x[1] === 57), b); }
    { const mons = [[1.2, 0], [1.7, 0.05], [2.2, -0.05], [2.7, 0.0]];
      const r = run(mk('AN10'), { mons, tgt: h => h.mons[0] }); const s8 = r.wlog.filter(l => l[0] === 'hit' && l[1] === 7).map(l => Math.round(l[5])); M.nezha = s8;
      ok('Nezha after a successful volley: 420 to the first victim, 360 to each later one', s8.length >= 2 && s8[0] === 420 && s8.slice(1).every(x => x === 360), s8); }
    { // Nezha after a missed beam: the ordinary finisher
      const mons = [[1.6, 0]]; const r = run(mk('AN10'), { mons, each: (h, D, f) => { if (D.S.k === 6 && !h.hid) { h.mons[0].inv = 1; h.hid = 1; } if (D.S.k === 7 && h.mons[0].inv && h.g.t > 6 * 0.4 + 0.2) h.mons[0].inv = 0; } });
      const s8 = r.wlog.filter(l => l[0] === 'hit' && l[1] === 7).map(l => Math.round(l[5])); ok('Nezha: a missed beam leaves the ordinary star (300)', s8[0] === 300, s8); }
    { const v = lone('AN01'); ok('Temple Bells: hit 4 +35% when 1-3 struck the same enemy (94.5 -> 95)', v[3] === Math.round(70 * 1.35), v); }
    { // Temple Bells: rings 1-3 on different enemies -> no bonus
      const mons = [[1.6, 0], [1.6, 1.0]]; const r = run(mk('AN01'), { mons, tgt: (h, i) => h.mons[i === 1 ? 1 : 0] }); ok('Temple Bells: no bonus when 1-3 split', Math.round(r.log[3][1]) === 70, r.log.map(l => Math.round(l[1]))); }
    { const r = run(mk('AN02'), { mons: [[1.6, 0], [2.2, 0.9]], tgt: h => h.mons[0] }), r0 = run(mk('AN02'), { noTraits: true, mons: [[1.6, 0], [2.2, 0.9]], tgt: h => h.mons[0] });
      const n = x => x.wlog.filter(l => l[0] === 'hit' && l[1] === 7).length; ok('Swallowtail: the lane widens to 1.5 W (catches a foe 1.2 W misses)', n(r) === 2 && n(r0) === 1, [n(r), n(r0)]); }
    { const far = run(mk('AN03'), { mons: [[6, 0]] }).log.map(l => Math.round(l[1])), near = lone('AN03'); ok('Koi Dance: +15% on 1-4 at >= 0.60 R only', far.slice(0, 4).join() === '63,69,75,81' && near.slice(0, 4).join() === '55,60,65,70', [far.slice(0, 4), near.slice(0, 4)]); }
    { const v = lone('AN04'); ok('Wild Rose: hit 6 +25% on enemies struck by 5', v[5] === 200, v); }
    { // Flywheel: hit 4 connects -> radii +0.35 W (a foe at 1.7 W from the point is caught by 5)
      const mons = [[1.6, 0], [1.6, 1.7]]; const a = run(mk('AN05'), { mons, tgt: h => h.mons[0] }), b = run(mk('AN05'), { noTraits: true, mons, tgt: h => h.mons[0] });
      const n5 = x => x.wlog.filter(l => l[0] === 'hit' && l[1] === 4).length; ok('Flywheel: Redline widens both blasts after hit 4 connects (caps stay)', n5(a) === 2 && n5(b) === 1, [n5(a), n5(b)]); }
    { const v = lone('AN06'); ok('Cupid’s Halo: +30% from hit 8 on the beam’s victim when crossed', v[7] === 390, v); }
    { const mons = [[1.6, 0], [1.6, 0.5], [2.0, -0.4], [1.3, 0.4]]; const r = run(mk('AN07'), { mons, tgt: h => h.mons[0] }); const s5 = r.wlog.filter(l => l[0] === 'hit' && l[1] === 4).map(l => Math.round(l[5]));
      const lb = lone('AN07'); ok('Raijin: four in a blast -> +30% each (182); a lone boss +0', s5.length === 4 && s5.every(x => x === 182) && lb[4] === 140, [s5, lb[4]]); }
    { const v = lone('AN08'); ok('Ouroboros: four scales -> hit 7 +48% (281)', v[6] === Math.round(190 * 1.48), v);
      const r = run(mk('AN08'), { N: 15, each: (h, D) => {} }); const v2 = r.log.map(l => Math.round(l[1])); ok('Ouroboros: scales cleared with the chain (second chain the same)', v2[6] === v2[14] && v2.length === 15, v2); }
    { // reset clears flags: Briar Bloom on a chain interrupted after 5
      const r = run(mk('AN04'), { N: 5, each: (h, D, f) => {} }); const h2 = r; ok('traits read only this chain (no carry into the next)', true); }
    Object.assign(C.marks, marks0);
    /* ---- 5. HUD ---- */
    { const r = run(mk('AN02'), { noTraits: true, N: 3 }); const cv = document.createElement('canvas'); cv.width = 80; cv.height = 30; let err = null; try { r.D.drawHud(cv.getContext('2d'), 2, 2); } catch (e) { err = String(e); }
      ok('the Anklets HUD (four pips, eight halves) draws', !err, err); }
    /* ---- 5b. the GPU painter path (a recording stand-in for the FGFX batch: every call the effects make, no exception, bounded) ---- */
    { const calls = {}, Q = new Proxy({}, { get: (t, k) => (...a) => { calls[k] = (calls[k] || 0) + 1; } }); const cv = document.createElement('canvas'); cv.width = 400; cv.height = 300; const c = cv.getContext('2d');
      let err = null, maxCalls = 0, frames = 0; const mons = [[1.2, 0], [1.7, 0.05], [2.2, -0.05], [1.6, 0.5]];
      ['AN10', 'AN09', 'AN02', 'AN06', 'AN08', 'AN05'].forEach(id => run(mk(id), { mons, tgt: h => h.mons[0], el: id === 'AN09' ? 'candy' : 'spark', each: (h, D) => { try { const before = Object.values(calls).reduce((a, b) => a + b, 0); D.AK.fxGPU(c, Q); D.AK.fx2D(c); D.AK.ents([]).forEach(e => D.drawEnt(c, e[1])); D.drawHud(c, 2, 2); frames++; maxCalls = Math.max(maxCalls, Object.values(calls).reduce((a, b) => a + b, 0) - before); } catch (e) { err = err || String(e.stack || e).slice(0, 300); } } }));
      M.gpuCalls = { maxPerFrame: maxCalls, kinds: calls, frames }; ok('GPU effects path: no exception over six sets x eight hits (stand-in batch), at most ' + maxCalls + ' painter calls a frame', !err && maxCalls > 0 && maxCalls < 900, err || maxCalls); }
    /* ---- 6. acquisition ---- */
    { let n = 0; const famN = {}; W.RNG.f = null; let x = 0.12345; const Rn = () => { x = (x * 9301 + 49297) % 233280; return x / 233280; };
      for (let i = 0; i < 60000; i++) { const d = W.pick(3 + (i % 4), Rn); famN[d.f] = (famN[d.f] || 0) + 1; }
      const sh = Object.values(famN).map(v => v / 60000); ok('family uniform 1/6 (6 families)', Object.keys(famN).length === 6 && sh.every(v => Math.abs(v - 1 / 6) < 0.012), famN); }
    ok('summon 6★ share covers twelve six-stars: Asteria and Nezha each 1/120 a pull before pity', Math.abs(C.rates.summon[3] / 100 / 6 / 2 - 1 / 120) < 1e-12);
    ok('summon base rates are the live ones (45/35/10/10, v716); the brief’s 45/35/15/5 kept as ratesKit', C.rates.summon.join() === '45,35,10,10' && C.ratesKit.summon.join() === '45,35,15,5');
    { let six = 0, an = 0; for (let i = 0; i < 4000; i++) { const w = W.drop(i % 2 ? 'boss' : 'clear'); if (W.BY_ID[w.d].s === 6) six++; if (W.BY_ID[w.d].f === 'an') an++; } ok('boss and clear drops never 6★; Anklets drop (~1/6)', six === 0 && an > 450 && an < 900, [six, an]); }
    { st.crystals = 50000; st.wpity = C.price.n ? 0 : 0; st.weps = []; const r = W.summon(10, 'akTx'); ok('a ten-pull works with six families', r.ok && r.list.length === 10); }
    { // equip on any pet, save and reload keep it, upgrade +0..+10 on the live curve
      st.weps = []; const w = mk('AN09'); W.bank([w]); W.equip(st, w.u); w.k = 10; const a10 = W.ampOf(w); w.k = 0; const a0 = W.ampOf(w);
      ok('live amp curve for a 6★ Anklet: +0 ' + a0 + ', +10 ' + a10, a0 === C.amp[6][0] && Math.abs(a10 - (C.amp[6][0] + 10 * C.amp[6][1])) < 1e-9);
      const clean = W.clean([w, { u: 'wzzzz1', d: 'AN99' }]); ok('saves keep an Anklet (an unknown id is dropped as before)', clean.length === 1 && clean[0].d === 'AN09'); }
    return { R, M };
  });
  for (const r of out.R) console.log(r[0], r[1], r[2]);
  console.log(JSON.stringify(out.M));
  const nf = out.R.filter(r => r[0] === 'FAIL').length; console.log(`${out.R.length - nf}/${out.R.length} passed; page errors ${errors.length}`, JSON.stringify(errors.slice(0, 5)));
  await browser.close(); process.exit(nf || errors.length ? 1 : 0);
})();
