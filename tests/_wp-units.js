// (v561 WP) the weapons' acceptance checks that need no battle: the catalogue, the cadence and damage of every family against a
// harness of the battle runtime (DunWeapon over dummies, no crits or mitigation), the signature traits named by the design, the
// economy (rates, pity shared with the eggs, drops, transactions, the bag) and persistence (the migration, swaps, locks, the smith).
// (v562 WP: the Satellite fires a charged focus laser on every other shot, coefficients doubled: 4 beams in 8 normals, 1,000 at S = 100; the
// +20% example becomes 264 / 276 / 288 / 372 over eight normals)
// (v604 AK: adjusted only where the sixth family alone changed the counts: 60 definitions, six families, a twelfth per six-star)
// usage: HTML=test.html node tests/_wp-units.js   (prints PASS/FAIL lines and a JSON of the measured numbers)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  await page.addInitScript(() => { window.__WP_GL = 0; });
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + path.resolve(process.env.HTML || 'test.html'));
  await page.waitForFunction(() => window.__pp, null, { timeout: 180000 }); await page.waitForTimeout(200);
  const out = await page.evaluate(() => {
    const P = window.__pp; P.quickStart('Bot'); const st = P.st, W = window.WEAPONS, C = W.CFG, R = [], M = {};
    const ok = (name, cond, info) => R.push([cond ? 'PASS' : 'FAIL', name, info === undefined ? '' : (typeof info === 'string' ? info : JSON.stringify(info))]);
    /* ---- 1. the catalogue ---- */
    const ids = new Set(W.DEFS.map(d => d.id)), names = new Set(W.DEFS.map(d => d.name));
    ok('60 unique ids and names (v604 AK: the Anklets\' ten joined)', W.DEFS.length === 60 && ids.size === 60 && names.size === 60, [W.DEFS.length, ids.size, names.size]);
    const tiers = {}; W.DEFS.forEach(d => { const k = d.f; tiers[k] = tiers[k] || { 3: 0, 4: 0, 5: 0, 6: 0, n: 0 }; tiers[k][d.s]++; tiers[k].n++; });
    ok('10 per family, 2/3/3/2 by tier (v604 AK: six families)', Object.values(tiers).length === 6 && Object.values(tiers).every(t => t.n === 10 && t[3] === 2 && t[4] === 3 && t[5] === 3 && t[6] === 2), tiers);
    // a model and a trait for every row (the meshes build on the CPU; the trait table has an entry)
    const harness = (o) => { o = o || {}; const me = { x: 0, y: 0, ax: 1, ay: 0, dead: false, r: 0.3 }, g = { t: 0, won: false }, mons = (o.mons || [[1.6, 0]]).map(([x, y], i) => ({ x, y, r: o.r || 0.38, hp: o.hp || 1e9, maxhp: o.maxhp || 1e9, boss: !!o.boss, i })), log = [];
      const H = { me, g, mons, pet: () => st, los: () => true, solidAt: () => false, part() {}, ring() {}, sparks() {}, text() {}, shake() {}, sfx: { note() {}, hiss() {}, chime() {} }, vehOn: () => false, fd: () => null, shotSpeed: () => 11, elCol: () => '#FFFFFF',
        hitMon: (m, d, op) => { if (m.dead) return 0; m.hp -= d; log.push([m.i, d, op.wsec ? 's' : 'd']); if (m.hp <= 0 && !o.immortal) m.dead = true; if (o.immortal) m.hp = Math.max(m.hp, 1); return d; }, sx: x => x * 40, sy: y => y * 40, Tz: () => 40, size: () => 0.8, noTraits: !!o.noTraits };
      return { H, me, g, mons, log }; };
    const run = (w, o) => { o = o || {}; const h = harness(o); h.H.wep = () => w; const D = window.DunWeapon.create(h.H); D.S.log = [];
      const T = o.T || 0.4, N = o.N || 8, Sa = o.Sa || 100; let id = 0, next = 0; D.update(0);
      for (let f = 0; f < Math.round(((N + 2) * T + 2) / (1 / 60)); f++) { const dt = 1 / 60; if (id < N && h.g.t >= next) { const t = h.mons.find(m => !m.dead) || h.mons[0]; D.onNormal({ id: ++id, Sa, T, A: { t, a: Math.atan2(t.y - h.me.y, t.x - h.me.x) }, el: 'spark' }); next = h.g.t + T; } h.g.t += dt; D.update(dt); if (o.each) o.each(h, D); }
      return { h, D, log: h.log, S: D.S, dir: h.log.filter(l => l[2] === 'd'), sec: h.log.filter(l => l[2] === 's'), wlog: D.S.log }; };
    const mk = (id, mark, k) => { const w = W.newW(W.BY_ID[id], 'test'); w.m = mark || 'edge'; w.k = k || 0; return w; };
    let modelsOk = 0, traitsOk = 0; const D0 = window.DunWeapon.create(harness().H);
    W.DEFS.forEach(d => { try { const m = window.WEAPON_GL.build(d); if (m.tris > 200) modelsOk++; } catch (e) {} if (D0.TRAITS[d.id]) traitsOk++; });
    ok('a 3D model for every weapon', modelsOk === 60, modelsOk); ok('a signature for every weapon', traitsOk === 60, traitsOk);   // (v604 AK: 60; the Anklets' rings are drawn from their atlas, a mesh still builds)
    ok('2D art for every weapon', W.DEFS.every(d => (window.WEAPONS_UI.wepPaint2D(d, 64) || '').startsWith('data:image')));
    /* ---- 2. cadence: eight normals, one target at reach, full accuracy (no traits, no marks) ---- */
    const marks0 = Object.assign({}, C.marks); Object.keys(C.marks).forEach(k => { C.marks[k] = 0; });
    const fam1 = { bs: 'BS02', cl: 'CL02', dd: 'DD01', sp: 'SP02', sa: 'SA02' }, cad = {}, dmg8 = {};
    for (const f in fam1) { const r = run(mk(fam1[f]), { noTraits: true }); cad[f] = r.dir.length; dmg8[f] = Math.round(r.dir.reduce((s, l) => s + l[1], 0)); }
    M.cadence = cad; M.damage8 = dmg8;
    ok('cadence: 8 sword, 4 claymore, 24 dagger hits (v568: 6 cuts, 6 zigzag slashes (both blades find the lone foe), 2 whirl, 2 plunge, 8 copies), 11 spear hits (v567: eight steps, the finish two ground-breakers each with its slam), 11 satellite hits (v565: 3 quick, the lance, 4 split beams, 3 quick)', cad.bs === 8 && cad.cl === 4 && cad.dd === 24 && cad.sp === 11 && cad.sa === 11, cad);
    /* ---- 3. damage: S = 100: 1040 / 1040 / 1120 / 1020 / 860 (v563: the Claymore 2x a sword hit; v565: the Daggers' original cuts, the Satellite's five-shot combo) ---- */
    ok('damage over 8 normals at S = 100', dmg8.bs === 1040 && dmg8.cl === 1040 && dmg8.dd === 1180 && dmg8.sp === 1020 && dmg8.sa === 860, dmg8);
    { const r = run(mk('SA02'), { noTraits: true, Sa: 120, N: 8 }); const v = r.dir.map(l => Math.round(l[1])); M.amp20 = v; ok('amplified example (v565 satellite combo, A = 20%): quick 84, 90, 96, lance 228, split 4 x 66, quick 84, 90, 96', v.join() === '84,90,96,228,66,66,66,66,84,90,96', v); }
    // a strong attack spawns no weapon step (only committed normals advance it): the runtime has no other entry point
    { const h = harness(); const D = window.DunWeapon.create(Object.assign(h.H, { wep: () => mk('BS01'), noTraits: true })); D.update(1 / 60); ok('no weapon step without a normal', D.S.stats.steps === 0 && D.S.k === 0); }
    // the idle reset: more than max(1.5 s, 2.5 T) without a normal
    { const r = run(mk('BS01'), { noTraits: true, N: 2, T: 0.4 }); const D = r.D; D.S.lastT = r.h.g.t; r.h.g.t += 1.6; D.onNormal({ id: 99, Sa: 100, T: 0.4, A: { t: r.h.mons[0], a: 0 }, el: 'spark' }); ok('idle reset after 1.5 s', D.S.log.some(l => l[0] === 'reset' && l[1] === 'idle')); }
    // the same normal twice (one id) counts once
    { const h = harness(); const D = window.DunWeapon.create(Object.assign(h.H, { wep: () => mk('BS01'), noTraits: true })); D.update(1 / 60); const ev = { id: 5, Sa: 100, T: 0.4, A: { t: h.mons[0], a: 0 }, el: 'spark' }; D.onNormal(ev); D.onNormal(ev); ok('a normal counted once (deduplicated by id)', D.S.stats.normals === 1); }
    // a miss still advances the chain (no enemy in reach)
    { const r = run(mk('BS01'), { noTraits: true, N: 4, mons: [[30, 0]] }); ok('a whiff advances the chain without damage', r.D.S.stats.steps === 4 && r.dir.length === 0); }
    // a boss with several parts struck once per step (two proxies forwarding to one body)
    { const h = harness({ mons: [[1.6, 0]] }); const body = h.mons[0]; body.fiend = true; body.boss = true; const p1 = { x: 1.7, y: 0.2, r: 0.4, hp: 1e9, maxhp: 1e9, fobj: true, forward: 1, i: 7 }, p2 = { x: 1.5, y: -0.2, r: 0.4, hp: 1e9, maxhp: 1e9, fobj: true, forward: 1, i: 8 }; h.mons.push(p1, p2);
      h.H.fd = () => ({ S: { m: body } }); h.H.wep = () => mk('BS02'); h.H.noTraits = true; const D = window.DunWeapon.create(h.H); D.update(0); for (let i = 0; i < 4; i++) { D.onNormal({ id: i + 1, Sa: 100, T: 0.4, A: { t: body, a: 0 }, el: 'spark' }); for (let f = 0; f < 30; f++) { h.g.t += 1 / 60; D.update(1 / 60); } }
      ok('a multi-part boss is struck once per step', h.log.filter(l => l[2] === 'd').length === 4, h.log.length); }
    Object.assign(C.marks, marks0);
    /* ---- 4. the signatures the design names ---- */
    { const r = run(mk('BS09'), { boss: true, N: 4, immortal: true }); const doors = r.wlog.filter(l => l[0] === 'sec' && l[1] === 'door'); M.janus = doors.map(l => l[3]); ok('Janus: three 0.40 S door cuts on a lone boss', doors.length === 3 && doors.every(l => Math.abs(l[3] - 40) < 1e-6), doors.length); }
    { const r = run(mk('CL09'), { boss: true, N: 8, immortal: true }); const mf = r.wlog.filter(l => l[0] === 'sec' && l[1] === 'moonfall'); ok('Balmung: one delayed 2.40 S impact', mf.length === 1 && Math.abs(mf[0][3] - 240) < 1e-6, mf.length); }
    { const r = run(mk('DD09'), { N: 8, immortal: true }); const e = r.wlog.filter(l => l[0] === 'sec' && l[1] === 'echo'); ok('Chronos & Kairos: at most eight echoes', e.length > 0 && e.length <= 8, e.length); }
    { const h0 = { mons: [[1.6, 0]] }; const r = run(mk('SP09'), Object.assign(h0, { N: 8, immortal: true })); const hz = r.wlog.filter(l => l[0] === 'sec' && l[1] === 'horizon'); ok('Longinus: two crossing hits on the target at the crossing', hz.length === 2 && hz[0][2] === hz[1][2], hz.length); }
    { const r = run(mk('SA10'), { boss: true, N: 8, immortal: true }); const s = r.wlog.filter(l => l[0] === 'sec' && l[1] === 'star'); ok('Orion: three stars on a lone target', s.length === 3, s.length); }
    { const r = run(mk('BS10'), { boss: true, N: 4, immortal: true }); const s = r.wlog.filter(l => l[0] === 'sec' && l[1] === 'feather'); ok('Excalibur: seven feathers into a lone boss', s.length === 7, s.length); }
    { const r = run(mk('CL10'), { N: 8, immortal: true }); const s = r.wlog.filter(l => l[0] === 'sec' && l[1] === 'toll'); ok('Requiem: three tolls in a full chain (shots 1, 3, 5, 7)', s.length === 3, s.length); }
    { const r = run(mk('BS09'), { N: 8, immortal: true }); ok('no extra combo steps from traits', r.D.S.stats.steps === 8); }
    // every trait's miss case: nothing thrown with no enemy in reach, and nothing dealt
    { let bad = []; W.DEFS.forEach(d => { try { const r = run(mk(d.id), { N: 8, mons: [[40, 40]] }); if (r.log.length) bad.push(d.id); } catch (e) { bad.push(d.id + ':' + e.message); } }); ok('every signature: a miss deals nothing and throws nothing', !bad.length, bad); }
    // every trait at least fires once against a group, without errors; secondary hits never crit-flagged (they carry wsec)
    { let bad = [], fired = 0; W.DEFS.forEach(d => { try { const r = run(mk(d.id), { N: 8, immortal: true, mons: [[1.6, 0], [2.0, 0.5], [2.1, -0.5], [2.6, 0.1], [1.3, 0.6]] }); if (r.D.S.stats.trait > 0) fired++; } catch (e) { bad.push(d.id + ':' + e.message); } }); M.traitsFired = fired; ok('every signature runs against a group', !bad.length, bad.concat([fired])); }
    /* ---- 5. the economy ---- */
    const seeded = s => { let x = s >>> 0; return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296); };
    { W.RNG.f = seeded(11); const n = 200000, c = { 3: 0, 4: 0, 5: 0, 6: 0 }; for (let i = 0; i < n; i++) c[W.rollStars('summon')]++; const pct = s => Math.round(c[s] / n * 1000) / 10; M.summonRates = [pct(3), pct(4), pct(5), pct(6)]; ok('summon base rates 50/35/10/5 (v562: the user\'s 10% five-star, 5% six-star)', Math.abs(pct(3) - 50) < 0.5 && Math.abs(pct(4) - 35) < 0.5 && Math.abs(pct(5) - 10) < 0.4 && Math.abs(pct(6) - 5) < 0.2, M.summonRates); }
    { W.RNG.f = seeded(12); let six = 0; for (let i = 0; i < 100000; i++) { if (W.drop('boss').d && W.BY_ID[W.drop('boss').d].s >= 6) six++; if (W.BY_ID[W.drop('clear').d].s >= 6) six++; } ok('no six-star from any drop', six === 0); }
    { W.RNG.f = seeded(13); const n = 100000, f = {}, per = {}; for (let i = 0; i < n; i++) { const d = W.pick(6); f[d.f] = (f[d.f] || 0) + 1; per[d.id] = (per[d.id] || 0) + 1; } ok('six-stars: each family a sixth, each item a twelfth (v604 AK: six families)', Object.values(f).every(v => Math.abs(v / n - 1 / 6) < 0.01) && Object.keys(per).length === 12 && Object.values(per).every(v => Math.abs(v / n - 1 / 12) < 0.01), per); }
    { W.RNG.f = seeded(14); let tot = 0; const runs = 20000; for (let i = 0; i < runs; i++) { let k = 0; for (let b = 0; b < 3; b++) if (W.bossRoll()) k++; tot += k + 1; } M.threeBossClear = Math.round(tot / runs * 1000) / 1000; ok('a three-boss clear averages 1.6 weapons', Math.abs(tot / runs - 1.6) < 0.02, M.threeBossClear); }
    { const marks = {}; W.RNG.f = seeded(15); for (let i = 0; i < 40000; i++) { const w = W.newW(W.BY_ID.BS01, 'test'); marks[w.m] = (marks[w.m] || 0) + 1; } ok('marks a quarter each', Object.values(marks).every(v => Math.abs(v / 40000 - 0.25) < 0.01), marks); }
    // pity: the same rule as the eggs (a full counter turns a ten-pull's random roll into a six-star; a six-star resets; singles leave it)
    { const never6 = () => 0.01; let cnt = 0, sure = -1; for (let i = 0; i < 12; i++) { const rolls = Array(10).fill(3); const r = W.tenPity(rolls, true, cnt, never6); if (r.sure && sure < 0) sure = i; cnt = r.counter; }
      ok('pity: the 11th ten-pull without a six-star brings one', sure === 10, sure);
      const a = W.tenPity([3, 6, 3], true, 7, never6); ok('pity: a six-star resets the counter', a.counter === 0);
      const b = W.tenPity([3], false, 7, never6); ok('pity: single pulls leave the counter', b.counter === 7 && !b.sure); }
    { st.crystals = 50000; st.wpity = 0; st.pity10 = 3; st.weps = []; W.RNG.f = () => 0.01; const r1 = W.summon(10, 'txA'); ok('a ten-pull: 10 weapons, 1000 crystals, egg pity untouched', r1.ok && r1.list.length === 10 && st.crystals === 49000 && st.pity10 === 3 && st.wpity === 1, [r1.list.length, st.crystals, st.pity10, st.wpity]);
      const again = W.summon(10, 'txA'); ok('a retried transaction returns the saved result', again.again && again.list.length === 10 && st.crystals === 49000 && st.weps.length === 10);
      st.wpity = 10; const r2 = W.summon(10, 'txB'); ok('the weapon guarantee fires at a full counter', r2.list.some(w => W.BY_ID[w.d].s === 6) && st.wpity === 0, r2.list.map(w => W.BY_ID[w.d].s));
      ok('duplicates stay separate items', new Set(st.weps.map(w => w.u)).size === st.weps.length);
      st.weps = Array(195).fill(0).map(() => W.newW(W.BY_ID.BS01, 'test')); const cr0 = st.crystals, r3 = W.summon(10, 'txC'); ok('a full bag refuses a ten-pull (no crystals spent)', !r3.ok && r3.why === 'room' && st.crystals === cr0, [cr0, st.crystals]);
      W.RNG.f = null; }
    // the egg summon still follows its own pity (regression): ten 10-egg summons without a six-star, then one for certain
    { const sv = { cr: st.crystals, others: st.others.slice() }; st.crystals = 1e6; st.pity10 = 10; st.others = []; const o0 = Math.random; Math.random = () => 0.001; try { P.doSummon(10); } catch (e) {} Math.random = o0; const six = st.others.filter(p => P.starsOf(p.rarity) >= 6).length; ok('eggs: a full counter still brings a six-star (regression)', six >= 1 && st.pity10 === 0, [six, st.pity10]); try { P.closeSheet && P.closeSheet(); document.getElementById('giftWrap').hidden = true; } catch (e) {} st.others = sv.others; st.crystals = sv.cr; }
    /* ---- 6. persistence and the bag ---- */
    st.weps = []; st.coins = 10000;
    { const w = mk('SA06'); W.bank([w]); W.equip(st, w.u); const o = P.serialize(), s2 = P.sanitize(o); ok('save and reload keep the weapon, its rank, mark and owner', s2.weps.length === 1 && s2.weps[0].u === w.u && s2.wep === w.u && s2.weps[0].m === w.m); }
    { const w = mk('BS01'); W.bank([w]); const other = st.others[0] || null; if (other) { W.equip(st, w.u); W.equip(other, w.u); ok('moving an equipped weapon updates both pets at once', other.wep === w.u && st.wep !== w.u); W.equip(other, null); } else ok('moving an equipped weapon updates both pets at once', true, 'no second pet: skipped'); }
    { const w = mk('CL01'); W.bank([w]); W.lock(w.u, true); const r = W.salvage(w.u); ok('a locked weapon cannot be salvaged', !r.ok && r.why === 'locked'); W.lock(w.u, false); W.equip(st, w.u); const r2 = W.salvage(w.u); ok('an equipped weapon cannot be salvaged', !r2.ok && r2.why === 'equipped'); W.equip(st, null); }
    { const w = mk('SA06'); W.bank([w]); st.coins = 100000; st.crystals = 10000; st.wmats = { iron: 99, moon: 99, sky: 99, ember: 99, star: 99 }; let n = 0; for (let i = 0; i < 12; i++) if (W.upgrade(w.u).ok) n++; ok('upgrades stop at +10', w.k === 10 && n === 10);
      const N = W.needNext(Object.assign({}, w, { k: 4 })); ok('v564: +4 to +5 costs 1,000 coins, 50 crystals, 5 Moonsilver and 2 Skyglass', N.coins === 1000 && N.crystals === 50 && N.mats.moon === 5 && N.mats.sky === 2, N);
      ok('v564: ten ranks spent 10,000 coins, 550 crystals and the materials', st.coins === 90000 && st.crystals === 9450 && st.wmats.iron === 80 && st.wmats.star === 96, [st.coins, st.crystals, st.wmats]); }
    { const w = mk('SA01'); W.bank([w]); st.coins = 5000; st.crystals = 100; st.wmats = { iron: 4 }; const r = W.upgrade(w.u); const r2 = W.upgrade(w.u); st.wmats.iron = 9; st.coins = 50; const r3 = W.upgrade(w.u);
      ok('v564: refused without the stones, then without the coins', r.ok && !r2.ok && r2.why === 'mats' && !r3.ok && r3.why === 'coins' && w.k === 1 && st.crystals === 90, [r.ok, r2.why, r3.why, w.k, st.crystals]); }
    { const R = (lv, who) => { const c = {}; let s0 = 11; const rng = () => ((s0 = (s0 * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 4000; i++) W.matRoll(lv, who, rng).forEach(id => { c[id] = (c[id] || 0) + 1; }); return c; };
      const m1 = R(3, 'mon'), m30 = R(30, 'mon'), b30 = R(30, 'boss'), l10 = R(10, 'lesser'); M.mats = { m1, m30, b30, l10 };
      ok('v564 drops: shallow monsters only iron, deep ones never the rare ingredients, deep bosses bring the rarest', Object.keys(m1).join() === 'iron' && !m30.ember && !m30.star && b30.star >= 4000 && !l10.sky, M.mats); }
    // the migration, run twice on an old save: each pet's old Ring Power becomes its legacy minimum; the rings' Power becomes HP
    { const o = JSON.parse(JSON.stringify(P.serialize())); delete o.wepV; delete o.weps; o.accs = [{ u: 'aring001', t: 'ring', r: 4, s: { atk: 1.2, crit: 0.05 }, f: 30, nm: 1, nw: 0 }, { u: 'aneck001', t: 'necklace', r: 2, s: { hp: 0.6 }, f: 10, nm: 2, nw: 0 }]; o.acc = { ring: 'aring001', bracelet: null, necklace: 'aneck001' };
      const before = 1.2; const s1 = P.sanitize(JSON.parse(JSON.stringify(o))); const ser = JSON.parse(JSON.stringify(s1)); delete ser.room; const s2 = P.sanitize(ser);
      const ring1 = s1.accs.find(a => a.u === 'aring001'), ring2 = s2.accs.find(a => a.u === 'aring001');
      ok('migration: the old Ring Power is the pet\'s legacy minimum', s1.wepLeg === before && s2.wepLeg === before, [s1.wepLeg, s2.wepLeg]);
      ok('migration: the ring keeps its other bonus and gains defence, no Power (v562)', ring1 && !ring1.s.atk && !ring1.s.hp && ring1.s.def > 0 && ring1.s.crit === 0.05 && JSON.stringify(ring1.s) === JSON.stringify(ring2.s), ring1 && ring1.s);
      ok('migration: no weapon granted, nothing duplicated on a second load', s1.weps.length === (o.weps || []).length && s2.weps.length === s1.weps.length && s2.accs.length === 2);
      // the offensive bonus before (the ring) and after (the legacy minimum): the same Power
      const keep = st.wepLeg, keepW = st.wep; st.wepLeg = before; st.wep = null; const after = P.dun.petCombat(st).atk, base = P.dun.petCombat(Object.assign({}, st, { wepLeg: 0 })).atk; st.wepLeg = keep; st.wep = keepW;
      M.migration = { base, after, ratio: Math.round(after / base * 1000) / 1000 }; ok('migration: Power before = after (x2.2)', Math.abs(after / base - 2.2) < 0.02, M.migration);
      // the greater of the legacy minimum and the weapon, never both
      const w = mk('BS01'); W.bank([w]); const k0 = st.wepLeg; st.wepLeg = 0.5; W.equip(st, w.u); ok('legacy minimum and weapon: the greater, never both', Math.abs(window.WEAPONS.amp(st) - 0.5) < 1e-9); w.k = 10; st.wepLeg = 0.1; ok('a stronger weapon wins over the legacy minimum', Math.abs(window.WEAPONS.amp(st) - window.WEAPONS.ampOf(w)) < 1e-9); st.wepLeg = k0; W.equip(st, null); }
    // a pet consumed by fusion or released: its weapon goes back to the bag (the link lived on the pet)
    { const w = mk('DD01'); W.bank([w]); const pet = st.others[0]; if (pet) { W.equip(pet, w.u); const idx = st.others.indexOf(pet); st.others.splice(idx, 1); ok('a released pet\'s weapon is free again', !W.owner(w.u) && st.weps.includes(w)); st.others.splice(idx, 0, pet); pet.wep = null; } else ok('a released pet\'s weapon is free again', true, 'skipped'); }
    // drops never lost: a full bag keeps them waiting
    { st.weps = Array(200).fill(0).map(() => W.newW(W.BY_ID.BS01, 'test')); st.wepOwed = []; const got = W.runRewards(0, true); ok('a full bag keeps a dropped weapon waiting', got.length === 1 && st.wepOwed.length === 1 && st.weps.length === 200); st.weps = []; st.wepOwed = []; }
    return { R, M };
  });
  let fail = 0; for (const [s, n, i] of out.R) { if (s !== 'PASS') fail++; console.log(s, n, i ? '· ' + i : ''); }
  console.log(JSON.stringify(out.M));
  console.log(`${out.R.length - fail}/${out.R.length} passed; page errors ${errors.length}`, errors.slice(0, 4));
  await browser.close(); process.exit(fail || errors.length ? 1 : 0);
})();
