// (v604 AK) the Anklets kit's own verify.mjs, run unchanged from the kit, then its catalogue, timing and damage assertions run
// against the GAME's own definitions and battle runtime (not the kit's JSON): the game's WEP_FAM.an / WEP_DEFS rebuilt into the kit's
// shape and compared with Anklets_10.json, the six families' 2/3/3/2 split, the acquisition numbers (6★ summon-only, 1/240), the
// atlas packed from the kit (03d2 ANK_ART) and the damage examples measured on DunWeapon + ANKLETS_RT (55..300, 1040, 304, 57, 420, 360).
// usage: KIT=/home/claude/work/anklets-kit HTML=test.html node tests/_anklets-verify-game.mjs
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const KIT = process.env.KIT || '/home/claude/work/anklets-kit', HTML = path.resolve(process.env.HTML || 'test.html');
const same = assert.deepEqual, res = [];
const check = (name, fn) => { try { fn(); res.push(['PASS', name]); } catch (e) { res.push(['FAIL', name, String(e.message).split('\n').slice(0, 4).join(' ')]); } };
// 1. the kit's verify, unchanged
check('kit verify.mjs passes (unchanged, in the kit)', () => { const o = execFileSync('node', ['verify.mjs'], { cwd: KIT }).toString(); assert(/Passed/.test(o), o); });
const add = JSON.parse(readFileSync(path.join(KIT, 'Anklets_10.json'), 'utf8')), atlas = JSON.parse(readFileSync(path.join(KIT, 'art', 'anklets.json'), 'utf8'));
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
await page.addInitScript(() => { window.__WP_GL = 0; window.__DUN_GL = 0; });
await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
await page.goto('file://' + HTML); await page.waitForFunction(() => window.__pp, null, { timeout: 180000 });
const G = await page.evaluate(() => {
  const P = window.__pp; P.quickStart('Bot'); const W = window.WEAPONS, F = W.FAM.an, C = W.CFG;
  const type = { id: 'anklets', name: F.name, normalsPerStep: F.every, normalEventsPerCycle: 8, stepsPerChain: F.steps.length, orbitCount: F.rings, orbitSpacingDegrees: 360 / F.rings, markStepByHit: F.markPh, finisherHit: F.steps.length, hitOrLaunchOffsetsT: F.at,
    steps: F.steps.map((s, i) => Object.assign({ step: i + 1, action: s[0], rawFactorsS: s[1], maxDistinctTargetsPerImpact: F.caps[i], ringIds: i < 4 ? [i + 1] : [1, 2, 3, 4], contactOrSweepStartT: F.at[i], stageEndT: F.end[i] }, i === 4 ? { radiusW: F.radii[0] } : i === 5 ? { radiusW: F.radii[1] } : i === 6 ? { visualBeamCount: 4, eventCount: 1 } : i === 7 ? { laneFullWidthW: F.lane, sweepEndT: F.sweepEnd, extraReachW: F.extra } : {})) };
  const weapons = W.DEFS.filter(d => d.f === 'an').map(d => ({ id: d.id, type: 'anklets', stars: d.s, name: d.name, model: d.model, trait: d.tn, effect: d.tt, signatureVfx: d.vfx }));
  const fams = {}; W.DEFS.forEach(d => { (fams[d.f] = fams[d.f] || [0, 0, 0, 0])[d.s - 3]++; });
  // the runtime's damage examples (marks off, no traits for the plain chain)
  const marks0 = Object.assign({}, C.marks); Object.keys(C.marks).forEach(k => { C.marks[k] = 0; });
  const run = (id, mons, noTraits) => { const me = { x: 0, y: 0, ax: 1, ay: 0, dead: false, r: 0.3 }, g = { t: 0, won: false }, M = mons.map((q, i) => ({ x: q[0], y: q[1], r: 0.38, hp: 1e9, maxhp: 1e9, i })), log = [];
    const H = { me, g, mons: M, pet: () => P.st, los: () => true, solidAt: () => false, part() {}, ring() {}, sparks() {}, text() {}, shake() {}, sfx: { note() {}, hiss() {}, chime() {} }, vehOn: () => false, fd: () => null, shotSpeed: () => 11, elCol: () => '#FFF', hitMon: (m, d) => { log.push([m.i, d]); return d; }, sx: x => x * 40, sy: y => y * 40, Tz: () => 40, size: () => 0.8, noTraits };
    const w = W.newW(W.BY_ID[id], 'test'); H.wep = () => w; const D = window.DunWeapon.create(H); D.S.log = []; D.update(0); let n = 0, next = 0;
    for (let f = 0; f < 800; f++) { if (n < 8 && g.t >= next) { D.onNormal({ id: ++n, Sa: 100, T: 0.4, A: { t: M[0], a: 0 }, el: 'spark' }); next = g.t + 0.4; } g.t += 1 / 60; D.update(1 / 60); }
    return D.S.log.filter(l => l[0] === 'hit').map(l => [l[1], Math.round(l[5])]); };
  const base = run('AN02', [[1.6, 0]], true).map(x => x[1]), ast = run('AN09', [[1.6, 0]]), astL = run('AN09', [[1.6, 0], [1.6, 0.6], [2.1, -0.4], [1.2, -0.5]]), nz = run('AN10', [[1.2, 0], [1.7, 0.05], [2.2, -0.05]]);
  Object.assign(C.marks, marks0);
  const B = window.BUILD_NEEDS; const art = window.ANKLETS_RT.ART;
  return { type, weapons, fams, n: W.DEFS.length, rates: C.rates, six: W.DEFS.filter(d => d.s === 6).length, base, ast: ast.filter(x => x[0] === 6).map(x => x[1]), astL: astL.filter(x => x[0] === 6).map(x => x[1]), nz: nz.filter(x => x[0] === 7).map(x => x[1]),
    cells: art && Object.keys(art.cells), sword: W.FAM.bs.steps.flatMap(s => s[1]) };
});
const [ktype] = add.types;
check('the game\'s Anklets type matches the kit\'s (steps, factors, caps, times, rings, radii, lane, mark phases)', () => { for (const k of ['normalsPerStep', 'normalEventsPerCycle', 'stepsPerChain', 'orbitCount', 'orbitSpacingDegrees', 'markStepByHit', 'finisherHit', 'hitOrLaunchOffsetsT']) same(G.type[k], ktype[k], k); same(G.type.steps, ktype.steps); });
check('the ten definitions are the kit\'s, verbatim (ids, stars, names, models, traits, effects, signature effects)', () => same(G.weapons, add.weapons));
check('60 weapons, six families, 2/3/3/2 each', () => { same(G.n, 60); same(Object.keys(G.fams).length, 6); for (const f in G.fams) same(G.fams[f], [2, 3, 3, 2]); });
check('6★ summon-only: drop tables hold no 6★', () => { same(G.rates.boss[3], 0); same(G.rates.clear[3], 0); same(G.rates.boss.slice(0, 3), [55, 35, 10]); });
check('one 6★ Anklet per ordinary pull: 10% / 6 families / 2 = 1/120', () => same(G.rates.summon[3] / 100 / 6 / 2, 1 / 120));
check('ten atlas cells packed from the kit\'s frames', () => same(G.cells.slice().sort(), Object.keys(atlas.frames).sort()));
check('baseline 55, 60, 65, 70, 140, 160, 190, 300 measured on the runtime', () => same(G.base, [55, 60, 65, 70, 140, 160, 190, 300]));
check('sum 1040; +800 native x 1.2 = 2208 (the kit\'s arithmetic on the measured numbers)', () => { const s = G.base.reduce((a, b) => a + b, 0); same(s, 1040); same((s + 800) * 1.2, 2208); });
check('Broadsword over eight normals = 1040 (the game\'s own Broadsword)', () => same(Math.round(200 * G.sword.reduce((a, b) => a + b, 0)), 1040));
check('Asteria lone 304; with links 190 + 57 each (measured)', () => { same(G.ast, [304]); same(G.astL, [190, 57, 57, 57]); });
check('Nezha after a successful volley: 420 then 360 (measured)', () => { same(G.nz[0], 420); assert(G.nz.slice(1).length >= 1 && G.nz.slice(1).every(v => v === 360), JSON.stringify(G.nz)); });
await browser.close();
for (const r of res) console.log(r.join(' '));
const nf = res.filter(r => r[0] === 'FAIL').length; console.log(`${res.length - nf}/${res.length} passed; page errors ${errors.length}`, JSON.stringify(errors.slice(0, 3)));
process.exit(nf || errors.length ? 1 : 0);
